import { getCurrentUser } from "@/lib/dal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/app/page-header";
import { GerenciadorPush } from "@/components/pwa/gerenciador-push";
import { AvatarUploader } from "@/components/settings/avatar-uploader";
import { ProfileForm } from "@/components/settings/profile-form";
import { ChangePasswordForm } from "@/components/settings/change-password-form";

export default async function SettingsPage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <PageHeader
        title="Configurações"
        description="Seu perfil no Lusa Task Flow."
      />

      <Card>
        <CardHeader>
          <CardTitle>Perfil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <AvatarUploader nome={user.nome} avatarUrl={user.avatarUrl} />
          <ProfileForm nome={user.nome} email={user.email} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trocar senha</CardTitle>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notificações</CardTitle>
        </CardHeader>
        <CardContent>
          <GerenciadorPush
            chavePublica={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY}
          />
        </CardContent>
      </Card>
    </div>
  );
}
