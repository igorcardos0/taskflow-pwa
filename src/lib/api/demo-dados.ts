import type { Priority, Role, Status } from "@/lib/types";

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
  role: Role;
}[] = [
  {
    id: "user_admin",
    nome: "Ana Paula (Admin)",
    email: "admin@taskflow.local",
    senha: "admin123",
    role: "ADMIN",
  },
  {
    id: "user_dev1",
    nome: "Caio Ribeiro",
    email: "dev1@taskflow.local",
    senha: "dev123",
    role: "DEVELOPER",
  },
  {
    id: "user_dev2",
    nome: "Marina Souza",
    email: "dev2@taskflow.local",
    senha: "dev123",
    role: "DEVELOPER",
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
];
