"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { login, type LoginState } from "@/lib/actions/auth";
import { LoginLoader } from "@/components/app/login-loader";
import { MODO_DEMO } from "@/lib/demo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: LoginState = {};

/**
 * Contas do seed (`api/prisma/seed.ts`), que o modo demonstração repete em
 * memória. Aparecem fora de produção e no modo demonstração — onde são o único
 * jeito de entrar, já que não existe banco para cadastrar ninguém.
 */
const CONTAS_DE_TESTE = [
  { rotulo: "admin", email: "admin@taskflow.local", senha: "admin123" },
  { rotulo: "dev 1", email: "dev1@taskflow.local", senha: "dev123" },
  { rotulo: "dev 2", email: "dev2@taskflow.local", senha: "dev123" },
];

export function LoginForm() {
  const [state, formAction, enviando] = useActionState(login, initialState);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [tentou, setTentou] = useState(false);
  const [animacaoConcluida, setAnimacaoConcluida] = useState(false);
  const router = useRouter();

  const encerrarAnimacao = useCallback(() => setAnimacaoConcluida(true), []);

  // A cobertura só sai quando as duas coisas terminam: a resposta da action e a
  // animação. Sem esperar o `enviando`, uma animação mais rápida que a rede
  // devolveria a tela ainda sem resultado — como se o clique não tivesse feito
  // nada. E no sucesso ela fica até a navegação levar a página embora, senão o
  // formulário pisca por baixo durante o redirect.
  const cobrindo =
    tentou && (enviando || !animacaoConcluida || state?.ok === true);

  useEffect(() => {
    if (!tentou || enviando || !animacaoConcluida || !state?.ok) return;
    // `replace` para o "voltar" não cair de novo no /login, que o proxy
    // devolveria para o dashboard.
    router.replace("/dashboard");
  }, [tentou, enviando, animacaoConcluida, state, router]);

  return (
    <>
      {cobrindo && <LoginLoader onDone={encerrarAnimacao} />}

      <form
        action={formAction}
        onSubmit={() => {
          // Zerar aqui é o que faz a segunda tentativa animar de novo: sem
          // isso a flag continuaria `true` da tentativa anterior e o desfecho
          // dispararia assim que a action respondesse.
          setAnimacaoConcluida(false);
          setTentou(true);
        }}
        className="space-y-3"
      >
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="voce@taskflow.local"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="senha">Senha</Label>
          <Input
            id="senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
        </div>
        {state?.error && !cobrindo && (
          <p className="text-sm text-destructive" role="alert">
            {state.error}
          </p>
        )}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={cobrindo}
        >
          Entrar
        </Button>

        {(MODO_DEMO || process.env.NODE_ENV !== "production") && (
          <div className="space-y-2 border-t pt-3">
            <p className="text-xs text-muted-foreground">
              Contas de teste — clique para preencher:
            </p>
            <div className="flex flex-wrap gap-2">
              {CONTAS_DE_TESTE.map((conta) => (
                <button
                  key={conta.email}
                  type="button"
                  title={`${conta.email} / ${conta.senha}`}
                  onClick={() => {
                    setEmail(conta.email);
                    setSenha(conta.senha);
                  }}
                  className="rounded-md border border-dashed px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-brand hover:text-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {conta.rotulo}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </>
  );
}
