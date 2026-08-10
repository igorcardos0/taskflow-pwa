"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import * as api from "@/lib/api";
import { mensagemDe, toFormState } from "@/lib/api/errors";
import { CARGOS } from "@/lib/types";
import type { ResultadoAcao } from "@/lib/actions/tipos";

const CreateUserSchema = z.object({
  nome: z.string().trim().min(2, { message: "O nome precisa ter ao menos 2 caracteres." }),
  email: z.email({ message: "Informe um email válido." }),
  senha: z.string().min(6, { message: "A senha precisa ter ao menos 6 caracteres." }),
  cargo: z.enum(CARGOS, { message: "Selecione um cargo." }),
  isAdmin: z.coerce.boolean(),
});

const UpdateUserSchema = z.object({
  nome: z.string().trim().min(2, { message: "O nome precisa ter ao menos 2 caracteres." }),
  email: z.email({ message: "Informe um email válido." }),
  cargo: z.enum(CARGOS, { message: "Selecione um cargo." }),
  isAdmin: z.coerce.boolean(),
  senha: z
    .union([
      z.string().min(6, {
        message: "A senha precisa ter ao menos 6 caracteres.",
      }),
      z.literal(""),
    ])
    .optional(),
});

const ProfileSchema = z.object({
  nome: z.string().trim().min(2, { message: "O nome precisa ter ao menos 2 caracteres." }),
});

const ChangePasswordSchema = z
  .object({
    senhaAtual: z.string().min(1, { message: "Informe a senha atual." }),
    novaSenha: z.string().min(6, { message: "A nova senha precisa ter ao menos 6 caracteres." }),
    confirmarSenha: z.string(),
  })
  .refine((data) => data.novaSenha === data.confirmarSenha, {
    message: "As senhas não coincidem.",
    path: ["confirmarSenha"],
  });

export interface UserFormState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
}

export async function createUserAction(
  _prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  const parsed = CreateUserSchema.safeParse({
    nome: formData.get("nome"),
    email: formData.get("email"),
    senha: formData.get("senha"),
    cargo: formData.get("cargo"),
    isAdmin: formData.get("isAdmin"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    await api.createUser(parsed.data);
  } catch (erro) {
    return toFormState(erro);
  }

  revalidatePath("/team");
  return { success: true };
}

export async function updateUserAction(
  userId: string,
  _prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  const parsed = UpdateUserSchema.safeParse({
    nome: formData.get("nome"),
    email: formData.get("email"),
    cargo: formData.get("cargo"),
    isAdmin: formData.get("isAdmin"),
    senha: formData.get("senha") || undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    await api.updateUser(userId, {
      nome: parsed.data.nome,
      email: parsed.data.email,
      cargo: parsed.data.cargo,
      isAdmin: parsed.data.isAdmin,
      senha: parsed.data.senha || undefined,
    });
  } catch (erro) {
    return toFormState(erro);
  }

  revalidatePath("/team");
  return { success: true };
}

export async function toggleUserActiveAction(
  userId: string,
  ativo: boolean
): Promise<ResultadoAcao> {
  try {
    await api.toggleUserAtivo(userId, ativo);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidatePath("/team");
  return { ok: true };
}

export async function updateProfileAction(
  _prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  const parsed = ProfileSchema.safeParse({ nome: formData.get("nome") });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    await api.updateProfile(parsed.data.nome);
  } catch (erro) {
    return toFormState(erro);
  }

  revalidatePath("/settings");
  return { success: true };
}

export async function uploadAvatarAction(
  _prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  const arquivo = formData.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) {
    return { error: "Selecione uma imagem." };
  }

  try {
    await api.uploadAvatar(formData);
  } catch (erro) {
    return toFormState(erro);
  }

  // Layout inteiro, não só "/settings": o avatar aparece no menu do topo e em
  // toda task atribuída ao usuário, em qualquer página.
  revalidatePath("/", "layout");
  return { success: true };
}

export async function removeAvatarAction(): Promise<ResultadoAcao> {
  try {
    await api.removeAvatar();
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Admin trocando a foto de outro usuário, a partir da tabela do time. */
export async function uploadUserAvatarAction(
  userId: string,
  formData: FormData
): Promise<ResultadoAcao> {
  const arquivo = formData.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) {
    return { ok: false, mensagem: "Selecione uma imagem." };
  }

  try {
    await api.uploadUserAvatar(userId, formData);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeUserAvatarAction(
  userId: string
): Promise<ResultadoAcao> {
  try {
    await api.removeUserAvatar(userId);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function changePasswordAction(
  _prevState: UserFormState,
  formData: FormData
): Promise<UserFormState> {
  const parsed = ChangePasswordSchema.safeParse({
    senhaAtual: formData.get("senhaAtual"),
    novaSenha: formData.get("novaSenha"),
    confirmarSenha: formData.get("confirmarSenha"),
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    // A conferência da senha atual é da API — e lá ela busca o usuário pelo id
    // da sessão, não pelo email do token (que podia estar desatualizado).
    await api.changePassword(parsed.data.senhaAtual, parsed.data.novaSenha);
  } catch (erro) {
    return toFormState(erro);
  }

  return { success: true };
}
