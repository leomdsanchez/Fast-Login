import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Settings, Code, X, Plus, Copy, Check } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { WidgetConfiguration } from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const [newCnae, setNewCnae] = useState("");
  const [copied, setCopied] = useState(false);

  const { data: config, isLoading } = useQuery<WidgetConfiguration>({
    queryKey: ["/api/config"],
  });

  const updateConfigMutation = useMutation({
    mutationFn: async (updates: Partial<WidgetConfiguration>) => {
      return apiRequest("PATCH", "/api/config", updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/config"] });
      toast({
        title: "Configuração atualizada",
        description: "As alterações foram salvas com sucesso.",
      });
    },
  });

  const handleAddCnae = () => {
    if (!newCnae.trim() || !config) return;
    
    const updatedCnaes = [...(config.allowedCnaes || []), newCnae.trim()];
    updateConfigMutation.mutate({ allowedCnaes: updatedCnaes });
    setNewCnae("");
  };

  const handleRemoveCnae = (cnae: string) => {
    if (!config) return;
    const updatedCnaes = config.allowedCnaes.filter((c) => c !== cnae);
    updateConfigMutation.mutate({ allowedCnaes: updatedCnaes });
  };

  const handleToggleWhatsApp = (enabled: boolean) => {
    updateConfigMutation.mutate({ whatsappEnabled: enabled });
  };

  const handleToggleExtraFields = (enabled: boolean) => {
    updateConfigMutation.mutate({ extraFieldsEnabled: enabled });
  };

  const embedCode = `<!-- Widget B2B de Validação CNAE -->
<div id="b2b-widget-root"></div>
<script src="${window.location.origin}/widget.js"></script>
<script>
  B2BWidget.init({
    containerId: 'b2b-widget-root',
    apiUrl: '${window.location.origin}'
  });
</script>`;

  const handleCopyEmbed = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    toast({
      title: "Código copiado!",
      description: "Cole este código na sua landing page.",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b sticky top-0 bg-background/95 backdrop-blur-sm z-10" data-testid="header-dashboard">
        <div className="max-w-7xl mx-auto px-8 py-4">
          <div className="flex items-center gap-3">
            <Settings className="h-6 w-6 text-primary" data-testid="icon-settings" />
            <h1 className="text-2xl font-semibold" data-testid="text-dashboard-title">
              Configurações do Widget B2B
            </h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* CNAE Configuration Card */}
          <Card className="lg:col-span-2 hover-elevate transition-all duration-300 rounded-xl" data-testid="card-cnae-config">
            <CardHeader className="p-6">
              <CardTitle className="text-lg" data-testid="text-cnae-title">
                CNAEs Permitidos
              </CardTitle>
              <CardDescription data-testid="text-cnae-description">
                Configure quais códigos CNAE podem se cadastrar
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-6 pt-0">
              <div className="flex gap-2">
                <Input
                  data-testid="input-cnae"
                  placeholder="Ex: 4711-3/02"
                  value={newCnae}
                  onChange={(e) => setNewCnae(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddCnae()}
                  className="h-12 font-mono rounded-lg transition-all duration-200"
                />
                <Button
                  data-testid="button-add-cnae"
                  onClick={handleAddCnae}
                  disabled={!newCnae.trim()}
                  size="default"
                  className="h-12"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar
                </Button>
              </div>

              <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto">
                {config?.allowedCnaes && config.allowedCnaes.length > 0 ? (
                  config.allowedCnaes.map((cnae) => (
                    <Badge
                      key={cnae}
                      variant="secondary"
                      className="pl-3 pr-2 py-2 text-sm font-mono gap-2"
                      data-testid={`badge-cnae-${cnae}`}
                    >
                      {cnae}
                      <Button
                        data-testid={`button-remove-${cnae}`}
                        variant="ghost"
                        size="icon"
                        className="h-4 w-4 p-0 hover:bg-transparent"
                        onClick={() => handleRemoveCnae(cnae)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    Nenhum CNAE configurado. Adicione pelo menos um para validar cadastros.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Widget Options Card */}
          <Card className="hover-elevate transition-all duration-300 rounded-xl" data-testid="card-widget-options">
            <CardHeader className="p-6">
              <CardTitle className="text-lg" data-testid="text-options-title">
                Opções do Widget
              </CardTitle>
              <CardDescription data-testid="text-options-description">
                Personalize campos do formulário
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 p-6 pt-0">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="whatsapp-toggle" className="text-sm font-medium">
                    Campo WhatsApp
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Adicionar campo opcional de WhatsApp
                  </p>
                </div>
                <Switch
                  id="whatsapp-toggle"
                  data-testid="toggle-whatsapp"
                  checked={config?.whatsappEnabled || false}
                  onCheckedChange={handleToggleWhatsApp}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="extra-fields-toggle" className="text-sm font-medium">
                    Campos Extras
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Habilitar campos adicionais (não recomendado)
                  </p>
                </div>
                <Switch
                  id="extra-fields-toggle"
                  data-testid="toggle-extra-fields"
                  checked={config?.extraFieldsEnabled || false}
                  onCheckedChange={handleToggleExtraFields}
                />
              </div>
            </CardContent>
          </Card>

          {/* Embed Code Card */}
          <Card className="lg:col-span-3 hover-elevate transition-all duration-300 rounded-xl" data-testid="card-embed-code">
            <CardHeader className="p-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2" data-testid="text-embed-title">
                    <Code className="h-5 w-5" />
                    Código de Incorporação
                  </CardTitle>
                  <CardDescription data-testid="text-embed-description">
                    Cole este código na sua landing page
                  </CardDescription>
                </div>
                <Button
                  data-testid="button-copy-embed"
                  onClick={handleCopyEmbed}
                  variant="default"
                  size="default"
                  className="h-12"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 mr-2" />
                      Copiar Código
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6 pt-0">
              <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm font-mono leading-relaxed" data-testid="code-embed">
                <code>{embedCode}</code>
              </pre>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
