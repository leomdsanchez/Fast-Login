import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Widget } from "@shared/schema";

export default function WidgetPublic() {
  const [, params] = useRoute("/widget/:slug");
  const { toast } = useToast();
  const [cnpj, setCnpj] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [validationResult, setValidationResult] = useState<any>(null);

  const { data: widget, isLoading: isLoadingWidget } = useQuery<Widget>({
    queryKey: ["/api/widget", params?.slug],
    enabled: !!params?.slug,
  });

  const validateMutation = useMutation({
    mutationFn: async (data: { cnpj: string; email: string; whatsapp?: string }) => {
      const response = await apiRequest("POST", `/api/widget/${params?.slug}/validate`, data);
      return response.json();
    },
    onSuccess: (data) => {
      setValidationResult(data);
      if (data.approved) {
        toast({
          title: "Cadastro aprovado! ✅",
          description: `Empresa: ${data.companyName}`,
        });
        setPassword(data.password || "");
      } else {
        toast({
          variant: "destructive",
          title: "CNAE não permitido",
          description: data.message,
        });
      }
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: error.message || "Erro ao validar CNPJ",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!cnpj.trim() || !email.trim()) {
      toast({
        variant: "destructive",
        title: "Campos obrigatórios",
        description: "Preencha CNPJ e email",
      });
      return;
    }

    setValidationResult(null);
    setPassword("");
    
    validateMutation.mutate({
      cnpj: cnpj.replace(/\D/g, ""),
      email: email.trim(),
      whatsapp: whatsapp.trim() || undefined,
    });
  };

  if (isLoadingWidget) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!widget) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Formulário não encontrado</CardTitle>
            <CardDescription>
              O link que você acessou não é válido ou foi removido.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-lg w-full" data-testid="card-widget-public">
        <CardHeader>
          <CardTitle data-testid="text-widget-title">{widget.name}</CardTitle>
          <CardDescription>
            Valide seu CNPJ para criar uma conta B2B
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cnpj">CNPJ</Label>
              <Input
                id="cnpj"
                data-testid="input-cnpj"
                placeholder="00.000.000/0000-00"
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                maxLength={18}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                data-testid="input-email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {widget.requireWhatsapp && (
              <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp (opcional)</Label>
                <Input
                  id="whatsapp"
                  data-testid="input-whatsapp"
                  placeholder="(00) 00000-0000"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                />
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={validateMutation.isPending}
              data-testid="button-validate"
            >
              {validateMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Validando...
                </>
              ) : (
                "Validar e Cadastrar"
              )}
            </Button>
          </form>

          {/* Result Display */}
          {validationResult && (
            <div className="mt-6 p-4 rounded-lg border" data-testid="div-validation-result">
              {validationResult.approved ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="font-semibold">Cadastro Aprovado!</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <p data-testid="text-company-name">
                      <strong>Empresa:</strong> {validationResult.companyName}
                    </p>
                    <p data-testid="text-cnae">
                      <strong>CNAE:</strong> {validationResult.cnae}
                    </p>
                    {password && (
                      <div className="mt-4 p-3 bg-muted rounded-lg">
                        <p className="font-semibold mb-1">Suas credenciais:</p>
                        <p data-testid="text-credentials-email">
                          <strong>Email:</strong> {email}
                        </p>
                        <p data-testid="text-credentials-password">
                          <strong>Senha:</strong> <code className="bg-background px-2 py-1 rounded">{password}</code>
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          Guarde estas credenciais para acessar sua conta
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-destructive">
                    <XCircle className="h-5 w-5" />
                    <span className="font-semibold">CNAE Não Permitido</span>
                  </div>
                  <p className="text-sm text-muted-foreground" data-testid="text-rejection-message">
                    {validationResult.message}
                  </p>
                  {validationResult.companyName && (
                    <p className="text-sm" data-testid="text-rejected-company">
                      <strong>Empresa:</strong> {validationResult.companyName}
                    </p>
                  )}
                  {validationResult.cnae && (
                    <p className="text-sm" data-testid="text-rejected-cnae">
                      <strong>CNAE encontrado:</strong> {validationResult.cnae}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
