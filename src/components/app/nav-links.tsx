"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArchiveIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  LockKeyholeIcon,
  SettingsIcon,
  TagsIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboardIcon },
  { href: "/tasks", label: "Tasks", icon: ListTodoIcon },
  // Sem `adminOnly`: o developer vê o próprio histórico, como já vê as
  // próprias tasks. O recorte por papel é do servidor.
  { href: "/historico", label: "Histórico", icon: ArchiveIcon },
  // Também sem `adminOnly`: qualquer um cadastra os próprios acessos e só
  // enxerga o que é dono ou o que foi compartilhado com ele.
  { href: "/cofre", label: "Cofre", icon: LockKeyholeIcon },
  {
    href: "/categorias",
    label: "Categorias",
    icon: TagsIcon,
    adminOnly: true,
  },
  { href: "/team", label: "Time", icon: UsersIcon, adminOnly: true },
  { href: "/settings", label: "Configurações", icon: SettingsIcon },
];

export function NavLinks({
  isAdmin,
  collapsed = false,
  className,
  onNavigate,
}: {
  isAdmin: boolean;
  collapsed?: boolean;
  className?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className={cn("flex flex-col gap-1", className)}>
      {NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin).map(
        (item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                collapsed && "justify-center px-0",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className={cn("truncate", collapsed && "sr-only")}>
                {item.label}
              </span>
            </Link>
          );
        }
      )}
    </nav>
  );
}
