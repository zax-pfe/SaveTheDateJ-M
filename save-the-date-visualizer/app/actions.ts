"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { deleteGuest } from "@/lib/guests";
import { createSession, deleteSession, isPassword } from "@/lib/session";

// Server Actions are public endpoints: each one checks what it needs itself (the password here,
// the session inside lib/guests).

export type LoginState = { error?: string };

// A wrong password waits a moment before answering: guessing is slower.
const WRONG_PASSWORD_DELAY = 1000;

export async function login(_state: LoginState, formData: FormData): Promise<LoginState> {
  const password = String(formData.get("password") ?? "");
  if (!isPassword(password)) {
    await new Promise((resolve) => setTimeout(resolve, WRONG_PASSWORD_DELAY));
    return { error: "Mot de passe incorrect." };
  }
  await createSession();
  redirect("/");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function removeGuest(id: string) {
  if (!UUID.test(id)) throw new Error("Invalid guest id.");
  await deleteGuest(id);
  // The list is read again, without the deleted guest.
  refresh();
}
