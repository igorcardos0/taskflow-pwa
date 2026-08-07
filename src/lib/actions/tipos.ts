/**
 * Resultado das actions imperativas (drag-and-drop, switches, exclusão).
 *
 * Elas não podem sinalizar erro com `throw`: em produção o Next redige a
 * mensagem de erros lançados em Server Actions e entrega só um digest, então o
 * `toast.error(e.message)` do cliente mostraria um texto inútil no lugar da
 * regra de negócio ("Você só pode alterar o status das suas próprias tasks.").
 */
export type ResultadoAcao = { ok: true } | { ok: false; mensagem: string };
