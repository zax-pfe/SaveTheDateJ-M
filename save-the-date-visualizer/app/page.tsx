import { Suspense } from "react";
import { logout } from "@/app/actions";
import { getGuests } from "@/lib/guests";
import GuestList from "./guest-list";

const DATE = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });

// The guests' addresses, for the couple. The header is static; the list reads the session (cookie),
// so it streams in behind the Suspense boundary (Cache Components) and sends to /login without it.
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10 md:px-10 md:py-14">
      <header className="flex flex-wrap items-end justify-between gap-6 border-b border-ink pb-6">
        <div>
          <p className="caps">Marie et Jean</p>
          <h1 className="mt-2 text-4xl italic md:text-5xl">Les invités</h1>
        </div>
        <nav className="flex items-center gap-7 pb-1">
          {/* A file download, not a page: a plain link. */}
          <a href="/export" download className="caps underline-offset-4 hover:underline">
            Exporter (CSV)
          </a>
          <form action={logout}>
            <button type="submit" className="caps cursor-pointer text-muted underline-offset-4 hover:underline">
              Déconnexion
            </button>
          </form>
        </nav>
      </header>

      <Suspense fallback={<p className="mt-10 italic text-muted">Chargement des invités…</p>}>
        <Guests />
      </Suspense>
    </main>
  );
}

async function Guests() {
  const guests = await getGuests();
  return <GuestList guests={guests.map((guest) => ({ ...guest, date: DATE.format(new Date(guest.created_at)) }))} />;
}
