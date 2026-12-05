import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { INDUSTRIES } from "@/lib/validation";
import { t } from "@/i18n";
import { registerAction } from "../actions";

export const metadata = { title: `${t.auth.registerTitle} – ${t.app.name}` };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">{t.auth.registerTitle}</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">{t.auth.registerSubtitle}</p>
      <ActionForm action={registerAction} className="space-y-4">
        <Field label={t.auth.name} htmlFor="name">
          <input id="name" name="name" autoComplete="name" required className={inputClass} />
        </Field>
        <Field label={t.auth.email} htmlFor="email">
          <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
        </Field>
        <Field label={t.auth.password} htmlFor="password" hint={t.auth.passwordHint}>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
            className={inputClass}
          />
        </Field>
        <Field label={t.auth.businessName} htmlFor="businessName">
          <input id="businessName" name="businessName" required className={inputClass} />
        </Field>
        <Field label={t.auth.industry} htmlFor="industry">
          <select id="industry" name="industry" className={inputClass} defaultValue="car_service">
            {INDUSTRIES.map((key) => (
              <option key={key} value={key}>
                {t.industries[key]}
              </option>
            ))}
          </select>
        </Field>
        <label className="flex items-start gap-2 text-sm text-slate-600">
          <input type="checkbox" name="consent" required className="mt-1" />
          {t.auth.consent}
        </label>
        <SubmitButton className="w-full">{t.auth.register}</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-slate-500">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="font-semibold text-indigo-600 hover:underline">
          {t.auth.login}
        </Link>
      </p>
    </>
  );
}
