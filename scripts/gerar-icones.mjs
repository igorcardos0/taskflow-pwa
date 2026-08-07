/**
 * Gera os ícones do PWA a partir do kit de marca da LUSA.
 *
 * Roda com o `sharp` que já vem como dependência transitiva do Next — nada a
 * instalar. As saídas são commitadas; este script existe para regerar quando a
 * marca mudar.
 *
 *   node scripts/gerar-icones.mjs
 */
import { mkdir, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const PASTA_MARCA = path.join(
  raiz,
  "docs/marca/CEXM - LUSA - Visual Identity/Logos and Colors/PNG",
);

const arte = (variante, numero) =>
  path.join(
    PASTA_MARCA,
    `CEXM - LUSA - Visual Identity RGB_Logo ${variante} ${numero}.png`,
  );

/** Selo circular com a palavra LUSA — vira o ícone do app instalado. */
const ORIGEM = arte("Dourado", 1);

/** Mesmo `--background` do tema escuro (globals.css convertido para hex). */
const FUNDO = "#070d14";

const destinoPublic = path.join(raiz, "public/icons");
const destinoApp = path.join(raiz, "src/app");

/** `any`: respiro de ~10%. `maskable`: logo dentro dos 80% centrais. */
async function gerar(tamanho, arquivo, { maskable = false, fundo = FUNDO } = {}) {
  const proporcaoLogo = maskable ? 0.6 : 0.8;
  const lado = Math.round(tamanho * proporcaoLogo);
  const margem = Math.round((tamanho - lado) / 2);

  const logo = await sharp(ORIGEM)
    .resize(lado, lado, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .toBuffer();

  await sharp({
    create: {
      width: tamanho,
      height: tamanho,
      channels: 4,
      background: fundo,
    },
  })
    .composite([{ input: logo, top: margem, left: margem }])
    .png()
    .toFile(arquivo);

  console.log(`  ${path.relative(raiz, arquivo)} (${tamanho}px)`);
}

/** O badge do Android é usado como máscara alpha: colorido some. */
async function gerarBadge(arquivo) {
  const lado = 96;
  const logo = await sharp(ORIGEM)
    .resize(Math.round(lado * 0.7), Math.round(lado * 0.7), {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .grayscale()
    .normalise()
    .toBuffer();

  await sharp({
    create: {
      width: lado,
      height: lado,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: logo, gravity: "center" }])
    .png()
    .toFile(arquivo);

  console.log(`  ${path.relative(raiz, arquivo)} (badge)`);
}

/**
 * Marcas usadas dentro da interface — fundo transparente, porque elas assentam
 * sobre o header e sobre o card de login. Cada uma sai em duas versões: dourada
 * para o tema escuro e preta para o claro, onde o dourado sumiria no branco.
 */
async function gerarMarcas() {
  const destino = path.join(raiz, "public/marca");
  await mkdir(destino, { recursive: true });

  const marcas = [
    // Só o leão: acompanha o texto "Lusa Task Flow" no topo da tela.
    { arquivo: "leao-dourado.png", origem: arte("Dourado", 4), largura: 256 },
    { arquivo: "leao-preto.png", origem: arte("Preto", 4), largura: 256 },
    // Selo completo: a marca grande da tela de login.
    { arquivo: "selo-dourado.png", origem: arte("Dourado", 1), largura: 512 },
    { arquivo: "selo-preto.png", origem: arte("Preto", 1), largura: 512 },
  ];

  for (const marca of marcas) {
    await sharp(marca.origem)
      .trim()
      .resize({ width: marca.largura, withoutEnlargement: true })
      .png()
      .toFile(path.join(destino, marca.arquivo));
    console.log(`  public/marca/${marca.arquivo}`);
  }
}

async function main() {
  try {
    await access(ORIGEM);
  } catch {
    console.error(`Arte da marca não encontrada em:\n  ${ORIGEM}`);
    process.exit(1);
  }

  await mkdir(destinoPublic, { recursive: true });
  console.log("Gerando ícones...");

  await gerar(192, path.join(destinoPublic, "icon-192.png"));
  await gerar(512, path.join(destinoPublic, "icon-512.png"));
  await gerar(192, path.join(destinoPublic, "icon-maskable-192.png"), {
    maskable: true,
  });
  await gerar(512, path.join(destinoPublic, "icon-maskable-512.png"), {
    maskable: true,
  });
  await gerarBadge(path.join(destinoPublic, "badge-96.png"));

  // Convenções do App Router (viram <link rel="icon"> automaticamente).
  await gerar(512, path.join(destinoApp, "icon.png"));
  // iOS não respeita transparência: fundo sólido é obrigatório.
  await gerar(180, path.join(destinoApp, "apple-icon.png"));

  await gerarMarcas();

  console.log("Pronto.");
}

await main();
