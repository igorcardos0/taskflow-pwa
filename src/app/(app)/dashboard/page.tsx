import { Suspense } from "react";
import { getCurrentUser } from "@/lib/dal";
import {
  listCategorias,
  listHistorico,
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
          user.isAdmin
            ? "Visão geral de todas as tasks da equipe."
            : "Suas tasks e prazos mais próximos."
        }
      />

      {user.isAdmin ? (
        <AdminDashboardData />
      ) : (
        <DeveloperDashboardData user={user} />
      )}
    </div>
  );
}

/**
 * Quanto histórico as métricas precisam: o gráfico cobre 8 semanas e o tempo
 * médio olha 30 dias, então 70 dias dão folga sem puxar o arquivo inteiro.
 */
const DIAS_DE_HISTORICO = 70;

function desdeDiasAtras(dias: number) {
  const data = new Date();
  data.setDate(data.getDate() - dias);
  return data.toISOString();
}

/**
 * Dois conjuntos, de propósito.
 *
 * `tasks` é o quadro: é ele que responde "quanta coisa está em cada lugar
 * agora", e as métricas de estoque (contagem por status, atrasadas, carga por
 * dev) saem daqui.
 *
 * `comHistorico` acrescenta o que já foi arquivado no período, e é o que
 * alimenta as métricas de ritmo — velocidade, tempo médio, aderência. Sem ele
 * a velocidade zeraria toda semana, porque as tasks entregues teriam saído da
 * listagem antes de serem contadas.
 */
async function conjuntosDeTasks() {
  const [tasks, historico] = await Promise.all([
    listTasks(),
    listHistorico({ de: desdeDiasAtras(DIAS_DE_HISTORICO), porPagina: 100 }),
  ]);
  // `listTasks` já exclui as arquivadas, mas a de-duplicação protege contra uma
  // task cruzar o corte entre as duas chamadas e aparecer nas duas.
  const vistas = new Set(tasks.map((t) => t.id));
  return {
    tasks,
    comHistorico: [...tasks, ...historico.itens.filter((t) => !vistas.has(t.id))],
  };
}

async function AdminDashboardData() {
  const [{ tasks, comHistorico }, users] = await Promise.all([
    conjuntosDeTasks(),
    listUsers(),
  ]);
  return (
    <AdminDashboard tasks={tasks} comHistorico={comHistorico} users={users} />
  );
}

async function DeveloperDashboardData({ user }: { user: User }) {
  // `listTasks` já vem escopada para o developer, e `listUsuariosVisiveis`
  // aplica no servidor a regra de privacidade do time.
  const [{ tasks, comHistorico }, users, categorias] = await Promise.all([
    conjuntosDeTasks(),
    listUsuariosVisiveis(),
    listCategorias(),
  ]);
  return (
    <DeveloperDashboard
      tasks={tasks}
      comHistorico={comHistorico}
      users={users}
      categorias={categorias}
      currentUser={user}
    />
  );
}
