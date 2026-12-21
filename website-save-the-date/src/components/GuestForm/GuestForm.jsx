"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import styles from "./style.module.scss";

const ERROR = "Une erreur est survenue, merci de réessayer.";
const EASE_OUT = [0.22, 1, 0.36, 1];
const SWAP = { duration: 0.5, ease: EASE_OUT };
// The calendar button giving way to the calendars.
const CHOICES = { duration: 0.25, ease: EASE_OUT };

// The wedding, on the thank-you screen and in the guests' calendars (all day: no time yet).
const WEDDING = {
  title: "Mariage de Marie et Jean",
  venue: "Château de Villersexel",
  street: "63 place de l’Hôtel de Ville",
  city: "70110 Villersexel",
};
const LOCATION = `${WEDDING.venue}, ${WEDDING.street}, ${WEDDING.city}`;
// Apple and Outlook open the .ics file (public/, same event): the phone or computer asks to add it.
// Google opens its own event page, prefilled.
const CALENDARS = [
  { label: "Apple", href: "/mariage-marie-jean.ics" },
  {
    label: "Google",
    href: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(WEDDING.title)}&dates=20280603/20280604&location=${encodeURIComponent(LOCATION)}`,
    external: true,
  },
  { label: "Outlook", href: "/mariage-marie-jean.ics" },
];

// The fields, by section. A row of two fields shows them side by side (`wide` takes the larger share).
const SECTIONS = [
  {
    number: "01",
    title: "Vous",
    rows: [
      [
        { name: "first_name", label: "Prénom", placeholder: "Camille", autoComplete: "given-name", required: true },
        { name: "last_name", label: "Nom", placeholder: "Durand", autoComplete: "family-name", required: true },
      ],
    ],
  },
  {
    number: "02",
    title: "Votre adresse",
    rows: [
      [{ name: "address", label: "Adresse", placeholder: "12 rue des Tilleuls", autoComplete: "address-line1", required: true }],
      [
        { name: "postal_code", label: "Code postal", placeholder: "70110", autoComplete: "postal-code", inputMode: "numeric", required: true },
        { name: "city", label: "Ville", placeholder: "Villersexel", autoComplete: "address-level2", required: true, wide: true },
      ],
      [{ name: "country", label: "Pays", placeholder: "France", autoComplete: "country-name", required: true }],
    ],
  },
];

// The address form (opened from the mailbox), then the thank-you screen.
export default function GuestForm({ onClose }) {
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (status === "loading") return;

    const data = Object.fromEntries(new FormData(event.currentTarget));
    setStatus("loading");

    try {
      const response = await fetch("/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      // A server error may not answer JSON: the French message then.
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || ERROR);
      setStatus("success");
    } catch (error) {
      setErrorMessage(error.message && !error.message.startsWith("Failed") ? error.message : ERROR);
      setStatus("error");
    }
  }

  return (
    <div className={styles.sheet}>
      <header className={styles.header}>
        <span className={styles.caps}>Le faire-part</span>
        <button type="button" className={`${styles.caps} ${styles.close}`} onClick={onClose}>
          Fermer
        </button>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        {status === "success" ? (
          <motion.div
            key="thanks"
            className={styles.thanks}
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SWAP}
          >
            <div className={styles.thanksBody}>
              <p className={styles.caps}>Bien reçu</p>
              <h2 className={styles.merci}>Merci.</h2>
              <p className={styles.thanksText}>
                Votre adresse est arrivée dans notre boîte aux lettres. Le faire-part suivra par la poste.
              </p>
              <p className={styles.signature}>
                <span className={styles.dash} aria-hidden="true" />
                Marie et Jean
                <span className={styles.dash} aria-hidden="true" />
              </p>
            </div>

            {/* The date and the place, rising just after the thanks. */}
            <motion.section
              className={styles.event}
              aria-label="Le mariage"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SWAP, delay: 0.15 }}
            >
              <p className={styles.caps}>Le rendez-vous</p>
              <p className={styles.eventDate}>
                <time dateTime="2028-06-03">Samedi 3 juin 2028</time>
              </p>
              <address className={styles.place}>
                <span className={styles.venue}>{WEDDING.venue}</span>
                <span>{WEDDING.street}</span>
                <span>{WEDDING.city}</span>
              </address>
              <AddToCalendar />
            </motion.section>

            <LinedButton onClick={onClose}>Retour</LinedButton>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            className={styles.form}
            onSubmit={handleSubmit}
            exit={{ opacity: 0, y: -12 }}
            transition={SWAP}
          >
            <h2 className={styles.title}>Où vous écrire ?</h2>
            <p className={styles.intro}>Laissez-nous votre adresse, le faire-part officiel vous parviendra par la poste.</p>

            {SECTIONS.map(({ number, title, rows }) => (
              <fieldset key={number} className={styles.section}>
                <legend className={styles.legend}>
                  <span className={styles.number}>{number}</span>
                  <span className={styles.dash} aria-hidden="true" />
                  <span className={styles.caps}>{title}</span>
                </legend>
                {rows.map((fields) => (
                  <div key={fields[0].name} className={fields.length > 1 ? styles.row : undefined}>
                    {fields.map((field) => (
                      <Field key={field.name} {...field} />
                    ))}
                  </div>
                ))}
              </fieldset>
            ))}

            <p className={styles.privacy}>
              Vos coordonnées sont recueillies uniquement pour vous envoyer le faire-part officiel de notre mariage.
            </p>

            {status === "error" && (
              <p className={styles.error} role="alert">
                {errorMessage}
              </p>
            )}

            <LinedButton type="submit" disabled={status === "loading"}>
              {status === "loading" ? "Envoi…" : "Envoyer"}
            </LinedButton>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({ name, label, placeholder, autoComplete, inputMode, required = false, wide = false }) {
  return (
    <label className={`${styles.field} ${wide ? styles.wide : ""}`}>
      <span className={styles.label}>
        <span className={styles.caps}>{label}</span>
      </span>
      <input
        className={styles.input}
        name={name}
        type="text"
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        required={required}
        maxLength={200}
      />
    </label>
  );
}

// "Ajouter au calendrier" in a thin frame; once tapped, the same frame holds the calendars to
// choose from (focus goes to the first one).
function AddToCalendar() {
  const [open, setOpen] = useState(false);

  return (
    <div className={styles.calendar}>
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.div
            key="choices"
            className={styles.calendarChoices}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={CHOICES}
          >
            {CALENDARS.map(({ label, href, external }, index) => (
              <a
                key={label}
                className={styles.calendarChoice}
                href={href}
                // The button it replaces had the focus (React's autoFocus skips links).
                ref={index === 0 ? (link) => link?.focus({ preventScroll: true }) : undefined}
                {...(external && { target: "_blank", rel: "noopener noreferrer" })}
              >
                <span className={styles.caps}>{label}</span>
              </a>
            ))}
          </motion.div>
        ) : (
          <motion.button
            key="button"
            type="button"
            className={styles.calendarButton}
            onClick={() => setOpen(true)}
            exit={{ opacity: 0 }}
            transition={CHOICES}
          >
            <span className={styles.caps}>Ajouter au calendrier</span>
            <span className={styles.plus} aria-hidden="true" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

// A word between two thin lines, as the loader's "Entrer".
function LinedButton({ children, type = "button", ...props }) {
  return (
    <div className={styles.lined}>
      <span className={styles.line} aria-hidden="true" />
      <button type={type} className={`${styles.caps} ${styles.linedButton}`} {...props}>
        {children}
      </button>
      <span className={styles.line} aria-hidden="true" />
    </div>
  );
}
