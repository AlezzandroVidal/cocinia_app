import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { z } from "zod";

import { Fueguito } from "@/components/brand/fueguito";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Card } from "@/components/ui/card";
import { LoginForm, type LoginValues } from "@/features/auth/components/login-form";
import { fetchProfile, signIn } from "@/lib/auth/api";
import { useStaffProfile } from "@/lib/auth/use-staff-profile";
import { ROLE_HOME } from "@/lib/auth/roles";
import { queryKeys } from "@/lib/query-keys";

const schema = z.object({
  email: z.email("Escribe un correo válido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

export function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: profile } = useStaffProfile();
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  if (profile) return <Navigate to={ROLE_HOME[profile.role]} replace />;

  const onSubmit = async ({ email, password }: LoginValues) => {
    try {
      await signIn(email, password);
      const next = await queryClient.fetchQuery({
        queryKey: queryKeys.profile,
        queryFn: fetchProfile,
        staleTime: 0,
      });
      if (!next) throw new Error("Tu usuario no tiene un perfil activo");
      navigate(ROLE_HOME[next.role], { replace: true });
    } catch (error) {
      form.setError("root", { message: (error as Error).message });
    }
  };

  // Fueguito reacciona al formulario: piensa mientras entra y se estresa si falla
  const { isSubmitting, errors } = form.formState;
  const pose = isSubmitting ? "thinking" : errors.root ? "stressed" : "wave";

  return (
    <main className="grid min-h-dvh place-items-center bg-canvas p-4">
      <div className="flex w-full max-w-sm flex-col items-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={pose}
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="relative z-10 -mb-6"
          >
            <Fueguito pose={pose} float className="h-28" alt="Fueguito, la mascota de Cocinia" />
          </motion.div>
        </AnimatePresence>
        <Card className="flex w-full flex-col gap-6 p-8 pt-10">
          <BrandLogo className="h-8 self-center" />
          <div className="text-center">
            <h1 className="text-xl font-extrabold text-ink">Ingreso del personal</h1>
            <p className="text-sm text-muted-foreground">
              Usa la cuenta que te dio el administrador.
            </p>
          </div>
          <LoginForm form={form} onSubmit={onSubmit} />
        </Card>
      </div>
    </main>
  );
}
