import { RegistrationWidget } from "@/components/registration-widget";

export default function WidgetDemo() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2" data-testid="text-demo-title">
            Widget B2B Demo
          </h1>
          <p className="text-muted-foreground" data-testid="text-demo-description">
            Experiência de cadastro premium para empresas
          </p>
        </div>
        <RegistrationWidget />
      </div>
    </div>
  );
}
