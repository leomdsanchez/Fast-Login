import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link } from "wouter";
import { LayoutDashboard, LogOut, Plus } from "lucide-react";

export default function Home() {
  const { user } = useAuth();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const getInitials = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    if (user?.email) {
      return user.email[0].toUpperCase();
    }
    return "U";
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Avatar data-testid="avatar-user">
              <AvatarImage src={user?.profileImageUrl || undefined} />
              <AvatarFallback>{getInitials()}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold" data-testid="text-user-name">
                {user?.firstName && user?.lastName 
                  ? `${user.firstName} ${user.lastName}`
                  : user?.email || "Usuário"}
              </p>
              <p className="text-sm text-muted-foreground" data-testid="text-user-email">
                {user?.email || ""}
              </p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            onClick={handleLogout}
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sair
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-2">Bem-vindo de volta!</h1>
          <p className="text-muted-foreground mb-8">
            Gerencie seus formulários de validação B2B e veja as submissões recebidas.
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Dashboard Card */}
            <Link href="/dashboard">
              <Card className="hover-elevate active-elevate-2 cursor-pointer h-full">
                <CardHeader>
                  <LayoutDashboard className="w-12 h-12 text-primary mb-4" />
                  <CardTitle>Dashboard</CardTitle>
                  <CardDescription>
                    Visualize e gerencie seus widgets, configure CNAEs permitidos e 
                    veja todas as submissões recebidas
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    className="w-full" 
                    data-testid="button-goto-dashboard"
                  >
                    Acessar Dashboard
                  </Button>
                </CardContent>
              </Card>
            </Link>

            {/* Create Widget Card */}
            <Link href="/dashboard?action=create">
              <Card className="hover-elevate active-elevate-2 cursor-pointer h-full">
                <CardHeader>
                  <Plus className="w-12 h-12 text-primary mb-4" />
                  <CardTitle>Novo Formulário</CardTitle>
                  <CardDescription>
                    Crie um novo formulário de validação CNPJ com configurações 
                    personalizadas de CNAEs permitidos
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button 
                    className="w-full"
                    data-testid="button-create-widget"
                  >
                    Criar Formulário
                  </Button>
                </CardContent>
              </Card>
            </Link>
          </div>

          {/* Quick Stats */}
          <div className="mt-12 grid grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Formulários Ativos</CardDescription>
                <CardTitle className="text-3xl">-</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Submissões Hoje</CardDescription>
                <CardTitle className="text-3xl">-</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Taxa de Aprovação</CardDescription>
                <CardTitle className="text-3xl">-</CardTitle>
              </CardHeader>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
