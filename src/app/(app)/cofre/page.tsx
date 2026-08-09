import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { getCurrentUser } from "@/lib/dal";
import { listAcessos, listUsuariosVisiveis } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/page-header";
import { CofreBoard } from "@/components/cofre/cofre-board";
import { ItemFormDialog } from "@/components/cofre/item-form-dialog";

export default async function CofrePage() {
  const user = await getCurrentUser();
  const [itens, users] = await Promise.all([listAcessos(), listUsuariosVisiveis()]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cofre"
        description="Acessos de infra, serviços e segredos de app da equipe — cada um vê o que é dono ou o que foi compartilhado com ele."
      >
        <div className="flex items-center gap-2">
          {user.isAdmin && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/cofre/auditoria" />}
            >
              Auditoria
            </Button>
          )}
          <ItemFormDialog
            trigger={
              <Button size="lg">
                <PlusIcon />
                Novo item
              </Button>
            }
          />
        </div>
      </PageHeader>

      <CofreBoard itens={itens} users={users} />
    </div>
  );
}
