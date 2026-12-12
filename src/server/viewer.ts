import "server-only";
import type { Viewer } from "@/simulations/types";
import { getSessionUser } from "./session";

/** The logged-in user, reduced to what client components may see. */
export async function getViewer(): Promise<Viewer | null> {
  const user = await getSessionUser();
  return user ? { email: user.email } : null;
}
