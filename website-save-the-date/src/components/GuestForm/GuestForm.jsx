"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import styles from "./style.module.scss";

const ERROR = "Une erreur est survenue, merci de réessayer.";
const EASE_OUT = [0.22, 1, 0.36, 1];
const SWAP = { duration: 0.5, ease: EASE_OUT };

// The fields, by section. half: two fields side by side (`wide` takes the larger share).
const SECTIONS = [
  {
    number: "01",
    title: "Vous",
    rows: [
      [
        { name: "first_name", label: "Prénom", placeholder: "Camille", autoComplete: "given-name", required: true },
        { name: "last_name", label: "Nom", placeholder: "Durand", autoComplete: "family-name", required: true },
      ],
      [{ name: "email", label: "E-mail", placeholder: "camille@exemple.fr", type: "email", autoComplete: "email" }],
    ],
  },
  {
    number: "02",
    title: "Votre adresse",
    rows: [
      [{ name: "address", label: "Adresse", placeholder: "12 rue des Tilleuls", autoComplete: "address-line1", required: true }],
      [{ name: "address_complement", label: "Complément d'adresse", placeholder: "Bâtiment, étage…", autoComplete: "address-line2" }],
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

function Field({ name, label, placeholder, type = "text", autoComplete, inputMode, required = false, wide = false }) {
  return (
    <label className={`${styles.field} ${wide ? styles.wide : ""}`}>
      <span className={styles.label}>
        <span className={styles.caps}>{label}</span>
        {!required && <span className={styles.optional}>facultatif</span>}
      </span>
      <input
        className={styles.input}
        name={name}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        required={required}
        maxLength={200}
      />
    </label>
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
