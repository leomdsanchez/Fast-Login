import { useState, useRef, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ShoppingCart, Loader2, Check, Copy, AlertCircle, ArrowRight, Lock as LockIcon, Eye, EyeOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { type CNPJValidationResponse } from "@shared/schema";

type WidgetStep = "cnpj" | "validating" | "email" | "success" | "error";

interface RegistrationWidgetProps {
  publicToken?: string;
  widgetName?: string;
}

export function RegistrationWidget({ 
  publicToken = "demo-widget",
  widgetName = "Cadastro B2B"
}: RegistrationWidgetProps = {}) {
  const { toast } = useToast();
  
  // State
  const [step, setStep] = useState<WidgetStep>("cnpj");
  const [cnpj, setCnpj] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [cnae, setCnae] = useState("");
  const [generatedPassword, setGeneratedPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isEmailValid, setIsEmailValid] = useState(false);
  
  // Refs
  const emailInputRef = useRef<HTMLInputElement>(null);

  // Auto-focus email when step changes to email
  useEffect(() => {
    if (step === "email" && emailInputRef.current) {
      setTimeout(() => {
        if (emailInputRef.current) {
          emailInputRef.current.focus();
        }
      }, 100);
    }
  }, [step]);

  // Validate email format with debounce (1 second after typing stops)
  useEffect(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    const timeoutId = setTimeout(() => {
      setIsEmailValid(emailRegex.test(email));
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [email]);

  // Check CNPJ mutation (Step 1 - no email required)
  const checkCnpjMutation = useMutation({
    mutationFn: async (cnpjValue: string) => {
      return apiRequest<any>("POST", "/api/check-cnpj", {
        publicToken,
        cnpj: cnpjValue,
      });
    },
    onSuccess: (response) => {
      if (response.alreadyRegistered) {
        // Redirect directly to NuvemShop
        toast({
          title: "CNPJ já cadastrado! 🎉",
          description: "Redirecionando para sua loja...",
        });
        setTimeout(() => {
          window.location.href = "https://www.nuvemshop.com.br/login";
        }, 1500);
        return;
      }
      
      if (response.valid && response.companyData) {
        // Store company data
        setCompanyName(response.companyData.companyName);
        setCnae(response.companyData.cnae);
        
        // Email will be typed by user (API doesn't provide it)
        setEmail("");
        
        // Move to email step
        setStep("email");
      } else {
        setErrorMessage(response.message);
        setStep("error");
      }
    },
    onError: (error: any) => {
      setErrorMessage(error.message || "Erro ao validar CNPJ. Tente novamente.");
      setStep("error");
    },
  });

  // Create account mutation
  const createAccountMutation = useMutation({
    mutationFn: async (emailValue: string) => {
      return apiRequest<CNPJValidationResponse>("POST", "/api/validate-cnpj", {
        publicToken,
        cnpj: cnpj.replace(/\D/g, ""),
        email: emailValue,
      });
    },
    onSuccess: (response) => {
      if (response.valid && response.account) {
        setGeneratedPassword(response.account.password);
        setStep("success");
      } else {
        setErrorMessage(response.message);
        setStep("error");
      }
    },
    onError: (error: any) => {
      setErrorMessage(error.message || "Erro ao criar conta. Tente novamente.");
      setStep("error");
    },
  });

  // Format CNPJ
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

  // Handlers
  const handleCnpjSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCnpj = cnpj.replace(/\D/g, "");
    
    if (cleanCnpj.length !== 14) {
      toast({
        variant: "destructive",
        title: "CNPJ inválido",
        description: "Digite um CNPJ válido com 14 dígitos",
      });
      return;
    }
    
    setStep("validating");
    checkCnpjMutation.mutate(cleanCnpj);
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !email.includes("@")) {
      toast({
        variant: "destructive",
        title: "Email inválido",
        description: "Digite um email válido",
      });
      return;
    }
    
    createAccountMutation.mutate(email);
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(generatedPassword);
    toast({
      title: "Senha copiada! 🎉",
      description: "Redirecionando para sua loja...",
    });
    
    // Redirect after 1 second
    setTimeout(() => {
      window.location.href = "https://www.nuvemshop.com.br/login";
    }, 1000);
  };

  const resetForm = () => {
    setStep("cnpj");
    setCnpj("");
    setEmail("");
    setErrorMessage("");
    setCompanyName("");
    setCnae("");
  };

  return (
    <Card className="border shadow-xl rounded-2xl transition-all duration-300 overflow-hidden max-w-md mx-auto">
      <AnimatePresence mode="wait">
        {/* Step 1: CNPJ Input */}
        {step === "cnpj" && (
          <motion.div
            key="cnpj"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <CardHeader className="space-y-1 p-8">
              <CardTitle className="text-2xl font-semibold">
                {widgetName}
              </CardTitle>
              <CardDescription>
                Digite seu CNPJ para verificar se sua empresa pode comprar
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
              <form onSubmit={handleCnpjSubmit} className="space-y-4" autoComplete="on">
                <div className="space-y-2">
                  <div className="relative">
                    <Input
                      type="text"
                      name="cnpj"
                      id="cnpj-input"
                      placeholder="00.000.000/0000-00"
                      value={cnpj}
                      onChange={(e) => setCnpj(formatCNPJ(e.target.value))}
                      maxLength={18}
                      className="h-14 text-lg font-mono pr-10 rounded-lg"
                      autoComplete="on"
                      autoFocus
                    />
                    <LockIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <LockIcon className="h-3 w-3" />
                    Seus dados estão seguros e criptografados
                  </p>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full h-14 text-lg rounded-lg"
                >
                  <ShoppingCart className="h-5 w-5 mr-2" />
                  Comprar Agora
                </Button>
              </form>
            </CardContent>
          </motion.div>
        )}

        {/* Validating State */}
        {step === "validating" && (
          <motion.div
            key="validating"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
          >
            <CardContent className="p-16 flex flex-col items-center justify-center">
              <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
              <p className="text-lg font-medium">Validando sua empresa...</p>
              <p className="text-sm text-muted-foreground mt-1">Aguarde um momento</p>
            </CardContent>
          </motion.div>
        )}

        {/* Step 2: Email Confirmation */}
        {step === "email" && (
          <motion.div
            key="email"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <CardHeader className="space-y-1 p-8">
              <CardTitle className="text-2xl font-semibold">
                Empresa Habilitada! 🎉
              </CardTitle>
              <CardDescription>
                {companyName}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
              <form onSubmit={handleEmailSubmit} className="space-y-4" autoComplete="on">
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Digite seu email de cadastro
                  </label>
                  <Input
                    ref={emailInputRef}
                    type="email"
                    name="email"
                    placeholder="seu@empresa.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12 text-lg rounded-lg"
                    autoComplete="email"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Será usado para acessar sua conta na loja
                  </p>
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full h-12 rounded-lg"
                  disabled={!isEmailValid || createAccountMutation.isPending}
                >
                  {createAccountMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Criando conta...
                    </>
                  ) : (
                    <>
                      <ArrowRight className="h-5 w-5 mr-2" />
                      Continuar
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </motion.div>
        )}

        {/* Step 3: Success - Password Generated */}
        {step === "success" && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1.02 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <CardHeader className="space-y-1 text-center p-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
                className="mx-auto h-16 w-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4"
              >
                <Check className="h-8 w-8 text-green-500" />
              </motion.div>
              <CardTitle className="text-2xl font-semibold">
                Conta Criada com Sucesso!
              </CardTitle>
              <CardDescription>
                Copie sua senha de acesso
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 p-8 pt-0">
              <div className="space-y-2">
                <div className="relative">
                  <div className="bg-muted rounded-lg border-2 border-dashed flex items-center justify-between px-6 py-5">
                    <div className="flex-1 font-mono text-2xl text-center tracking-wider select-all">
                      {showPassword ? generatedPassword : "••••-••••-••••"}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-10 w-10 p-0 hover:bg-muted-foreground/10 flex-shrink-0 ml-2"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <Eye className="h-5 w-5 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground text-center">
                  Guarde esta senha em um local seguro
                </p>
              </div>

              <Button
                onClick={handleCopyPassword}
                size="lg"
                className="w-full h-14 text-lg rounded-lg"
              >
                <Copy className="h-5 w-5 mr-2" />
                Copiar Senha e Ir para Loja
              </Button>
            </CardContent>
          </motion.div>
        )}

        {/* Error State */}
        {step === "error" && (
          <motion.div
            key="error"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="animate-shake"
          >
            <CardHeader className="space-y-1 text-center p-8">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200 }}
                className="mx-auto h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4"
              >
                <AlertCircle className="h-8 w-8 text-destructive" />
              </motion.div>
              <CardTitle className="text-2xl font-semibold">
                Cadastro Não Autorizado
              </CardTitle>
              <CardDescription>
                {errorMessage}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8 pt-0">
              <Button
                onClick={resetForm}
                variant="outline"
                size="lg"
                className="w-full h-12 rounded-lg"
              >
                Tentar Novamente
              </Button>
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
