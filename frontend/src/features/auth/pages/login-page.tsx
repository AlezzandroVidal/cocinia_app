import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate } from "react-router";
import { z } from "zod";

import logo from "@/assets/brand/cocinia-logo-dark.png";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { fetchProfile, signIn } from "@/lib/auth/api";
import { useStaffProfile } from "@/lib/auth/use-staff-profile";
import { ROLE_HOME } from "@/lib/auth/roles";
import { queryKeys } from "@/lib/query-keys";

const schema = z.object({
  email: z.email("Escribe un correo válido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

type LoginValues = z.infer<typeof schema>;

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

  const { isSubmitting, errors } = form.formState;

  return (
    <main className="grid min-h-screen place-items-center bg-canvas p-4">
      <Card className="flex w-full max-w-sm flex-col gap-6 p-8">
        <img src={logo} alt="Cocinia" className="h-8 w-auto self-center" />
        <div className="text-center">
          <h1 className="text-xl font-extrabold text-ink">Ingreso del personal</h1>
          <p className="text-sm text-muted-foreground">
            Usa la cuenta que te dio el administrador.
          </p>
        </div>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correo</FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="email" className="h-11" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contraseña</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete="current-password"
                      className="h-11"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {errors.root && (
              <p role="alert" className="text-sm font-medium text-danger">
                {errors.root.message}
              </p>
            )}
            <Button type="submit" size="lg" disabled={isSubmitting}>
              {isSubmitting && <LoaderCircle className="animate-spin" />}
              Ingresar
            </Button>
          </form>
        </Form>
      </Card>
    </main>
  );
}
