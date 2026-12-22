"use client";

import { useState, useTransition } from "react";
import { removeGuest } from "@/app/actions";
import type { Guest } from "@/lib/guests";

type Row = Guest & { date: string };

// Lowercase, without accents: "Genève" is found with "geneve".
function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function searchable(guest: Row) {
  return normalize(
    [guest.first_name, guest.last_name, guest.email, guest.address, guest.address_complement, guest.postal_code, guest.city, guest.country]
      .filter(Boolean)
      .join(" "),
  );
}

// The count, a search, and the list (one guest a row: name, address, e-mail, deletion).
export default function GuestList({ guests }: { guests: Row[] }) {
  const [query, setQuery] = useState("");
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const shown = words.length ? guests.filter((guest) => words.every((word) => searchable(guest).includes(word))) : guests;

  return (
    <section>
      <div className="mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <p className="flex items-baseline gap-3">
          <span className="text-6xl italic leading-none">{guests.length}</span>
          <span className="caps">{guests.length > 1 ? "adresses reçues" : "adresse reçue"}</span>
        </p>
        <label className="block w-full md:w-80">
          <span className="caps">Rechercher</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nom, ville, code postal…"
            className="mt-1 w-full rounded-none border-0 border-b border-rule bg-transparent py-2 text-lg outline-none transition-colors placeholder:italic placeholder:text-faint focus:border-ink"
          />
        </label>
      </div>

      {guests.length === 0 ? (
        <p className="mt-12 italic text-muted">Aucune adresse pour l’instant.</p>
      ) : shown.length === 0 ? (
        <p className="mt-12 italic text-muted">Aucun invité ne correspond à « {query} ».</p>
      ) : (
        <ul className="mt-8 border-t border-rule">
          {shown.map((guest) => (
            <GuestRow key={guest.id} guest={guest} />
          ))}
        </ul>
      )}
    </section>
  );
}

// "Supprimer" asks first ("Supprimer ? Oui / Non"); the row fades while it is deleted.
function GuestRow({ guest }: { guest: Row }) {
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      try {
        await removeGuest(guest.id);
      } catch {
        setFailed(true);
        setConfirming(false);
      }
    });

  return (
    <li
      className="grid gap-x-8 gap-y-2 border-b border-rule py-5 transition-opacity md:grid-cols-[1fr_1.4fr_1.2fr_9rem] md:items-baseline"
      style={{ opacity: pending ? 0.4 : 1 }}
    >
      <p className="text-xl">
        {guest.first_name} {guest.last_name}
      </p>

      <address className="not-italic leading-snug text-muted">
        {guest.address}
        {guest.address_complement && (
          <>
            <br />
            {guest.address_complement}
          </>
        )}
        <br />
        {guest.postal_code} {guest.city}
        <br />
        {guest.country}
      </address>

      <div className="leading-snug">
        {guest.email && (
          <a href={`mailto:${guest.email}`} className="break-all text-muted underline-offset-4 hover:underline">
            {guest.email}
          </a>
        )}
        <p className="text-sm text-faint">Reçu le {guest.date}</p>
      </div>

      <div className="flex items-baseline gap-3 md:justify-end">
        {confirming ? (
          <>
            <span className="text-sm italic">Supprimer ?</span>
            <button type="button" onClick={remove} disabled={pending} className="caps cursor-pointer text-danger">
              Oui
            </button>
            <button type="button" onClick={() => setConfirming(false)} disabled={pending} className="caps cursor-pointer">
              Non
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="caps cursor-pointer text-faint transition-colors hover:text-danger"
          >
            Supprimer
          </button>
        )}
        {failed && !confirming && <span className="text-sm text-danger">Échec, réessayez.</span>}
      </div>
    </li>
  );
}
