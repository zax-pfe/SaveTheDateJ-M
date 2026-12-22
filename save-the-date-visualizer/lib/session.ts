import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// The couple's session: a cookie holding its expiry date, signed with SESSION_SECRET (HMAC) so it
// can't be forged. No database: the only user is "the couple", with one password (ADMIN_PASSWORD).
const COOKIE = "visualizer_session";
// How long a login lasts (s).
const DURATION = 60 * 60 * 24 * 7;

function secret() {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET is missing or shorter than 32 characters.");
  return value;
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

// Compares in constant time (no hint from how long the comparison takes).
function same(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

// Whether this is the couple's password. Both are signed first: same length, constant-time compare.
export function isPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new Error("ADMIN_PASSWORD is missing.");
  return same(sign(password), sign(expected));
}

// After a correct password (Server Function only: cookies can't be set while rendering).
export async function createSession() {
  const expires = String(Date.now() + DURATION * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURATION,
  });
}

export async function deleteSession() {
  (await cookies()).delete(COOKIE);
}

// Whether the request comes from the couple: a cookie with a valid signature, not expired.
export async function hasSession() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [expires, signature] = value.split(".");
  // The expiry is checked against the time of the request, never of a prerender (Cache Components).
  await io();
  return Boolean(signature) && same(signature, sign(expires)) && Number(expires) > Date.now();
}

// For every read or change of the guests: not the couple, back to the login page.
export async function requireSession() {
  if (!(await hasSession())) redirect("/login");
}
