import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Brand } from "@/components/app/brand";
import { MODO_DEMO } from "@/lib/demo";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="relative flex min-h-svh flex-1 items-center justify-center overflow-y-auto bg-background p-4 sm:p-6">
      {/* Halo suave no tom da marca atrás do card. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,var(--brand)_0%,transparent_70%)] opacity-10 dark:opacity-20"
      />
      <ThemeToggle className="absolute top-3 right-3 sm:top-4 sm:right-4" />
      <div className="relative w-full max-w-sm space-y-4 py-4 sm:space-y-5">
        <div className="flex flex-col items-center gap-2 text-center">
          {/* `text-7xl`/`text-8xl` dimensiona só o ícone — o texto da marca é fixo. */}
          <Brand mark="selo" className="flex-col gap-2 text-7xl sm:text-8xl" />
          <p className="text-sm text-muted-foreground">Gestão de tarefas LUSA</p>
        </div>
        <Card className="py-5 shadow-lg shadow-black/5">
          <CardHeader>
            <CardTitle className="text-lg">Entrar</CardTitle>
            <CardDescription>
              Use as credenciais fornecidas pelo administrador.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
        {MODO_DEMO && (
          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            Versão de teste — os dados são de demonstração e ficam só nesta
            sessão, sem banco de dados. O backend já está em desenvolvimento.
          </p>
        )}
      </div>
    </div>
  );
}
