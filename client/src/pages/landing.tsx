import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShoppingCart, Shield, Zap, Users } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-primary" />
            <span className="text-xl font-bold">Widget B2B</span>
          </div>
          <Button 
            onClick={handleLogin} 
            size="lg"
            data-testid="button-login-header"
          >
            Entrar
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-5xl font-bold mb-6 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
          Validação Inteligente de CNPJ
        </h1>
        <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
          Crie formulários de cadastro B2B que validam empresas automaticamente 
          usando CNPJ e CNAEs permitidos. Simples, seguro e eficiente.
        </p>
        <Button 
          onClick={handleLogin} 
          size="lg" 
          className="h-14 px-8 text-lg"
          data-testid="button-login-hero"
        >
          Começar Agora
        </Button>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-3 gap-8">
          <Card className="hover-elevate">
            <CardHeader>
              <Shield className="w-12 h-12 text-primary mb-4" />
              <CardTitle>Validação Automática</CardTitle>
              <CardDescription>
                Integração com BrasilAPI e Minha Receita para validar CNPJs em tempo real
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover-elevate">
            <CardHeader>
              <Zap className="w-12 h-12 text-primary mb-4" />
              <CardTitle>Configuração Rápida</CardTitle>
              <CardDescription>
                Configure CNAEs permitidos e gere código embed em minutos
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover-elevate">
            <CardHeader>
              <Users className="w-12 h-12 text-primary mb-4" />
              <CardTitle>Multi-Tenant</CardTitle>
              <CardDescription>
                Crie múltiplos formulários com configurações diferentes para cada caso de uso
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <Card className="max-w-2xl mx-auto bg-primary text-primary-foreground">
          <CardHeader>
            <CardTitle className="text-3xl mb-4">Pronto para começar?</CardTitle>
            <CardDescription className="text-primary-foreground/80 text-lg">
              Faça login e crie seu primeiro formulário de validação B2B em minutos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleLogin}
              variant="secondary"
              size="lg"
              className="h-14 px-8 text-lg"
              data-testid="button-login-cta"
            >
              Acessar Plataforma
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t bg-card mt-20">
        <div className="container mx-auto px-4 py-8 text-center text-muted-foreground">
          <p>© 2025 Widget B2B. Sistema de validação CNPJ/CNAE.</p>
        </div>
      </footer>
    </div>
  );
}
