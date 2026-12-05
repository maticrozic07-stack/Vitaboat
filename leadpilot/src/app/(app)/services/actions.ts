"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail, success, type ActionState } from "@/lib/action-state";
import { firstError, serviceSchema, formToObject } from "@/lib/validation";
import { t } from "@/i18n";

export async function createServiceAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = serviceSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail(firstError(parsed.error));
  await db.service.create({ data: { ...parsed.data, active: true, businessId: user.business.id } });
  revalidatePath("/services");
  return success(t.services.added);
}

export async function updateServiceAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const parsed = serviceSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail(firstError(parsed.error));
  // updateMany z businessId zagotavlja, da uporabnik lahko spremeni samo svoje storitve.
  const res = await db.service.updateMany({ where: { id, businessId: user.business.id }, data: parsed.data });
  if (res.count === 0) return fail(t.common.notFound);
  revalidatePath("/services");
  return success(t.services.updated);
}

export async function deleteServiceAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  await db.service.deleteMany({ where: { id, businessId: user.business.id } });
  revalidatePath("/services");
  return success("");
}
