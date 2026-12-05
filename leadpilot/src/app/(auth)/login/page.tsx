import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { t } from "@/i18n";
import { loginAction } from "../actions";

export const metadata = { title: `${t.auth.loginTitle} – ${t.app.name}` };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">{t.auth.loginTitle}</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">{t.auth.loginSubtitle}</p>
      <ActionForm action={loginAction} className="space-y-4">
        <Field label={t.auth.email} htmlFor="email">
          <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
        </Field>
        <Field label={t.auth.password} htmlFor="password">
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={inputClass}
          />
        </Field>
        <SubmitButton className="w-full">{t.auth.login}</SubmitButton>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-slate-500">
        {t.auth.noAccount}{" "}
        <Link href="/register" className="font-semibold text-indigo-600 hover:underline">
          {t.auth.register}
        </Link>
      </p>
    </>
  );
}
