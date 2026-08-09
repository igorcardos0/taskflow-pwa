import type { Cargo, Priority, Status, TipoAcesso } from "@/lib/types";

/**
 * Cópia dos dados do seed (`api/prisma/seed-data.ts`), incluindo os ids fixos.
 * Vive aqui porque `api/` é um projeto independente — o frontend não importa
 * nada de lá, e no modo demonstração o Prisma nem entra em cena.
 */

export const USUARIOS_DEMO: {
  id: string;
  nome: string;
  email: string;
  senha: string;
  cargo: Cargo;
  isAdmin: boolean;
}[] = [
  {
    id: "user_admin",
    nome: "Ana Paula (Admin)",
    email: "admin@taskflow.local",
    senha: "admin123",
    cargo: "FULLSTACK",
    isAdmin: true,
  },
  {
    id: "user_dev1",
    nome: "Caio Ribeiro",
    email: "dev1@taskflow.local",
    senha: "dev123",
    cargo: "FRONTEND",
    isAdmin: false,
  },
  {
    id: "user_dev2",
    nome: "Marina Souza",
    email: "dev2@taskflow.local",
    senha: "dev123",
    cargo: "BACKEND",
    isAdmin: false,
  },
];

export const CATEGORIAS_DEMO = [
  {
    id: "cat_paginas",
    nome: "Páginas",
    descricao: "Landing pages, páginas institucionais e ajustes de layout.",
  },
  {
    id: "cat_app_mobile",
    nome: "App mobile",
    descricao: "Telas e correções do aplicativo iOS/Android.",
  },
  {
    id: "cat_pagamentos",
    nome: "Sistema de pagamentos",
    descricao: "Checkout, doação recorrente, PIX e conciliação.",
  },
  {
    id: "cat_integracoes",
    nome: "Integrações",
    descricao: "Webhooks, gateways e APIs de terceiros.",
  },
  {
    id: "cat_infra",
    nome: "Infraestrutura",
    descricao: "Domínios, certificados, deploy e monitoramento.",
  },
  {
    id: "cat_conteudo",
    nome: "Conteúdo",
    descricao: "Textos, imagens e SEO das campanhas.",
  },
];

