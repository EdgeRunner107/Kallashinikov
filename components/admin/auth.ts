import { createBrowserClient } from "@supabase/ssr";
export function client() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
export async function logout() {
  await client().auth.signOut({ scope: "local" });
  location.replace("/admin/login");
}
