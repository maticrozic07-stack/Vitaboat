import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "./db";

export const SESSION_COOKIE = "lp_session";
const SESSION_DAYS = 30;
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

// Lažni hash: uporabimo ga, ko račun ne obstaja, da čas odziva ne razkrije obstoja računa.
const DUMMY_HASH = bcrypt.hashSync("leadpilot-dummy-password", 12);

export async function verifyPassword(password: string, hash: string | null | undefined) {
  return bcrypt.compare(password, hash ?? DUMMY_HASH);
}

/** Ustvari sejo: v bazi hranimo samo hash žetona, žeton gre v httpOnly piškotek. */
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  // Pospravimo potekle seje uporabnika.
  await db.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  await db.session.create({ data: { tokenHash: sha256(token), userId, expiresAt } });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  store.delete(SESSION_COOKIE);
}

/** Vrne prijavljenega uporabnika in njegovo podjetje (ali null). Rezultat je predpomnjen za en zahtevek. */
export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { include: { business: true } } },
  });
  if (!session || session.expiresAt < new Date()) return null;
  const { user } = session;
  if (!user.business) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    business: user.business,
  };
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** Za zaščitene strani in akcije: brez prijave preusmeri na /login. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function isLoginLocked(email: string) {
  const since = new Date(Date.now() - LOCK_MINUTES * 60 * 1000);
  const count = await db.loginAttempt.count({ where: { email, createdAt: { gte: since } } });
  return count >= MAX_FAILED_LOGINS;
}

export async function recordFailedLogin(email: string) {
  await db.loginAttempt.create({ data: { email } });
}

export async function clearFailedLogins(email: string) {
  await db.loginAttempt.deleteMany({ where: { email } });
}
