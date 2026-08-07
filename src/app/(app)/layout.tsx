import { getCurrentUser } from "@/lib/dal";
import { cronometroAtivo } from "@/lib/api";
import { AppShell } from "@/components/app/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // O card do cronômetro mora no menu, então a busca é do layout — endpoint
  // próprio para não carregar o board inteiro em toda página.
  const [user, cronometro] = await Promise.all([
    getCurrentUser(),
    cronometroAtivo(),
  ]);

  return (
    <AppShell user={user} cronometro={cronometro}>
      {children}
    </AppShell>
  );
}
