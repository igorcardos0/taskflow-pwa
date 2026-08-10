import "server-only";
import { MODO_DEMO } from "@/lib/demo";
import * as rest from "@/lib/api/rest";
import * as demo from "@/lib/api/demo";

/**
 * Ponto único de acesso a dados. As server actions e as pages continuam
 * importando daqui sem saber quem responde: a API NestJS (`rest`) ou o backend
 * simulado em memória (`demo`), conforme `NEXT_PUBLIC_DEMO_MODE`.
 *
 * As duas implementações têm a mesma assinatura — o `typeof rest` abaixo é o
 * que garante isso em tempo de compilação.
 */
const impl: typeof rest = MODO_DEMO ? demo : rest;

export type {
  CategoriaComContagem,
  DadosItemAcesso,
  FiltrosAuditoria,
  FiltrosHistorico,
  InscricaoPush,
  PaginaHistorico,
  RespostaConfirmacaoSenha,
  RespostaLogin,
} from "@/lib/api/rest";

export const {
  login,
  me,
  confirmarSenhaVault,
  listUsers,
  listUsuariosVisiveis,
  createUser,
  updateUser,
  toggleUserAtivo,
  updateProfile,
  uploadAvatar,
  removeAvatar,
  uploadUserAvatar,
  removeUserAvatar,
  changePassword,
  listCategorias,
  listCategoriasComContagem,
  createCategoria,
  updateCategoria,
  listTasks,
  listHistorico,
  findTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
  iniciarCronometro,
  pararCronometro,
  cancelarCronometro,
  cronometroAtivo,
  inscreverPush,
  desinscreverPush,
  enviarPushTeste,
  listAcessos,
  getAcesso,
  createAcesso,
  updateAcesso,
  arquivarAcesso,
  revelarSegredo,
  listCompartilhamentos,
  compartilharAcesso,
  revogarCompartilhamento,
  listAuditoria,
} = impl;
