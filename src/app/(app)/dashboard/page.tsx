import { Suspense } from "react";
import { getCurrentUser } from "@/lib/dal";
import {
  listCategorias,
  listTasks,
  listUsers,
  listUsuariosVisiveis,
} from "@/lib/api";
import { AdminDashboard } from "@/components/dashboard/admin-dashboard";
import { DeveloperDashboard } from "@/components/dashboard/developer-dashboard";
import { AccessDeniedToast } from "@/components/app/access-denied-toast";
import { PageHeader } from "@/components/app/page-header";
import type { User } from "@/lib/types";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <AccessDeniedToast />
      </Suspense>
      <PageHeader
        title={`Olá, ${user.nome.split(" ")[0]}`}
        description={
          user.role === "ADMIN"
            ? "Visão geral de todas as tasks da equipe."
            : "Suas tasks e prazos mais próximos."
        }
      />

      {user.role === "ADMIN" ? (
        <AdminDashboardData />
      ) : (
        <DeveloperDashboardData user={user} />
      )}
    </div>
  );
}

async function AdminDashboardData() {
  const [tasks, users] = await Promise.all([listTasks(), listUsers()]);
  return <AdminDashboard tasks={tasks} users={users} />;
}

async function DeveloperDashboardData({ user }: { user: User }) {
  // `listTasks` já vem escopada para o developer, e `listUsuariosVisiveis`
  // aplica no servidor a regra de privacidade do time.
  const [tasks, users, categorias] = await Promise.all([
    listTasks(),
    listUsuariosVisiveis(),
    listCategorias(),
  ]);
  return (
    <DeveloperDashboard
      tasks={tasks}
      users={users}
      categorias={categorias}
      currentUser={user}
    />
  );
}
