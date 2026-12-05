"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { destroySession, requireUser } from "@/lib/auth";
import { fail, success, type ActionState } from "@/lib/action-state";
import { businessSchema, firstError, formToObject } from "@/lib/validation";
import { t } from "@/i18n";

export async function updateBusinessAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = businessSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail(firstError(parsed.error));
  // Posodobimo IZKLJUČNO podjetje prijavljenega uporabnika.
  await db.business.update({ where: { id: user.business.id }, data: parsed.data });
  revalidatePath("/", "layout");
  return success(t.settings.saved);
}

export async function deleteAccountAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  if (formData.get("confirm") !== "IZBRIŠI") return fail(t.settings.dangerConfirmLabel);
  await destroySession();
  // Kaskadno brisanje: podjetje, cenik, povpraševanja, dnevnik, seje.
  await db.user.delete({ where: { id: user.id } });
  redirect("/");
}
