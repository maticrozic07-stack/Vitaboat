"use client";

import { useState } from "react";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { buttonClass } from "@/components/ui";
import { Field, inputClass } from "@/components/ui";
import type { ActionState } from "@/lib/action-state";
import { t } from "@/i18n";

type Props = {
  id: string;
  status: string;
  customerEmail: string;
  initial: { replySubject: string; replyBody: string; replyLanguage: string };
  approvedInfo: string | null;
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
};

export function ReplyEditor({ id, status, customerEmail, initial, approvedInfo, action }: Props) {
  const [subject, setSubject] = useState(initial.replySubject);
  const [body, setBody] = useState(initial.replyBody);
  const [language, setLanguage] = useState(initial.replyLanguage);
  const [copied, setCopied] = useState(false);
  const s = t.reply;

  const nl = (v: string) => v.replace(/\r\n?/g, "\n");
  const dirty =
    subject !== initial.replySubject || nl(body) !== nl(initial.replyBody) || language !== initial.replyLanguage;
  // Kopiranje in odpiranje v e-pošti sta mogoča SAMO za potrjen in nespremenjen odgovor.
  const approved = status === "APPROVED" && !dirty;
  const mailto = `mailto:${encodeURIComponent(customerEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <ActionForm action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-4 md:grid-cols-3">
        <Field label={s.subject} htmlFor="replySubject" className="md:col-span-2">
          <input
            id="replySubject"
            name="replySubject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label={t.inquiries.replyLanguage} htmlFor="replyLanguage">
          <select
            id="replyLanguage"
            name="replyLanguage"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className={inputClass}
          >
            {Object.entries(t.languages).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={s.body} htmlFor="replyBody">
        <textarea
          id="replyBody"
          name="replyBody"
          rows={14}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={s.emptyReply}
          className={`${inputClass} font-[inherit] leading-relaxed`}
        />
      </Field>

      {approved ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4" data-testid="approved-box">
          <p className="text-sm font-semibold text-emerald-800">✓ {s.approved}</p>
          {approvedInfo ? <p className="mt-1 text-xs text-emerald-700">{approvedInfo}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={buttonClass("secondary")}
              onClick={async () => {
                await navigator.clipboard.writeText(`${subject}\n\n${body}`);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? s.copied : s.copy}
            </button>
            {customerEmail ? (
              <a href={mailto} className={buttonClass("success")}>
                ✉ {s.openEmail}
              </a>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs text-amber-900">{s.noSendNotice}</p>
          <label className="flex items-start gap-2 text-sm font-medium text-slate-800">
            <input type="checkbox" name="reviewed" className="mt-0.5" /> {s.confirmCheckbox}
          </label>
          <div className="flex flex-wrap justify-end gap-2">
            <SubmitButton variant="secondary" name="intent" value="save">
              {s.save}
            </SubmitButton>
            <SubmitButton variant="success" name="intent" value="approve">
              ✓ {s.approve}
            </SubmitButton>
          </div>
        </div>
      )}
    </ActionForm>
  );
}
