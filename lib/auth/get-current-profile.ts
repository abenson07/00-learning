import { createClient } from "@/lib/supabase/server";

export async function getCurrentProfile() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return null;
  const { data } = await supabase
    .from("profiles")
    .select("id, role, selected_product_id")
    .eq("id", auth.claims.sub)
    .maybeSingle();
  return data;
}

export async function requireAdmin() {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") {
    throw new Error("Forbidden: admin role required");
  }
  return profile;
}
