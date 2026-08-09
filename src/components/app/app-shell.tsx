"use client";

import { useState } from "react";
import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { Brand } from "@/components/app/brand";
import { NavLinks } from "@/components/app/nav-links";
import { CronometroAtivo } from "@/components/app/cronometro-ativo";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { UserMenu } from "@/components/app/user-menu";
import { Watermark } from "@/components/app/watermark";
import { AvisoOffline } from "@/components/pwa/aviso-offline";
import { ServiceWorkerRegistrar } from "@/components/pwa/service-worker-registrar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { Task, User } from "@/lib/types";

export function AppShell({
  user,
  cronometro,
  children,
}: {
  user: User;
  /** Task que o usuário está cronometrando agora, se houver. */
  cronometro: Task | null;
  children: React.ReactNode;
}) {
  // No desktop o menu recolhe para só os ícones; no mobile ele vira um drawer.
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-svh flex-col">
      <ServiceWorkerRegistrar />
      <AvisoOffline />
      <Watermark />
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-sm">
        <div className="flex h-14 items-center gap-2 px-3 sm:px-4">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-lg md:hidden"
            onClick={() => setDrawerOpen(true)}
          >
            <MenuIcon />
            <span className="sr-only">Abrir menu</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="hidden rounded-lg md:inline-flex"
            onClick={() => setCollapsed((value) => !value)}
          >
            <MenuIcon />
            <span className="sr-only">Recolher menu</span>
          </Button>

          <Link
            href="/dashboard"
            className="rounded-md text-base focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Brand />
          </Link>

          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <UserMenu user={user} />
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <aside
          className={cn(
            "sticky top-14 hidden h-[calc(100svh-3.5rem)] shrink-0 border-r bg-sidebar transition-[width] duration-200 md:block",
            collapsed ? "w-18" : "w-60"
          )}
        >
          {/* O menu ocupa o que sobra e o cronômetro fica colado embaixo. */}
          <div className="flex h-full flex-col">
            <NavLinks
              isAdmin={user.isAdmin}
              collapsed={collapsed}
              className="flex-1 p-3"
            />
            <div className="p-3">
              <CronometroAtivo task={cronometro} collapsed={collapsed} />
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="w-64 gap-0 p-0">
          <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
          <div className="flex h-14 items-center border-b px-4">
            <Brand />
          </div>
          {/* O Link não desmonta o Sheet, então o drawer fecha na navegação. */}
          <div className="flex h-[calc(100%-3.5rem)] flex-col">
            <NavLinks
              isAdmin={user.isAdmin}
              className="flex-1 p-3"
              onNavigate={() => setDrawerOpen(false)}
            />
            <div className="p-3">
              <CronometroAtivo task={cronometro} />
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
