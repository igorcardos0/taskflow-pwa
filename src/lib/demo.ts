/**
 * Modo demonstração: o app roda inteiro no próprio servidor do Next, com dados
 * em memória, sem a API NestJS nem o MySQL.
 *
 * Serve para apresentar a interface enquanto o backend está em desenvolvimento.
 * Fica ligado por padrão — para falar com a API de verdade basta definir
 * `NEXT_PUBLIC_DEMO_MODE=false` no ambiente.
 *
 * A flag é `NEXT_PUBLIC_` porque o aviso na tela de login também precisa dela,
 * e o valor não é segredo: ele descreve como o servidor foi configurado.
 */
export const MODO_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
