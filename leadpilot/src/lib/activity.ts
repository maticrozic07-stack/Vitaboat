import "server-only";
import { db } from "./db";

export type ActivityAction =
  | "created"
  | "analyzed"
  | "edited"
  | "approved"
  | "unapproved"
  | "archived"
  | "reopened";

export const activityLabels: Record<string, string> = {
  created: "Povpraševanje dodano",
  analyzed: "AI analiza in osnutek odgovora",
  edited: "Odgovor urejen",
  approved: "Odgovor potrjen",
  unapproved: "Potrditev preklicana (urejanje)",
  archived: "Arhivirano",
  reopened: "Ponovno odprto",
};

/** Zapis v dnevnik dejanj – sledljivost, kdo je kaj naredil (pomembno za človeško potrditev). */
export async function logActivity(params: {
  businessId: string;
  userId: string;
  inquiryId?: string;
  action: ActivityAction;
  details?: string;
}) {
  await db.activityLog.create({ data: { ...params, details: params.details ?? "" } });
}
