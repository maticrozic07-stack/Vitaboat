import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { buttonClass } from "@/components/ui";
import { Badge, PageHeader, inputClass } from "@/components/ui";
import { formatDate, formatMoney } from "@/lib/format";
import { label, t } from "@/i18n";

export const metadata = { title: `${t.inquiries.title} – ${t.app.name}` };

const FILTERS = ["ALL", "NEW", "DRAFT", "APPROVED", "ARCHIVED"] as const;

export default async function InquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const status = FILTERS.find((f) => f === sp.status) ?? "ALL";
  const q = (sp.q ?? "").trim().slice(0, 100);
  const s = t.inquiries;

  const where: Prisma.InquiryWhereInput = { businessId: user.business.id };
  if (status !== "ALL") where.status = status;
  if (q) {
    where.OR = ["customerName", "customerEmail", "subject", "message"].map((f) => ({
      [f]: { contains: q, mode: "insensitive" },
    }));
  }

  const [inquiries, counts] = await Promise.all([
    db.inquiry.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 }),
    db.inquiry.groupBy({ by: ["status"], where: { businessId: user.business.id }, _count: true }),
  ]);
  const countFor = (f: string) =>
    f === "ALL" ? counts.reduce((a, c) => a + c._count, 0) : (counts.find((c) => c.status === f)?._count ?? 0);

  return (
    <>
      <PageHeader
        title={s.title}
        actions={
          <Link href="/inquiries/new" className={buttonClass("primary")}>
            ＋ {s.new}
          </Link>
        }
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
          {FILTERS.map((f) => (
            <Link
              key={f}
              href={{ pathname: "/inquiries", query: { ...(f !== "ALL" && { status: f }), ...(q && { q }) } }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                status === f ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {f === "ALL" ? s.all : t.status[f]} <span className="text-slate-400">{countFor(f)}</span>
            </Link>
          ))}
        </div>
        <form className="w-full sm:w-80">
          {status !== "ALL" ? <input type="hidden" name="status" value={status} /> : null}
          <input name="q" defaultValue={q} placeholder={s.search} className={inputClass} aria-label={s.search} />
        </form>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {inquiries.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">{s.empty}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">{s.customer}</th>
                  <th className="px-4 py-3">{t.analysis.summary}</th>
                  <th className="px-4 py-3">{s.urgency}</th>
                  <th className="px-4 py-3">{s.value}</th>
                  <th className="px-4 py-3">{s.status}</th>
                  <th className="px-4 py-3">{s.received}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inquiries.map((i) => (
                  <tr key={i.id} className="hover:bg-slate-50" data-testid="inquiry-row">
                    <td className="px-4 py-3">
                      <Link href={`/inquiries/${i.id}`} className="font-semibold text-slate-900 hover:text-indigo-600">
                        {i.customerName}
                      </Link>
                      <p className="text-xs text-slate-500">{label(t.channels, i.channel)}</p>
                    </td>
                    <td className="max-w-md px-4 py-3 text-slate-600">
                      <p className="line-clamp-2">{i.summary || i.subject || i.message}</p>
                    </td>
                    <td className="px-4 py-3">
                      {i.urgency ? <Badge tone={i.urgency}>{label(t.urgency, i.urgency)}</Badge> : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                      {i.estimatedValue ? formatMoney(i.estimatedValue.toString(), user.business.currency) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={i.status}>{t.status[i.status]}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{formatDate(i.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
