import type { StaffRole } from "@/lib/auth/roles";

export interface StaffProfile {
  id: string;
  role: StaffRole;
  fullName: string;
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
}

const supabaseClient = () => import("@/lib/supabase").then((m) => m.getSupabase());

export async function signIn(email: string, password: string) {
  const { error } = await (await supabaseClient()).auth.signInWithPassword({ email, password });
  if (error) throw new Error("Correo o contraseña incorrectos");
}

export async function signOut() {
  await (await supabaseClient()).auth.signOut();
}

export async function fetchProfile(): Promise<StaffProfile | null> {
  const supabase = await supabaseClient();
  const { data: auth } = await supabase.auth.getSession();
  if (!auth.session) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, role, full_name, is_active, restaurant_id, restaurants(name, slug)")
    .eq("id", auth.session.user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data?.is_active || !data.restaurants) return null;
  return {
    id: data.id,
    role: data.role,
    fullName: data.full_name,
    restaurantId: data.restaurant_id,
    restaurantName: data.restaurants.name,
    restaurantSlug: data.restaurants.slug,
  };
}
