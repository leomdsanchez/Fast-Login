import { useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { RegistrationWidget } from "@/components/registration-widget";
import type { Widget } from "@shared/schema";

export default function WidgetPublic() {
  const [, params] = useRoute("/widget/:slug");

  const { data: widget, isLoading } = useQuery<Widget>({
    queryKey: ["/api/widget", params?.slug],
    enabled: !!params?.slug,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!widget) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-4">
          <h1 className="text-2xl font-semibold">Formulário não encontrado</h1>
          <p className="text-muted-foreground">
            O link que você acessou não é válido ou foi removido.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <RegistrationWidget publicToken={widget.publicToken} widgetName={widget.name} />
    </div>
  );
}