/** `prazoEmDias` e `criadoHaDias` são relativos ao momento em que o app sobe. */
export const TASKS_DEMO: {
  id: string;
  titulo: string;
  descricao: string;
  categoriaId: string;
  projeto: string;
  prioridade: Priority;
  status: Status;
  prazoEmDias: number;
  criadoHaDias: number;
  responsavelId: string;
  estimativaMinutos: number | null;
  /** Tempo já cronometrado, para a demonstração não abrir com tudo zerado. */
  segundosEmAndamento: number;
  segundosEmRevisao: number;
  /**
   * Há quantos dias entrou em "Concluído". Obrigatório em toda task CONCLUIDO:
   * sem ele `concluidoEm` fica `null` e a task não conta como concluída em
   * lugar nenhum. Abaixo de 7 fica no quadro; acima, iria para o histórico —
   * mas o histórico da demonstração vem de `TASKS_HISTORICO_DEMO`, que não
   * gasta espaço no cookie.
   */
  concluidoHaDias?: number;
}[] = [
  {
    id: "task_01",
    titulo: "Ajustar formulário de doação recorrente",
    descricao:
      "O checkbox de doação mensal não está persistindo o valor selecionado ao voltar para o formulário.",
    categoriaId: "cat_pagamentos",
    projeto: "SOS Human Help",
    prioridade: "URGENTE",
    status: "EM_ANDAMENTO",
    prazoEmDias: -1,
    criadoHaDias: 6,
    responsavelId: "user_dev1",
    estimativaMinutos: 240,
    segundosEmAndamento: 5400,
    segundosEmRevisao: 0,
  },
  {
    id: "task_02",
    titulo: "Criar landing de campanha de inverno",
    descricao: "Nova página com contador de meta e depoimentos em vídeo.",
    categoriaId: "cat_paginas",
    projeto: "SOS Animal Help",
    prioridade: "ALTA",
    status: "A_FAZER",
    prazoEmDias: 4,
    criadoHaDias: 2,
    responsavelId: "user_dev2",
    estimativaMinutos: 480,
    segundosEmAndamento: 0,
    segundosEmRevisao: 0,
  },
  {
    id: "task_03",
    titulo: "Revisar integração com gateway de pagamento",
    descricao: "Validar webhook de confirmação de PIX em produção.",
    categoriaId: "cat_integracoes",
    projeto: "LUSA interno",
    prioridade: "URGENTE",
    status: "EM_REVISAO",
    prazoEmDias: 0,
    criadoHaDias: 5,
    responsavelId: "user_dev1",
    estimativaMinutos: 180,
    segundosEmAndamento: 7200,
    segundosEmRevisao: 3600,
  },
  {
    id: "task_04",
    titulo: "Otimizar imagens do site do abrigo",
    descricao: "Converter para WebP e revisar lazy loading nas galerias.",
    categoriaId: "cat_conteudo",
    projeto: "SOS Animal Help",
    prioridade: "BAIXA",
    status: "CONCLUIDO",
    prazoEmDias: -8,
    criadoHaDias: 12,
    responsavelId: "user_dev2",
    estimativaMinutos: 120,
    segundosEmAndamento: 6300,
    segundosEmRevisao: 1800,
    // Bem dentro dos 7 dias: fica na coluna "Concluído".
    concluidoHaDias: 3,
  },
  {
    id: "task_05",
    titulo: "Configurar domínio e certificado SSL",
    descricao:
      "Migrar DNS e emitir certificado para o novo subdomínio de doações.",
    categoriaId: "cat_infra",
    projeto: "LUSA interno",
    prioridade: "MEDIA",
    status: "A_FAZER",
    prazoEmDias: 7,
    criadoHaDias: 1,
    responsavelId: "user_dev1",
    estimativaMinutos: 60,
    segundosEmAndamento: 0,
    segundosEmRevisao: 0,
  },
  {
    id: "task_06",
    titulo: "Criar relatório mensal de arrecadação",
    descricao: "Dashboard simples com total arrecadado por campanha no mês.",
    categoriaId: "cat_paginas",
    projeto: "SOS Human Help",
    prioridade: "MEDIA",
    status: "EM_ANDAMENTO",
    prazoEmDias: 3,
    criadoHaDias: 3,
    responsavelId: "user_dev2",
    estimativaMinutos: 300,
    segundosEmAndamento: 2700,
    segundosEmRevisao: 0,
  },
  {
    id: "task_07",
    titulo: "Corrigir responsividade do menu mobile",
    descricao: "Menu sobrepõe o botão de doar em telas menores que 360px.",
    categoriaId: "cat_app_mobile",
    projeto: "SOS Human Help",
    prioridade: "ALTA",
    status: "A_FAZER",
    prazoEmDias: 2,
    criadoHaDias: 1,
    responsavelId: "user_dev1",
    estimativaMinutos: 90,
    segundosEmAndamento: 0,
    segundosEmRevisao: 0,
  },
  {
    id: "task_08",
    titulo: "Escrever textos da página 'Sobre'",
    descricao:
      "Alinhar com o time de comunicação o novo posicionamento institucional.",
    categoriaId: "cat_conteudo",
    projeto: "LUSA interno",
    prioridade: "BAIXA",
    status: "EM_REVISAO",
    prazoEmDias: 10,
    criadoHaDias: 4,
    responsavelId: "user_dev2",
    estimativaMinutos: 120,
    segundosEmAndamento: 4500,
    segundosEmRevisao: 900,
  },
  {
    id: "task_09",
    titulo: "Trocar banner da home de campanha",
    descricao:
      "Peça nova do time de design, com o contador de meta atualizado.",
    categoriaId: "cat_paginas",
    projeto: "SOS Human Help",
    prioridade: "MEDIA",
    status: "CONCLUIDO",
    prazoEmDias: -7,
    criadoHaDias: 11,
    responsavelId: "user_dev1",
    estimativaMinutos: 120,
    segundosEmAndamento: 5400,
    segundosEmRevisao: 1800,
    /** Último dia no quadro: é ela que mostra o aviso de "sai em 1 dia". */
    concluidoHaDias: 6,
  },
];

/**
 * O histórico da demonstração: tasks concluídas de 8 a ~55 dias atrás, todas
 * já arquivadas.
 *
 * Ficam fora do estado mutável de propósito. O estado da demonstração é um
 * cookie com um teto de bytes, e `salvarEstado` desiste em silêncio se ele
 * estourar — semear 28 tasks antigas lá dentro comeria o orçamento que as
 * edições de quem está testando precisam. Como task arquivada é imutável por
 * definição, ela nunca precisa ser gravada: basta ser lida daqui.
 *
 * Derivadas do índice, sem `Math.random`, para a demonstração abrir igual em
 * toda máquina.
 */
