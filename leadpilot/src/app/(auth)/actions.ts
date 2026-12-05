"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  clearFailedLogins,
  createSession,
  destroySession,
  hashPassword,
  isLoginLocked,
  recordFailedLogin,
  verifyPassword,
} from "@/lib/auth";
import { fail, type ActionState } from "@/lib/action-state";
import { firstError, loginSchema, registerSchema, formToObject } from "@/lib/validation";
import { t } from "@/i18n";

export async function registerAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail(firstError(parsed.error));
  const { name, email, password, businessName, industry } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return fail(t.auth.emailTaken);

  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      business: { create: { name: businessName, industry, email } },
    },
  });
  await createSession(user.id);
  redirect("/dashboard");
}

export async function loginAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail(t.auth.invalidCredentials);
  const { email, password } = parsed.data;

  if (await isLoginLocked(email)) return fail(t.auth.locked);

  const user = await db.user.findUnique({ where: { email } });
  // Vedno izvedemo primerjavo gesla, da čas odziva ne razkrije, ali račun obstaja.
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!user || !valid) {
    await recordFailedLogin(email);
    return fail(t.auth.invalidCredentials);
  }
  await clearFailedLogins(email);
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}
