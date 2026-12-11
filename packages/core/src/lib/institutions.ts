import "server-only";
import { createClient } from "./supabase/server";
import type { Enums } from "./supabase/database.types";

export type InstitutionWithRoles = {
  id: string;
  name: string;
  slug: string;
  kind: Enums<"institution_kind">;
  status: Enums<"institution_status">;
  roles: Enums<"member_role">[];
};

/**
 * The institutions the signed-in person belongs to, with their roles in each, sorted by name.
 * Row-level security limits the query to their own memberships.
 */
export async function getMyInstitutions(userId: string): Promise<InstitutionWithRoles[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("memberships")
    .select("role, institution:institutions!inner(id, name, slug, kind, status)")
    .eq("user_id", userId);
  if (error) throw new Error("Could not load memberships", { cause: error });

  const byId = new Map<string, InstitutionWithRoles>();
  for (const { role, institution } of data) {
    const entry = byId.get(institution.id) ?? { ...institution, roles: [] };
    entry.roles.push(role);
    byId.set(institution.id, entry);
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}
