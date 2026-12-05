import { requireUser } from "@/lib/auth";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Card, Field, PageHeader, inputClass } from "@/components/ui";
import { CURRENCIES, INDUSTRIES, LANGUAGES } from "@/lib/validation";
import { t } from "@/i18n";
import { deleteAccountAction, updateBusinessAction } from "./actions";

export const metadata = { title: `${t.settings.title} – ${t.app.name}` };

export default async function SettingsPage() {
  const { business: b } = await requireUser();
  const s = t.settings;
  const text = (name: keyof typeof b, label: string, extra: Record<string, unknown> = {}) => (
    <Field label={label} htmlFor={name}>
      <input id={name} name={name} defaultValue={String(b[name] ?? "")} className={inputClass} {...extra} />
    </Field>
  );
  const area = (name: keyof typeof b, label: string, placeholder = "", rows = 3) => (
    <Field label={label} htmlFor={name} className="md:col-span-2">
      <textarea
        id={name}
        name={name}
        rows={rows}
        defaultValue={String(b[name] ?? "")}
        placeholder={placeholder}
        className={inputClass}
      />
    </Field>
  );

  return (
    <>
      <PageHeader title={s.title} subtitle={s.subtitle} />
      <Card>
        <ActionForm action={updateBusinessAction} className="grid gap-4 md:grid-cols-2">
          {text("name", s.name, { required: true })}
          <Field label={s.industry} htmlFor="industry">
            <select id="industry" name="industry" defaultValue={b.industry} className={inputClass}>
              {INDUSTRIES.map((k) => (
                <option key={k} value={k}>
                  {t.industries[k]}
                </option>
              ))}
            </select>
          </Field>
          {area("description", s.description, s.descriptionPlaceholder)}
          {text("email", s.email, { type: "email" })}
          {text("phone", s.phone)}
          {text("address", s.address)}
          {text("website", s.website)}
          {area("openingHours", s.openingHours, "pon–pet 8:00–16:00", 2)}
          {text("tone", s.tone)}
          <Field label={s.language} htmlFor="language">
            <select id="language" name="language" defaultValue={b.language} className={inputClass}>
              {LANGUAGES.map((k) => (
                <option key={k} value={k}>
                  {t.languages[k]}
                </option>
              ))}
            </select>
          </Field>
          {area("signature", s.signature, "Lep pozdrav,\nAna Novak\nAvtoservis Novak", 3)}
          {area("extraInfo", s.extraInfo, s.extraInfoPlaceholder, 4)}
          <Field label={s.currency} htmlFor="currency">
            <select id="currency" name="currency" defaultValue={b.currency} className={inputClass}>
              {CURRENCIES.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex items-end justify-end md:col-span-2">
            <SubmitButton>{s.save}</SubmitButton>
          </div>
        </ActionForm>
      </Card>

      <Card title={s.dangerTitle} className="mt-8 border-red-200">
        <p className="mb-4 text-sm text-slate-600">{s.dangerText}</p>
        <ActionForm action={deleteAccountAction} className="flex flex-wrap items-end gap-3">
          <Field label={s.dangerConfirmLabel} htmlFor="confirm">
            <input id="confirm" name="confirm" className={inputClass} autoComplete="off" />
          </Field>
          <SubmitButton variant="danger">{s.deleteAccount}</SubmitButton>
        </ActionForm>
      </Card>
    </>
  );
}
