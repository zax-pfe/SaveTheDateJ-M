import { getGuests, type Guest } from "@/lib/guests";

// GET /export: all the guests as a CSV file, for Excel or Numbers (address labels, mail merge).
// Semicolons and a BOM: French Excel opens it in columns, with its accents.
const COLUMNS: [string, (guest: Guest) => string | null][] = [
  ["Prénom", (guest) => guest.first_name],
  ["Nom", (guest) => guest.last_name],
  ["Adresse", (guest) => guest.address],
  ["Complément", (guest) => guest.address_complement],
  ["Code postal", (guest) => guest.postal_code],
  ["Ville", (guest) => guest.city],
  ["Pays", (guest) => guest.country],
  ["E-mail", (guest) => guest.email],
  ["Reçu le", (guest) => guest.created_at.slice(0, 10)],
];

// Quoted, inner quotes doubled. A value starting like a formula (=, +, -, @) gets an apostrophe:
// a guest's text never runs as a formula in the spreadsheet.
function cell(value: string | null) {
  const text = value ?? "";
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export async function GET() {
  // Checks the couple's session (to the login page otherwise).
  const guests = await getGuests();
  const rows = [
    COLUMNS.map(([title]) => cell(title)),
    ...guests.map((guest) => COLUMNS.map(([, value]) => cell(value(guest)))),
  ];
  const csv = "\uFEFF" + rows.map((row) => row.join(";")).join("\r\n");
  const date = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="invites-${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
