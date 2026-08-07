import { getCurrentUser } from "@/lib/dal";
import { listCategorias, listTasks, listUsuariosVisiveis } from "@/lib/api";
import { TasksBoard } from "@/components/tasks/tasks-board";
import { PageHeader } from "@/components/app/page-header";

export default async function TasksPage() {
  // O escopo por papel e a regra de quem cada um pode enxergar são aplicados
  // pela API — a página não filtra mais nada.
  const [user, tasks, users, categorias] = await Promise.all([
    getCurrentUser(),
    listTasks(),
    listUsuariosVisiveis(),
    listCategorias(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks"
        description={
          user.role === "ADMIN"
            ? "Board completo da equipe. Arraste os cards para mudar o status."
            : "Suas tasks. Você pode arrastar apenas os seus próprios cards."
        }
      />
      <TasksBoard
        tasks={tasks}
        users={users}
        categorias={categorias}
        currentUser={user}
      />
    </div>
  );
}
