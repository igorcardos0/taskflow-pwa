/**
 * Envelope de erro da API (ver `api/src/common/filters/filtro-excecao-global.ts`)
 * e a tradução dele para os formatos que os formulários já consomem.
 */
export interface CorpoErroApi {
  codigo: string;
  mensagem: string;
  campo?: string;
  detalhes?: Record<string, string[]>;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly codigo: string,
    mensagem: string,
    readonly campo?: string,
    readonly detalhes?: Record<string, string[]>,
  ) {
    super(mensagem);
    this.name = "ApiError";
  }

  static async deResposta(resposta: Response) {
    let corpo: Partial<CorpoErroApi> = {};
    try {
      corpo = (await resposta.json()) as Partial<CorpoErroApi>;
    } catch {
      // Resposta sem JSON (proxy fora do ar, 502 de gateway...).
    }
    return new ApiError(
      resposta.status,
      corpo.codigo ?? "ERRO",
      corpo.mensagem ?? "Não foi possível concluir. Tente novamente.",
      corpo.campo,
      corpo.detalhes,
    );
  }
}

/** Estado de formulário que `useActionState` já espera nos componentes. */
interface EstadoFormulario {
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

/**
 * Converte um erro da API no estado do formulário. Erro de campo vira
 * `fieldErrors` (destacado no input); o resto vira `error` (toast).
 */
export function toFormState(erro: unknown): EstadoFormulario {
  if (erro instanceof ApiError) {
    if (erro.detalhes && Object.keys(erro.detalhes).length > 0) {
      return { fieldErrors: erro.detalhes };
    }
    if (erro.campo) {
      return { fieldErrors: { [erro.campo]: [erro.message] } };
    }
    return { error: erro.message };
  }
  return { error: "Não foi possível concluir. Tente novamente." };
}

/** Mensagem para as ações imperativas (drag-and-drop, switches). */
export function mensagemDe(erro: unknown) {
  return erro instanceof ApiError
    ? erro.message
    : "Não foi possível concluir. Tente novamente.";
}
