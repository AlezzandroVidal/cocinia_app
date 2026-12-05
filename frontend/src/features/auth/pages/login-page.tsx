import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate } from "react-router";
import { z } from "zod";

import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LoginForm, type LoginValues } from "@/features/auth/components/login-form";
import { LoginHero } from "@/features/auth/components/login-hero";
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

  // Fueguito reacciona al formulario: piensa mientras entra y se pone triste si falla
  const { isSubmitting, errors } = form.formState;
  const pose = isSubmitting ? "thinking" : errors.root ? "sad" : "wave";

  return (
    <main className="grid min-h-dvh bg-canvas lg:grid-cols-[1.1fr_1fr]">
      <LoginHero pose={pose} />
      <section className="relative z-10 -mt-6 flex flex-col rounded-t-xl bg-canvas px-6 pt-8 pb-10 lg:mt-0 lg:justify-center lg:rounded-none lg:px-16">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-col gap-6">
          <div>
            <p className="text-sm font-bold tracking-wide text-primary-600 uppercase">
              Personal del restaurante
            </p>
            <h1 className="mt-1 text-3xl font-extrabold text-ink">Ingreso del personal</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Usa la cuenta que te dio el administrador.
            </p>
          </div>
          <LoginForm form={form} onSubmit={onSubmit} />
        </div>
      </section>
    </main>
  );
}
