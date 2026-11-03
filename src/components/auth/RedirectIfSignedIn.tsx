import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

// Sends signed-in users away from the login/register pages.
// Render inside <Suspense> because it reads the session cookie.
export async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/profile");
  return null;
}
