import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ShoppingCart, Loader2, Check, Copy, Lock, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cnpjValidationRequestSchema, type CNPJValidationRequest, type CNPJValidationResponse } from "@shared/schema";

type WidgetState = "form" | "validating" | "success" | "error";

// Use the shared schema from @shared/schema.ts
type RegistrationFormValues = CNPJValidationRequest;

export function RegistrationWidget() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [state, setState] = useState<WidgetState>("form");
  const [generatedPassword, setGeneratedPassword] = useState("");
  const [passwordCopied, setPasswordCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(cnpjValidationRequestSchema),
    defaultValues: {
      cnpj: "",
      email: "",
      whatsapp: "",
    },
  });

  const validateMutation = useMutation({
    mutationFn: async (data: CNPJValidationRequest) => {
      return apiRequest<CNPJValidationResponse>("POST", "/api/validate-cnpj", data);
    },
    onSuccess: (response) => {
      if (response.valid && response.account) {
        setGeneratedPassword(response.account.password);
        setState("success");
      } else {
        setErrorMessage(response.message);
        setState("error");
      }
    },
    onError: (error: any) => {
      setErrorMessage(error.message || "Erro ao validar CNPJ. Tente novamente.");
      setState("error");
    },
  });

  const formatCNPJ = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 14) {
      return numbers
        .replace(/(\d{2})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1/$2")
        .replace(/(\d{4})(\d)/, "$1-$2");
    }
    return value;
  };

  const onSubmit = (data: RegistrationFormValues) => {
    setState("validating");
    
    const cleanCnpj = data.cnpj.replace(/\D/g, "");
    validateMutation.mutate({
      cnpj: cleanCnpj,
      email: data.email,
      whatsapp: data.whatsapp || undefined,
    });
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(generatedPassword);
    setPasswordCopied(true);
    toast({
      title: "Senha copiada!",
      description: "Guarde sua senha em um local seguro.",
    });
  };

  const handleGoToLogin = () => {
    setLocation("/login");
  };

  const resetForm = () => {
    setState("form");
    setErrorMessage("");
    form.reset();
  };

  return (
    <Card className="border shadow-xl rounded-2xl transition-all duration-300 overflow-hidden">
      <AnimatePresence mode="wait">
        {state === "form" && (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <CardHeader className="space-y-1 p-8">
              <CardTitle className="text-2xl font-semibold" data-testid="text-widget-title">
                Cadastro B2B
              </CardTitle>
              <CardDescription data-testid="text-widget-description">
                Valide seu CNPJ e crie sua conta empresarial
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="cnpj"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">
                          CNPJ <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              {...field}
                              data-testid="input-cnpj"
                              type="text"
                              placeholder="00.000.000/0000-00"
                              maxLength={18}
                              className="h-12 font-mono pr-10 rounded-lg transition-all duration-200"
                              onChange={(e) => {
                                const formatted = formatCNPJ(e.target.value);
                                field.onChange(formatted);
                              }}
                            />
                            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          </div>
                        </FormControl>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Lock className="h-3 w-3" />
                          Seus dados estão seguros
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">
                          E-mail <span className="text-destructive">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            data-testid="input-email"
                            type="email"
                            placeholder="seu@empresa.com"
                            className="h-12 rounded-lg transition-all duration-200"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="whatsapp"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">
                          WhatsApp (opcional)
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            data-testid="input-whatsapp"
                            type="tel"
                            placeholder="(00) 00000-0000"
                            className="h-12 rounded-lg transition-all duration-200"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    data-testid="button-submit"
                    type="submit"
                    className="w-full h-12 rounded-lg transition-all duration-150"
                    size="default"
                    disabled={validateMutation.isPending}
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Comprar agora
                  </Button>
                </form>
              </Form>
            </CardContent>
          </motion.div>
        )}

        {state === "validating" && (
          <motion.div
            key="validating"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="p-8"
          >
            <div className="flex flex-col items-center justify-center py-12 space-y-4" data-testid="container-validating">
              <Loader2 className="h-12 w-12 animate-spin text-primary" data-testid="icon-loading" />
              <p className="text-base text-muted-foreground" data-testid="text-validating">
                Validando CNPJ...
              </p>
            </div>
          </motion.div>
        )}

        {state === "success" && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1.02 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <CardHeader className="space-y-1 text-center p-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
                className="mx-auto h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4"
                data-testid="icon-success-container"
              >
                <Check className="h-8 w-8 text-green-500" data-testid="icon-success" />
              </motion.div>
              <CardTitle className="text-2xl font-semibold" data-testid="text-success-title">
                Cadastro aprovado!
              </CardTitle>
              <CardDescription data-testid="text-success-description">
                Sua conta foi criada com sucesso
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 p-8 pt-0">
              <div className="space-y-2">
                <Label className="text-sm font-medium">Sua senha gerada</Label>
                <div className="relative">
                  <div className="bg-muted rounded-lg p-4 font-mono text-2xl text-center tracking-wider select-all" data-testid="text-password">
                    {generatedPassword}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground text-center">
                  Copie e guarde esta senha em um local seguro
                </p>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, ease: "easeOut" }}
              >
                <Button
                  data-testid="button-copy-password"
                  onClick={handleCopyPassword}
                  variant="outline"
                  className="w-full h-12 rounded-lg transition-all duration-150"
                  size="default"
                >
                  {passwordCopied ? (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Senha copiada!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 mr-2" />
                      Copiar senha
                    </>
                  )}
                </Button>
              </motion.div>

              <AnimatePresence>
                {passwordCopied && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ delay: 0.5, ease: "easeOut" }}
                  >
                    <Button
                      data-testid="button-go-login"
                      onClick={handleGoToLogin}
                      className="w-full h-12 rounded-lg transition-all duration-150"
                      size="default"
                    >
                      Fazer login
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </motion.div>
        )}

        {state === "error" && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="animate-shake"
          >
            <CardHeader className="space-y-1 text-center p-8">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200 }}
                className="mx-auto h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4"
                data-testid="icon-error-container"
              >
                <AlertCircle className="h-8 w-8 text-destructive" data-testid="icon-error" />
              </motion.div>
              <CardTitle className="text-2xl font-semibold" data-testid="text-error-title">
                Cadastro não autorizado
              </CardTitle>
              <CardDescription data-testid="text-error-message">
                {errorMessage}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
              <Button
                data-testid="button-try-again"
                onClick={resetForm}
                variant="outline"
                className="w-full h-12 rounded-lg transition-all duration-150"
                size="default"
              >
                Tentar novamente
              </Button>
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
