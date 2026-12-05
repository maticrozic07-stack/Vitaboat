import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { analysisSchema } from "@/lib/ai";
import { activityLabels } from "@/lib/activity";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { ReplyEditor } from "@/components/reply-editor";
import { Badge, Card, Field, inputClass } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import { label, t } from "@/i18n";
import { analyzeInquiryAction, deleteInquiryAction, saveReplyAction, setArchivedAction } from "../actions";

// AI analiza lahko traja do ~1 minute.
export const maxDuration = 120;

function List({ items }: { items: string[] }) {
  if (!items.length) return <p className="text-sm text-slate-400">—</p>;
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  );
}

export default async function InquiryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { error } = await searchParams;
  const inquiry = await db.inquiry.findFirst({
    where: { id, businessId: user.business.id },
    include: { activities: { orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } } },
  });
  if (!inquiry) notFound();

  const parsed = inquiry.analysis ? analysisSchema.safeParse(inquiry.analysis) : null;
  const a = parsed?.success ? parsed.data : null;
  const currency = user.business.currency;
  const s = t.analysis;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/inquiries" className="text-sm text-slate-500 hover:text-slate-900">
            ← {t.common.back}
          </Link>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-bold text-slate-900">
            {inquiry.customerName}
            <Badge tone={inquiry.status}>{t.status[inquiry.status]}</Badge>
            {inquiry.urgency ? (
              <Badge tone={inquiry.urgency}>
                {t.inquiries.urgency}: {label(t.urgency, inquiry.urgency)}
              </Badge>
            ) : null}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t.inquiries.received} {formatDate(inquiry.createdAt)} · {label(t.channels, inquiry.channel)}
          </p>
        </div>
        <div className="flex gap-2">
          <ActionForm action={setArchivedAction}>
            <input type="hidden" name="id" value={inquiry.id} />
            <input type="hidden" name="archive" value={inquiry.status === "ARCHIVED" ? "0" : "1"} />
            <SubmitButton variant="secondary">
              {inquiry.status === "ARCHIVED" ? t.inquiries.reopen : t.inquiries.archive}
            </SubmitButton>
          </ActionForm>
          <ActionForm action={deleteInquiryAction} confirmMessage={t.inquiries.deleteConfirm}>
            <input type="hidden" name="id" value={inquiry.id} />
            <SubmitButton variant="secondary" className="text-red-600">
              {t.inquiries.delete}
            </SubmitButton>
          </ActionForm>
        </div>
      </div>

      {error ? (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error.slice(0, 200)}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card title={t.inquiries.message}>
            <dl className="mb-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-slate-500">{t.inquiries.customerEmail}</dt>
                <dd className="font-medium text-slate-900">{inquiry.customerEmail || "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">{t.inquiries.customerPhone}</dt>
                <dd className="font-medium text-slate-900">{inquiry.customerPhone || "—"}</dd>
              </div>
              {inquiry.subject ? (
                <div className="col-span-2">
                  <dt className="text-slate-500">{t.inquiries.subject}</dt>
                  <dd className="font-medium text-slate-900">{inquiry.subject}</dd>
                </div>
              ) : null}
            </dl>
            <p
              className="whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-sm leading-relaxed text-slate-800"
              data-testid="customer-message"
            >
              {inquiry.message}
            </p>
          </Card>

          <Card title={t.reply.title}>
            <ReplyEditor
              key={inquiry.analyzedAt?.toISOString() ?? "none"}
              id={inquiry.id}
              status={inquiry.status}
              customerEmail={inquiry.customerEmail}
              initial={{
                replySubject: inquiry.replySubject,
                replyBody: inquiry.replyBody,
                replyLanguage: inquiry.replyLanguage,
              }}
              approvedInfo={
                inquiry.approvedAt ? `${inquiry.approvedBy ?? ""} · ${formatDate(inquiry.approvedAt)}` : null
              }
              action={saveReplyAction}
            />
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card title={`✨ ${s.title}`}>
            {a ? (
              <div className="space-y-4" data-testid="analysis">
                {inquiry.aiModel === "demo" ? (
                  <p className="rounded-lg bg-sky-50 p-3 text-xs text-sky-800">{s.demoNotice}</p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Badge>{a.category}</Badge>
                  <Badge tone={a.urgency}>
                    {t.inquiries.urgency}: {label(t.urgency, a.urgency)}
                  </Badge>
                  <Badge tone={a.sentiment}>{label(t.sentiment, a.sentiment)}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">{s.leadScore}</p>
                    <p className="text-xl font-bold text-slate-900">{a.leadScore}/10</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">{s.estimatedValue}</p>
                    <p className="text-xl font-bold text-slate-900">
                      {a.estimatedValue > 0 ? formatMoney(a.estimatedValue, currency) : "—"}
                    </p>
                  </div>
                </div>
                <div>
                  <h3 className="mb-1 text-xs font-semibold uppercase text-slate-500">{s.summary}</h3>
                  <p className="text-sm text-slate-700">{a.summary}</p>
                </div>
                <div>
                  <h3 className="mb-1 text-xs font-semibold uppercase text-slate-500">{s.intent}</h3>
                  <p className="text-sm text-slate-700">{a.intent}</p>
                </div>
                <div>
                  <h3 className="mb-1 text-xs font-semibold uppercase text-slate-500">{s.matchedServices}</h3>
                  {a.matchedServices.length ? (
                    <ul className="space-y-2">
                      {a.matchedServices.map((m, i) => (
                        <li key={i} className="rounded-lg border border-slate-200 p-2 text-sm">
                          <p className="flex justify-between gap-2 font-medium text-slate-900">
                            <span>{m.serviceName}</span>
                            <span className="whitespace-nowrap text-slate-600">{m.priceInfo}</span>
                          </p>
                          <p className="text-xs text-slate-500">{m.reason}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-slate-400">—</p>
                  )}
                </div>
                <div>
                  <h3 className="mb-1 text-xs font-semibold uppercase text-slate-500">{s.missingInfo}</h3>
                  <List items={a.missingInfo} />
                </div>
                <div>
                  <h3 className="mb-1 text-xs font-semibold uppercase text-slate-500">{s.nextSteps}</h3>
                  <List items={a.nextSteps} />
                </div>
                <p className="text-xs text-slate-400">
                  {s.model}: {inquiry.aiModel} · {formatDate(inquiry.analyzedAt)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">{s.notYet}</p>
            )}

            <ActionForm action={analyzeInquiryAction} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
              <input type="hidden" name="id" value={inquiry.id} />
              {a ? (
                <Field label={s.instructions} htmlFor="instructions">
                  <textarea
                    id="instructions"
                    name="instructions"
                    rows={2}
                    maxLength={1000}
                    placeholder={s.instructionsPlaceholder}
                    className={inputClass}
                  />
                </Field>
              ) : null}
              <SubmitButton className="w-full">✨ {a ? s.rerun : s.run}</SubmitButton>
            </ActionForm>
          </Card>

          <Card title={t.inquiries.history}>
            <ol className="space-y-3 text-sm" data-testid="history">
              {inquiry.activities.map((act) => (
                <li key={act.id} className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 flex-none rounded-full bg-indigo-400" />
                  <div>
                    <p className="font-medium text-slate-800">{activityLabels[act.action] ?? act.action}</p>
                    <p className="text-xs text-slate-500">
                      {act.user?.name ?? "—"} · {formatDate(act.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
