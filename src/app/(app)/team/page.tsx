import { redirect } from "next/navigation";
import { PlusIcon } from "lucide-react";
import { getCurrentUser } from "@/lib/dal";
import { listUsers } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/page-header";
import { UsersTable } from "@/components/team/users-table";
import { UserFormDialog } from "@/components/team/user-form-dialog";

export default async function TeamPage() {
  const user = await getCurrentUser();
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const users = await listUsers();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Time"
        description="Gerencie quem tem acesso ao Lusa Task Flow."
      >
        <UserFormDialog
          trigger={
            <Button size="lg">
              <PlusIcon />
              Novo usuário
            </Button>
          }
        />
      </PageHeader>
      <UsersTable users={users} currentUserId={user.id} />
    </div>
  );
}
