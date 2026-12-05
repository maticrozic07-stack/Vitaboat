import { requireUser } from "@/lib/auth";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Card, Field, PageHeader, inputClass } from "@/components/ui";
import { CHANNELS, LANGUAGES } from "@/lib/validation";
import { t } from "@/i18n";
import { createInquiryAction } from "../actions";

export const metadata = { title: `${t.inquiries.new} – ${t.app.name}` };

export default async function NewInquiryPage() {
  const user = await requireUser();
  const s = t.inquiries;
  return (
    <>
      <PageHeader title={s.new} subtitle={s.newSubtitle} />
      <Card>
        <ActionForm action={createInquiryAction} className="grid gap-4 md:grid-cols-2">
          <Field label={s.customerName} htmlFor="customerName">
            <input id="customerName" name="customerName" required className={inputClass} />
          </Field>
          <Field label={s.channel} htmlFor="channel">
            <select id="channel" name="channel" defaultValue="email" className={inputClass}>
              {CHANNELS.map((k) => (
                <option key={k} value={k}>
                  {t.channels[k]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={`${s.customerEmail} (${t.common.optional})`} htmlFor="customerEmail">
            <input id="customerEmail" name="customerEmail" type="email" className={inputClass} />
          </Field>
          <Field label={`${s.customerPhone} (${t.common.optional})`} htmlFor="customerPhone">
            <input id="customerPhone" name="customerPhone" className={inputClass} />
          </Field>
          <Field label={`${s.subject} (${t.common.optional})`} htmlFor="subject" className="md:col-span-2">
            <input id="subject" name="subject" className={inputClass} />
          </Field>
          <Field label={s.message} htmlFor="message" className="md:col-span-2">
            <textarea id="message" name="message" rows={8} required className={inputClass} />
          </Field>
          <Field label={s.replyLanguage} htmlFor="replyLanguage">
            <select id="replyLanguage" name="replyLanguage" defaultValue={user.business.language} className={inputClass}>
              {LANGUAGES.map((k) => (
                <option key={k} value={k}>
                  {t.languages[k]}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-wrap items-end justify-end gap-2">
            <SubmitButton variant="secondary" name="intent" value="save">
              {s.create}
            </SubmitButton>
            <SubmitButton name="intent" value="analyze">
              ✨ {s.createAndAnalyze}
            </SubmitButton>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}
