"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { AiError, generateAnalysis } from "@/lib/ai";
import { fail, success, type ActionState } from "@/lib/action-state";
import { firstError, inquirySchema, replySchema, formToObject } from "@/lib/validation";
import { t } from "@/i18n";

/** Poišče povpraševanje IZKLJUČNO znotraj podjetja prijavljenega uporabnika. */
async function findOwnInquiry(user: CurrentUser, id: string) {
  return db.inquiry.findFirst({ where: { id, businessId: user.business.id } });
}

function revalidateInquiry(id: string) {
  revalidatePath(`/inquiries/${id}`);
  revalidatePath("/inquiries");
  revalidatePath("/dashboard");
}

export async function createInquiryAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = inquirySchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail(firstError(parsed.error));
  const inquiry = await db.inquiry.create({ data: { ...parsed.data, businessId: user.business.id } });
  await logActivity({ businessId: user.business.id, userId: user.id, inquiryId: inquiry.id, action: "created" });
  revalidatePath("/inquiries");
  revalidatePath("/dashboard");
  if (formData.get("intent") === "analyze") {
    const error = await runAnalysis(user, inquiry.id);
    if (error) redirect(`/inquiries/${inquiry.id}?error=${encodeURIComponent(error)}`);
  }
  redirect(`/inquiries/${inquiry.id}`);
}

/** Zažene AI analizo in shrani OSNUTEK odgovora. Vrne sporočilo o napaki ali null. */
async function runAnalysis(user: CurrentUser, inquiryId: string, instructions = ""): Promise<string | null> {
  const inquiry = await findOwnInquiry(user, inquiryId);
  if (!inquiry) return t.common.notFound;

  // Zaščita proračuna: največ AI_DAILY_LIMIT analiz na podjetje v 24 urah.
  const limit = Number(process.env.AI_DAILY_LIMIT || 200);
  const used = await db.activityLog.count({
    where: {
      businessId: user.business.id,
      action: "analyzed",
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    },
  });
  if (used >= limit) return `Dosežena dnevna omejitev AI analiz (${limit}). Poskusite znova jutri.`;

  const services = await db.service.findMany({
    where: { businessId: user.business.id, active: true },
    orderBy: { name: "asc" },
  });
  try {
    const { result, model } = await generateAnalysis({
      business: user.business,
      services: services.map((s) => ({ ...s, price: s.price?.toString() ?? null })),
      inquiry,
      replyLanguage: inquiry.replyLanguage,
      instructions,
    });
    await db.inquiry.update({
      where: { id: inquiry.id },
      data: {
        analysis: result,
        category: result.category,
        urgency: result.urgency,
        sentiment: result.sentiment,
        summary: result.summary,
        estimatedValue: result.estimatedValue > 0 ? result.estimatedValue.toFixed(2) : null,
        aiModel: model,
        analyzedAt: new Date(),
        replySubject: result.replySubject,
        replyBody: result.replyBody,
        status: inquiry.status === "ARCHIVED" ? "ARCHIVED" : "DRAFT",
        approvedAt: null,
        approvedBy: null,
      },
    });
    await logActivity({
      businessId: user.business.id,
      userId: user.id,
      inquiryId: inquiry.id,
      action: "analyzed",
      details: model,
    });
    return null;
  } catch (err) {
    console.error("AI analiza ni uspela:", err instanceof Error ? err.message : err);
    return err instanceof AiError ? err.message : t.analysis.failed;
  }
}

export async function analyzeInquiryAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const instructions = String(formData.get("instructions") ?? "").trim().slice(0, 1000);
  const error = await runAnalysis(user, id, instructions);
  revalidateInquiry(id);
  return error ? fail(error) : success("");
}

export async function setArchivedAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const inquiry = await findOwnInquiry(user, String(formData.get("id")));
  if (!inquiry) return fail(t.common.notFound);
  const archive = formData.get("archive") === "1";
  const status = archive ? "ARCHIVED" : inquiry.approvedAt ? "APPROVED" : inquiry.replyBody ? "DRAFT" : "NEW";
  await db.inquiry.update({ where: { id: inquiry.id }, data: { status } });
  await logActivity({
    businessId: user.business.id,
    userId: user.id,
    inquiryId: inquiry.id,
    action: archive ? "archived" : "reopened",
  });
  revalidateInquiry(inquiry.id);
  return success("");
}

export async function deleteInquiryAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  await db.inquiry.deleteMany({ where: { id: String(formData.get("id")), businessId: user.business.id } });
  revalidatePath("/inquiries");
  revalidatePath("/dashboard");
  redirect("/inquiries");
}

/** Shrani urejen odgovor. Če je bil odgovor že potrjen, se potrditev prekliče (ponovno mora potrditi človek). */
export async function saveReplyAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const inquiry = await findOwnInquiry(user, String(formData.get("id")));
  if (!inquiry) return fail(t.common.notFound);
  const parsed = replySchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail(firstError(parsed.error));
  const intent = formData.get("intent");

  if (intent === "approve") {
    if (!parsed.data.replyBody.trim()) return fail(t.reply.emptyReply);
    if (formData.get("reviewed") !== "on") return fail(t.reply.mustConfirm);
    await db.inquiry.update({
      where: { id: inquiry.id },
      data: { ...parsed.data, status: "APPROVED", approvedAt: new Date(), approvedBy: user.name },
    });
    await logActivity({ businessId: user.business.id, userId: user.id, inquiryId: inquiry.id, action: "approved" });
    revalidateInquiry(inquiry.id);
    return success("");
  }

  const changed =
    parsed.data.replyBody !== inquiry.replyBody ||
    parsed.data.replySubject !== inquiry.replySubject ||
    parsed.data.replyLanguage !== inquiry.replyLanguage;
  await db.inquiry.update({
    where: { id: inquiry.id },
    data: {
      ...parsed.data,
      status: inquiry.status === "ARCHIVED" ? "ARCHIVED" : parsed.data.replyBody ? "DRAFT" : inquiry.status,
      approvedAt: null,
      approvedBy: null,
    },
  });
  if (changed || inquiry.approvedAt) {
    await logActivity({
      businessId: user.business.id,
      userId: user.id,
      inquiryId: inquiry.id,
      action: inquiry.approvedAt ? "unapproved" : "edited",
    });
  }
  revalidateInquiry(inquiry.id);
  return success(t.reply.saved);
}
