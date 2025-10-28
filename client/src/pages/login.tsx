import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ShoppingBag } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Mock login - just show success message
    toast({
      title: "Login realizado com sucesso!",
      description: "Você será redirecionado para a loja.",
    });

    // Simulate redirect to NuvemShop store
    setTimeout(() => {
      toast({
        title: "Bem-vindo à sua loja!",
        description: "Esta é uma simulação do ambiente NuvemShop.",
      });
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 flex items-center justify-center p-4">
      <Card className="w-full max-w-md border shadow-xl rounded-2xl" data-testid="card-login">
        <CardHeader className="space-y-4 text-center p-8">
          <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center" data-testid="icon-logo-container">
            <ShoppingBag className="h-6 w-6 text-primary" data-testid="icon-logo" />
          </div>
          <div>
            <CardTitle className="text-2xl font-semibold" data-testid="text-login-title">
              Acesse sua conta
            </CardTitle>
            <CardDescription className="mt-2" data-testid="text-login-description">
              Entre com suas credenciais B2B
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-8 pt-0">
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">
                E-mail
              </Label>
              <Input
                id="email"
                data-testid="input-email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-12 rounded-lg transition-all duration-200"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">
                Senha
              </Label>
              <Input
                id="password"
                data-testid="input-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-12 rounded-lg transition-all duration-200"
              />
            </div>

            <Button
              data-testid="button-login"
              type="submit"
              className="w-full h-12 rounded-lg transition-all duration-150"
              size="default"
            >
              Entrar
            </Button>

            <div className="text-center">
              <button
                data-testid="button-forgot-password"
                type="button"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                onClick={() => {
                  toast({
                    title: "Recuperação de senha",
                    description: "Funcionalidade em desenvolvimento.",
                  });
                }}
              >
                Esqueci minha senha
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
