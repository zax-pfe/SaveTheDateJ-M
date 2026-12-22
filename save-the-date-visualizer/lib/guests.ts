import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requireSession } from "@/lib/session";

// The guests' addresses, in the Supabase "guests" table (filled by the Save the Date's form).
// The only way to them: each function checks the couple's session itself, so no page, action or
// route can reach the data without it.

export type Guest = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  address: string;
  address_complement: string | null;
  postal_code: string;
  city: string;
  country: string;
  created_at: string;
};

const COLUMNS = "id, first_name, last_name, email, address, address_complement, postal_code, city, country, created_at";

// Server only: the secret key bypasses the table's access rules.
function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL or SUPABASE_SECRET_KEY is missing.");
  return createClient(url, key, { auth: { persistSession: false } });
}

// All the guests, the latest first.
export async function getGuests(): Promise<Guest[]> {
  await requireSession();
  const { data, error } = await supabase()
    .from("guests")
    .select(COLUMNS)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Reading the guests failed (${error.code}).`);
  return data;
}

export async function deleteGuest(id: string) {
  await requireSession();
  const { error } = await supabase().from("guests").delete().eq("id", id);
  if (error) throw new Error(`Deleting the guest failed (${error.code}).`);
}
