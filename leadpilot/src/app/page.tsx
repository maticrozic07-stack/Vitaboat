import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { buttonClass } from "@/components/action-form";
import { t } from "@/i18n";

export default async function Home() {
  if (await getCurrentUser()) redirect("/dashboard");
  const features = [
    ["Analiza povpraševanj", "AI prepozna namen, nujnost, razpoloženje stranke in ujemajoče storitve."],
    ["Odgovori v slovenščini", "Profesionalen osnutek odgovora po vašem ceniku in tonu – v nekaj sekundah."],
    ["Vi imate zadnjo besedo", "Nič ne gre stranki brez vaše potrditve. Vsak odgovor lahko uredite."],
  ];
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-sky-50">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="flex items-center gap-2 text-lg font-bold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-sm text-white">LP</span>
          {t.app.name}
        </span>
        <Link href="/login" className={buttonClass("secondary")}>
          {t.auth.login}
        </Link>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-20 pt-12 text-center">
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 md:text-5xl">
          Odgovorite vsaki stranki hitro in profesionalno.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          {t.app.tagline}: za avtoservise, čistilne servise, nepremičninske agencije in turistične nastanitve.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/register" className={`${buttonClass("primary")} px-6 py-3 text-base`}>
            Začni brezplačno
          </Link>
        </div>
        <div className="mt-16 grid gap-6 text-left md:grid-cols-3">
          {features.map(([title, text]) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-semibold text-slate-900">{title}</h2>
              <p className="mt-2 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
