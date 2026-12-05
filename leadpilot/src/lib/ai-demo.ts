import type { AnalysisInput, AnalysisResult } from "./ai";

/**
 * DEMO AI – deluje brez API ključa in brez stroškov.
 * Uporablja preprosta pravila (ključne besede), zato je kakovost omejena.
 * Namenjen je preizkusu aplikacije; za prave stranke nastavite ANTHROPIC_API_KEY.
 */

const URGENT = ["nujno", "takoj", "danes", "jutri", "čim prej", "cim prej", "urgent", "asap", "pokvar", "ne vžge", "ne vzge"];
const NEGATIVE = ["nezadovolj", "pritožb", "slabo", "razočar", "jezen", "problem", "reklamacij", "complaint"];
const POSITIVE = ["hvala", "pohval", "zadovolj", "odlično", "super", "priporoč"];

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

// Splošne besede, ki same po sebi ne pomenijo ujemanja storitve.
const GENERIC = new Set(["menjava", "zamenjava", "storitev", "servis", "vozila", "vozilo", "paket", "cena", "osnovni"]);

const STOP = new Set(["za", "in", "na", "v", "z", "s", "ali", "od", "do", "po", "kos", "the", "and"]);

function words(s: string) {
  return norm(s)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

const GREETINGS: Record<string, (name: string) => string> = {
  sl: (n) => `Spoštovani ${n},`,
  en: (n) => `Dear ${n},`,
  de: (n) => `Sehr geehrte/r ${n},`,
  hr: (n) => `Poštovani ${n},`,
  it: (n) => `Gentile ${n},`,
};

export function demoAnalysis(input: AnalysisInput): AnalysisResult {
  const { business, services, inquiry, replyLanguage } = input;
  const text = norm(`${inquiry.subject} ${inquiry.message}`);
  const textWords = new Set(words(text));

  const urgency = URGENT.some((k) => text.includes(norm(k))) ? "high" : text.length > 300 ? "medium" : "low";
  const sentiment = NEGATIVE.some((k) => text.includes(norm(k)))
    ? "negative"
    : POSITIVE.some((k) => text.includes(norm(k)))
      ? "positive"
      : "neutral";

  // Storitev se "ujema", če se v sporočilu pojavi vsaj ena značilna beseda iz naziva
  // (primerjamo prvih 5 črk, da ujamemo sklone: "zavorne" ~ "zavornih").
  const matched = services.filter((s) => {
    const all = words(s.name);
    const specific = all.filter((w) => !GENERIC.has(w));
    return (specific.length ? specific : all).some((w) =>
      [...textWords].some((tw) => tw.startsWith(w.slice(0, 5))),
    );
  });
  const estimatedValue = matched.reduce((sum, s) => sum + (s.price ? Number(s.price) : 0), 0);
  const priceInfo = (s: AnalysisInput["services"][number]) =>
    s.price !== null ? `${s.priceNote ? `${s.priceNote} ` : ""}${s.price} ${business.currency} / ${s.priceUnit}` : "po dogovoru";

  const isSl = replyLanguage === "sl";
  const greeting = (GREETINGS[replyLanguage] ?? GREETINGS.sl)(inquiry.customerName);
  const lines: string[] = [greeting, ""];
  if (isSl) {
    lines.push(`hvala za vaše sporočilo in zanimanje za ${business.name}.`);
    if (matched.length) {
      lines.push("", "Glede na vaše povpraševanje vam lahko ponudimo:");
      matched.forEach((s) => lines.push(`- ${s.name}: ${priceInfo(s)}`));
    } else {
      lines.push("", "Vaše povpraševanje smo prejeli in vam bomo v kratkem pripravili natančno ponudbo.");
    }
    if (sentiment === "negative")
      lines.push("", "Opravičujemo se za nevšečnosti. Vaše sporočilo jemljemo resno in bomo zadevo čim prej uredili.");
    lines.push("", "Za natančnejšo ponudbo nam prosim sporočite še morebitne dodatne podrobnosti.");
    if (business.openingHours) lines.push(`Dosegljivi smo: ${business.openingHours}.`);
  } else {
    lines.push(`thank you for your message and your interest in ${business.name}.`);
    if (matched.length) {
      lines.push("", "Based on your inquiry, we can offer:");
      matched.forEach((s) => lines.push(`- ${s.name}: ${priceInfo(s)}`));
    }
    lines.push("", "Please send us any additional details so we can prepare an exact offer.");
  }
  lines.push("", business.signature || (isSl ? `Lep pozdrav,\n${business.name}` : `Kind regards,\n${business.name}`));

  return {
    category: matched[0]?.name ?? "Splošno povpraševanje",
    intent: matched.length ? `Stranka se zanima za: ${matched.map((m) => m.name).join(", ")}.` : "Splošno vprašanje stranke.",
    urgency,
    sentiment,
    summary: inquiry.message.slice(0, 180) + (inquiry.message.length > 180 ? "…" : ""),
    customerNeeds: matched.map((m) => m.name),
    matchedServices: matched.map((s) => ({ serviceName: s.name, reason: "Ključne besede v sporočilu.", priceInfo: priceInfo(s) })),
    estimatedValue,
    missingInfo: ["Natančne podrobnosti in želen termin (demo ocena)."],
    nextSteps: ["Preverite osnutek odgovora", "Potrdite in pošljite stranki"],
    leadScore: Math.min(10, 4 + matched.length * 2 + (urgency === "high" ? 2 : 0)),
    replySubject: isSl
      ? `Re: ${inquiry.subject || `Vaše povpraševanje – ${business.name}`}`
      : `Re: ${inquiry.subject || `Your inquiry – ${business.name}`}`,
    replyBody: lines.join("\n"),
  };
}