const TITULOS_HISTORICO = [
  "Corrigir cálculo de troco na doação em espécie",
  "Migrar formulário de voluntariado para o novo layout",
  "Adicionar filtro por cidade na busca de abrigos",
  "Refatorar componente de upload de comprovantes",
  "Integrar webhook de estorno do gateway",
  "Ajustar contraste dos botões para acessibilidade",
  "Criar página de transparência financeira",
  "Corrigir fuso horário nos relatórios de arrecadação",
  "Implementar exportação de doadores em CSV",
  "Revisar textos da campanha de Natal",
  "Otimizar consulta lenta da listagem de campanhas",
  "Adicionar retry no envio de e-mail de recibo",
  "Corrigir quebra de layout no Safari 16",
  "Automatizar backup diário do banco",
  "Criar fluxo de recuperação de senha",
  "Padronizar máscaras de CPF e telefone",
  "Adicionar rastreio de conversão no checkout",
  "Corrigir duplicidade de doação em clique duplo",
  "Migrar imagens do blog para o CDN",
  "Criar seed de dados para o ambiente de homologação",
  "Ajustar cache da página de campanhas ativas",
  "Corrigir ordenação da lista de apadrinhamentos",
  "Implementar limite de tentativas no login",
  "Revisar SEO das páginas de doação",
  "Adicionar healthcheck no deploy automatizado",
  "Corrigir envio de push em Android 13",
  "Criar relatório de doações recorrentes canceladas",
  "Documentar o contrato da API de parceiros",
];

const PROJETOS_HISTORICO = [
  "SOS Human Help",
  "SOS Animal Help",
  "LUSA interno",
];
const DEVS_HISTORICO = ["user_dev1", "user_dev2"];
const PRIORIDADES_HISTORICO: Priority[] = [
  "URGENTE",
  "ALTA",
  "MEDIA",
  "BAIXA",
];

export const TASKS_HISTORICO_DEMO = TITULOS_HISTORICO.map((titulo, i) => {
  const concluidoHaDias = 8 + Math.floor((i * 48) / TITULOS_HISTORICO.length);
  const duracaoDias = 2 + (i % 5);
  const estimativaMinutos = [60, 90, 120, 180, 240, 300, 480][i % 7];
  // O realizado orbita a estimativa — uns abaixo, outros bem acima — para a
  // métrica de aderência ter o que mostrar.
  const trabalhado = Math.round(
    estimativaMinutos * 60 * [0.6, 0.85, 1, 1.15, 1.4, 1.9][i % 6],
  );
  const emAndamento = Math.round(trabalhado * 0.8);

  return {
    id: `task_hist_${String(i + 1).padStart(2, "0")}`,
    titulo,
    descricao: "",
    categoriaId: CATEGORIAS_DEMO[i % CATEGORIAS_DEMO.length].id,
    projeto: PROJETOS_HISTORICO[i % PROJETOS_HISTORICO.length],
    prioridade: PRIORIDADES_HISTORICO[i % PRIORIDADES_HISTORICO.length],
    status: "CONCLUIDO" as Status,
    // Umas entregues no prazo, outras depois dele.
    prazoEmDias: -(concluidoHaDias + (i % 3) - 1),
    criadoHaDias: concluidoHaDias + duracaoDias + 1,
    responsavelId: DEVS_HISTORICO[i % DEVS_HISTORICO.length],
    estimativaMinutos,
    segundosEmAndamento: emAndamento,
    segundosEmRevisao: trabalhado - emAndamento,
    concluidoHaDias,
  };
});

/** Um punhado de exemplos pro cofre não abrir vazio na demonstração. */
export const ITENS_ACESSO_DEMO: {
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
}[] = [
  {
    id: "item_ssh_producao",
    titulo: "SSH — servidor de produção",
    tipo: "INFRA",
    projeto: "LUSA interno",
    login: "deploy",
    url: "ssh://203.0.113.10",
    notas: "Chave em ~/.ssh/lusa_producao. Pedir a chave pública pro admin antes de usar.",
    segredo: "senha-do-usuario-deploy-aqui",
    expiraEm: null,
    arquivado: false,
    donoId: "user_admin",
  },
  {
    id: "item_stripe",
    titulo: "Stripe — chave secreta (produção)",
    tipo: "SERVICO",
    projeto: "SOS Human Help",
    login: null,
    url: "https://dashboard.stripe.com",
    notas: "Rotacionar a cada 90 dias, junto com a chave pública no .env.",
    segredo: "sk_live_exemplo_nao_e_uma_chave_real",
    expiraEm: null,
    arquivado: false,
    donoId: "user_dev1",
  },
];
