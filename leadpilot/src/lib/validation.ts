import { z } from "zod";

// Vse vnosne sheme na enem mestu. Omejene dolžine preprečujejo zlorabe in prevelike vnose.
const str = (max: number) => z.string().trim().max(max);
const optionalEmail = z
  .string()
  .trim()
  .max(200)
  .refine((v) => v === "" || z.email().safeParse(v).success, "Neveljaven e-naslov.");

export const INDUSTRIES = ["car_service", "cleaning", "real_estate", "accommodation", "other"] as const;
export const CHANNELS = ["email", "phone", "web_form", "social", "other"] as const;
export const LANGUAGES = ["sl", "en", "de", "hr", "it"] as const;
export const CURRENCIES = ["EUR", "USD", "GBP", "CHF"] as const;

export const registerSchema = z.object({
  name: str(100).min(2, "Vpišite ime."),
  email: z.email("Neveljaven e-naslov.").trim().toLowerCase().max(200),
  password: z.string().min(10, "Geslo mora imeti vsaj 10 znakov.").max(200),
  businessName: str(150).min(2, "Vpišite ime podjetja."),
  industry: z.enum(INDUSTRIES),
  consent: z.literal("on", { error: "Za uporabo se morate strinjati z obdelavo podatkov." }),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(200),
  password: z.string().max(200),
});

export const businessSchema = z.object({
  name: str(150).min(2, "Vpišite ime podjetja."),
  industry: z.enum(INDUSTRIES),
  description: str(3000),
  email: optionalEmail,
  phone: str(50),
  address: str(300),
  website: str(300),
  openingHours: str(500),
  tone: str(200),
  signature: str(500),
  extraInfo: str(3000),
  language: z.enum(LANGUAGES),
  currency: z.enum(CURRENCIES),
});

const priceField = z
  .string()
  .trim()
  .max(20)
  .transform((v) => v.replace(",", "."))
  .refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) < 10_000_000), "Neveljavna cena.")
  .transform((v) => (v === "" ? null : v));

export const serviceSchema = z.object({
  name: str(150).min(2, "Vpišite naziv storitve."),
  description: str(1000),
  price: priceField,
  priceUnit: str(30),
  priceNote: str(100),
  active: z.string().optional().transform((v) => v === "on"),
});

export const inquirySchema = z.object({
  customerName: str(150).min(1, "Vpišite ime stranke."),
  customerEmail: optionalEmail,
  customerPhone: str(50),
  channel: z.enum(CHANNELS),
  subject: str(300),
  message: str(10000).min(5, "Sporočilo je prekratko."),
  replyLanguage: z.enum(LANGUAGES),
});

export const replySchema = z.object({
  replySubject: str(300),
  replyBody: str(10000),
  replyLanguage: z.enum(LANGUAGES),
});

export const firstError = (error: z.ZodError) => error.issues[0]?.message ?? "Preverite vnesene podatke.";

/** Pretvori FormData v objekt in poenoti prelome vrstic (brskalniki pošljejo \r\n). */
export function formToObject(formData: FormData) {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") out[key] = value.replace(/\r\n?/g, "\n");
  }
  return out;
}
