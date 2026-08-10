import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import type { AcaoAcesso, Categoria, Task, TipoAcesso, User } from "@/lib/types";
import {
  CATEGORIAS_DEMO,
  ITENS_ACESSO_DEMO,
  TASKS_DEMO,
  USUARIOS_DEMO,
} from "@/lib/api/demo-dados";

/**
 * Onde vive o estado do modo demonstração.
 *
 * Num cookie, não na memória do processo: em hospedagem serverless (Vercel)
 * cada requisição pode cair numa instância diferente, e um objeto em módulo
 * faria as alterações sumirem de forma aleatória — o pior tipo de bug para
 * quem está só conhecendo o app.
 *
 * O efeito colateral é bom para uma demonstração: o sandbox é por navegador,
 * então duas pessoas testando ao mesmo tempo não atrapalham uma à outra.
 */

export interface UsuarioDemo extends User {
  senha: string;
}

/**
 * A task como ela é guardada: sem o `arquivada`.
 *
 * Ele é derivado de `concluidoEm` contra o relógio de agora, então gravá-lo
 * seria guardar uma resposta que envelhece dentro do cookie — a task viraria
 * histórico só depois de alguém editá-la. O `demo.ts` calcula na leitura, como
 * a API faz.
 */
export type TaskArmazenada = Omit<Task, "arquivada">;

/**
 * O item do cofre como é guardado: `segredo` em texto puro — sem backend de
 * verdade, não há o que cifrar, e o resto do sandbox já guarda a senha dos
 * usuários assim (`UsuarioDemo.senha`). `podeGerenciar`/`expirado` são
 * calculados na leitura, como o `arquivada` da task.
 */
export interface ItemAcessoDemo {
  id: string;
  titulo: string;
  tipo: TipoAcesso;
  projeto: string | null;
  login: string | null;
  url: string | null;
  notas: string | null;
  segredo: string;
  expiraEm: string | null;
  arquivado: boolean;
  donoId: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface CompartilhamentoDemo {
  id: string;
  itemId: string;
  usuarioId: string;
  concedidoPorId: string;
  expiraEm: string | null;
  criadoEm: string;
}

export interface AuditoriaDemo {
  id: string;
  itemId: string;
  usuarioId: string;
  acao: AcaoAcesso;
  criadoEm: string;
}

export interface EstadoDemo {
  usuarios: UsuarioDemo[];
  categorias: Categoria[];
  tasks: TaskArmazenada[];
  inscricoesPush: string[];
  itensAcesso: ItemAcessoDemo[];
  compartilhamentos: CompartilhamentoDemo[];
  auditorias: AuditoriaDemo[];
}

const COOKIE_ESTADO = "taskflow_demo";

/**
 * Teto da auditoria dentro do cookie: cada revelação de segredo grava uma
 * linha, e sem limite uma sessão de testes mais longa estouraria o orçamento
 * de bytes. Mantém só as mais recentes — a mais antiga sai primeiro.
 */
export const LIMITE_AUDITORIA = 40;

/**
 * Cookie comprimido tem que caber nos 4 KB que o navegador aceita. O estado
 * inicial dá ~1 KB nesse formato; a folga cobre bastante edição antes de o
 * limite chegar perto.
 */
const LIMITE_COOKIE = 3800;

function emDias(dias: number) {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  return data.toISOString();
}

export function estadoInicial(): EstadoDemo {
  const agora = new Date().toISOString();
  return {
    usuarios: USUARIOS_DEMO.map((usuario) => ({
      ...usuario,
      ativo: true,
      criadoEm: agora,
      avatarUrl: null,
    })),
    categorias: CATEGORIAS_DEMO.map((categoria) => ({
      ...categoria,
      ativo: true,
      criadoEm: agora,
    })),
    tasks: TASKS_DEMO.map(
      ({ prazoEmDias, criadoHaDias, concluidoHaDias, ...resto }) => ({
        ...resto,
        prazo: emDias(prazoEmDias),
        criadoEm: emDias(-criadoHaDias),
        atualizadoEm: emDias(-criadoHaDias),
        criadoPorId: "user_admin",
        // O que já saiu de "A fazer" começou no dia seguinte ao da criação:
        // assim o tempo de espera abre com um valor plausível em vez de zero.
        iniciadoEm:
          resto.status === "A_FAZER" ? null : emDias(-criadoHaDias + 1),
        // Cada concluída traz a própria data — antes era "ontem" para todas, o
        // que deixava a janela dos 7 dias impossível de ver funcionando.
        concluidoEm:
          concluidoHaDias === undefined ? null : emDias(-concluidoHaDias),
        cronometro: null,
      }),
    ),
    inscricoesPush: [],
    itensAcesso: ITENS_ACESSO_DEMO.map((item) => ({ ...item, criadoEm: agora, atualizadoEm: agora })),
    compartilhamentos: [],
    auditorias: [],
  };
}

async function comprimir(texto: string) {
  const fluxo = new Blob([texto])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  const bytes = await new Response(fluxo).arrayBuffer();
  return Buffer.from(bytes).toString("base64url");
}

async function descomprimir(valor: string) {
  const fluxo = new Blob([Buffer.from(valor, "base64url")])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return new Response(fluxo).text();
}

/**
 * `cache` do React: uma leitura (e uma única instância do objeto) por
 * requisição, então as mutações feitas por uma action já valem para o render
 * que vem logo depois dela.
 */
export const carregarEstado = cache(async (): Promise<EstadoDemo> => {
  const valor = (await cookies()).get(COOKIE_ESTADO)?.value;
  if (!valor) return estadoInicial();

  try {
    return JSON.parse(await descomprimir(valor)) as EstadoDemo;
  } catch {
    // Cookie de um formato antigo ou truncado: recomeça do zero em vez de
    // derrubar a página.
    return estadoInicial();
  }
});

export async function salvarEstado(estado: EstadoDemo) {
  const valor = await comprimir(JSON.stringify(estado));

  // Estourou o cookie (muita task criada numa sessão só). A alteração continua
  // valendo nesta requisição; só não sobrevive à próxima.
  if (valor.length > LIMITE_COOKIE) return;

  try {
    (await cookies()).set(COOKIE_ESTADO, valor, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  } catch {
    // `cookies().set()` só funciona em Server Action ou Route Handler. Toda
    // escrita do app passa por uma action, mas se alguma chamada vier de um
    // render a demonstração segue de pé — sem persistir.
  }
}

export async function limparEstado() {
  try {
    (await cookies()).delete(COOKIE_ESTADO);
  } catch {
    // Mesmo caso do `salvarEstado`.
  }
}
