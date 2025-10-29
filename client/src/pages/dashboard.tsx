import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Settings, Plus, Copy, Check, ExternalLink, LogOut } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { Widget, User } from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newWidgetName, setNewWidgetName] = useState("");
  const [newWidgetCnaes, setNewWidgetCnaes] = useState("");
  const [copiedWidgetId, setCopiedWidgetId] = useState<string | null>(null);

  const { data: user } = useQuery<User>({
    queryKey: ["/api/auth/user"],
  });

  const { data: widgets = [], isLoading } = useQuery<Widget[]>({
    queryKey: ["/api/widgets"],
  });

  const createWidgetMutation = useMutation({
    mutationFn: async (data: { name: string; allowedCnaes: string[] }) => {
      const response = await apiRequest("POST", "/api/widgets", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/widgets"] });
      setIsCreateDialogOpen(false);
      setNewWidgetName("");
      setNewWidgetCnaes("");
      toast({
        title: "Widget criado!",
        description: "Seu formulário está pronto para uso.",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao criar widget",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/logout", {});
    },
    onSuccess: () => {
      queryClient.clear();
      setLocation("/");
    },
  });

  const handleCreateWidget = () => {
    if (!newWidgetName.trim()) {
      toast({
        variant: "destructive",
        title: "Nome obrigatório",
        description: "Digite um nome para o widget",
      });
      return;
    }

    const cnaesArray = newWidgetCnaes
      .split(/[,\n]/)
      .map((cnae) => cnae.trim())
      .filter((cnae) => cnae.length > 0);

    createWidgetMutation.mutate({
      name: newWidgetName,
      allowedCnaes: cnaesArray,
    });
  };

  const handleCopyLink = (widget: Widget) => {
    const url = `${window.location.origin}/widget/${widget.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedWidgetId(widget.id);
    toast({
      title: "Link copiado!",
      description: "Cole o link para acessar o formulário",
    });
    setTimeout(() => setCopiedWidgetId(null), 2000);
  };

  const handleOpenWidget = (widget: Widget) => {
    window.open(`/widget/${widget.slug}`, "_blank");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const totalSubmissions = 0; // TODO: Load from submissions API

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b sticky top-0 bg-background/95 backdrop-blur-sm z-10" data-testid="header-dashboard">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Settings className="h-6 w-6 text-primary" data-testid="icon-settings" />
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold" data-testid="text-dashboard-title">
                  Meus Formulários
                </h1>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="default"
              onClick={() => logoutMutation.mutate()}
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Card data-testid="card-stat-widgets">
            <CardHeader className="pb-3">
              <CardDescription>Total de Formulários</CardDescription>
              <CardTitle className="text-3xl" data-testid="text-total-widgets">{widgets.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card data-testid="card-stat-submissions">
            <CardHeader className="pb-3">
              <CardDescription>Total de Cadastros</CardDescription>
              <CardTitle className="text-3xl" data-testid="text-total-submissions">{totalSubmissions}</CardTitle>
            </CardHeader>
          </Card>
          <Card data-testid="card-stat-active">
            <CardHeader className="pb-3">
              <CardDescription>Formulários Ativos</CardDescription>
              <CardTitle className="text-3xl" data-testid="text-active-widgets">
                {widgets.filter(w => (w.allowedCnaes?.length || 0) > 0).length}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Create Widget Button */}
        <div className="mb-6">
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button size="default" data-testid="button-create-widget">
                <Plus className="h-4 w-4 mr-2" />
                Criar Novo Formulário
              </Button>
            </DialogTrigger>
            <DialogContent data-testid="dialog-create-widget">
              <DialogHeader>
                <DialogTitle>Criar Novo Formulário</DialogTitle>
                <DialogDescription>
                  Configure seu formulário de validação CNPJ/CNAE
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="widget-name">Nome do Formulário</Label>
                  <Input
                    id="widget-name"
                    data-testid="input-widget-name"
                    placeholder="Ex: Cadastro Farmácias"
                    value={newWidgetName}
                    onChange={(e) => setNewWidgetName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="widget-cnaes">CNAEs Permitidos</Label>
                  <Textarea
                    id="widget-cnaes"
                    data-testid="input-widget-cnaes"
                    placeholder="Ex: 4711-3/02, 4771-7/01 (separe por vírgula ou quebra de linha)"
                    value={newWidgetCnaes}
                    onChange={(e) => setNewWidgetCnaes(e.target.value)}
                    rows={4}
                  />
                  <p className="text-xs text-muted-foreground">
                    Separe múltiplos CNAEs por vírgula ou quebra de linha
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                  data-testid="button-cancel-create"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleCreateWidget}
                  disabled={createWidgetMutation.isPending}
                  data-testid="button-confirm-create"
                >
                  {createWidgetMutation.isPending ? "Criando..." : "Criar Formulário"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Widgets List */}
        {widgets.length === 0 ? (
          <Card className="p-12 text-center" data-testid="card-empty-state">
            <CardContent>
              <p className="text-muted-foreground mb-4">
                Você ainda não criou nenhum formulário
              </p>
              <p className="text-sm text-muted-foreground">
                Clique em "Criar Novo Formulário" para começar
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {widgets.map((widget) => (
              <Card key={widget.id} className="hover-elevate" data-testid={`card-widget-${widget.id}`}>
                <CardHeader>
                  <CardTitle className="text-lg" data-testid={`text-widget-name-${widget.id}`}>
                    {widget.name}
                  </CardTitle>
                  <CardDescription>
                    <code className="text-xs bg-muted px-2 py-1 rounded" data-testid={`text-widget-slug-${widget.id}`}>
                      /widget/{widget.slug}
                    </code>
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">CNAEs configurados:</p>
                      <div className="flex flex-wrap gap-1">
                        {widget.allowedCnaes && widget.allowedCnaes.length > 0 ? (
                          widget.allowedCnaes.slice(0, 3).map((cnae) => (
                            <Badge
                              key={cnae}
                              variant="secondary"
                              className="text-xs font-mono"
                              data-testid={`badge-widget-cnae-${widget.id}-${cnae}`}
                            >
                              {cnae}
                            </Badge>
                          ))
                        ) : (
                          <p className="text-xs text-muted-foreground italic">Nenhum CNAE configurado</p>
                        )}
                        {widget.allowedCnaes && widget.allowedCnaes.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{widget.allowedCnaes.length - 3} mais
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex gap-2 flex-wrap">
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => handleOpenWidget(widget)}
                    data-testid={`button-open-widget-${widget.id}`}
                  >
                    <ExternalLink className="h-3 w-3 mr-2" />
                    Abrir
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyLink(widget)}
                    data-testid={`button-copy-link-${widget.id}`}
                  >
                    {copiedWidgetId === widget.id ? (
                      <>
                        <Check className="h-3 w-3 mr-2" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 mr-2" />
                        Copiar Link
                      </>
                    )}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
