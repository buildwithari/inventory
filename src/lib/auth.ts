import "server-only";
import { redirect } from "next/navigation";
import { isAllowedEmail } from "./allowed";
import { createClient } from "./supabase/server";

// Data access guard: call at the top of every server page, action and route.
export async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims || !isAllowedEmail(claims.email as string | undefined)) {
    redirect("/login");
  }
  return { supabase, userId: claims.sub, email: claims.email as string };
}
