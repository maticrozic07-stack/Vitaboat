import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Card, PageHeader, buttonClass } from "@/components/ui";
import { daysAgo, formatDate, formatDuration, formatMoney } from "@/lib/format";
import { label, t } from "@/i18n";

export const metadata = { title: `${t.dashboard.title} – ${t.app.name}` };

function StatTile({ label, value, hint, href }: { label: string; value: string; hint?: string; href?: string }) {
  const inner = (
    <>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </>
  );
  const cls = "block rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  return href ? (
    <Link href={href} className={`${cls} transition hover:border-indigo-300 hover:shadow`} data-testid="stat">
      {inner}
    </Link>
  ) : (
    <div className={cls} data-testid="stat">
      {inner}
    </div>
  );
}

/** Vodoravni stolpci (ena barva = količina); vrednost je vedno izpisana kot besedilo. */
function Bars({ rows }: { rows: { label: string; value: number; href?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-slate-400">—</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${r.value}`}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-slate-700">{r.label}</span>
            <span className="font-semibold tabular-nums text-slate-900">{r.value}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full bg-indigo-500"
              style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value ? 8 : 0 }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function DashboardPage() {
  const user = await requireUser();
  const businessId = user.business.id;
  const since30 = daysAgo(30);
  const open = { businessId, status: { in: ["NEW", "DRAFT"] as ("NEW" | "DRAFT")[] } };

  const [total, byStatus, approved30, pipeline, recent, byUrgency, byCategory, serviceCount] = await Promise.all([
    db.inquiry.count({ where: { businessId } }),
    db.inquiry.groupBy({ by: ["status"], where: { businessId }, _count: true }),
    db.inquiry.findMany({
      where: { businessId, approvedAt: { gte: since30 } },
      select: { createdAt: true, approvedAt: true },
    }),
    db.inquiry.aggregate({ where: open, _sum: { estimatedValue: true } }),
    db.inquiry.findMany({ where: { businessId }, orderBy: { createdAt: "desc" }, take: 6 }),
    db.inquiry.groupBy({ by: ["urgency"], where: open, _count: true }),
    db.inquiry.groupBy({
      by: ["category"],
      where: { businessId, category: { not: null } },
      _count: true,
      orderBy: { _count: { category: "desc" } },
      take: 6,
    }),
    db.service.count({ where: { businessId } }),
  ]);

  const statusCount = (s: string) => byStatus.find((x) => x.status === s)?._count ?? 0;
  const avgMs = approved30.length
    ? approved30.reduce((sum, i) => sum + (i.approvedAt!.getTime() - i.createdAt.getTime()), 0) / approved30.length
    : null;
  const urgencyRows = (["high", "medium", "low"] as const).map((u) => ({
    label: t.urgency[u],
    value: byUrgency.find((x) => x.urgency === u)?._count ?? 0,
  }));
  const unanalyzed = byUrgency.find((x) => x.urgency === null)?._count ?? 0;
  const d = t.dashboard;
  const currency = user.business.currency;

  const setup = [
    { done: Boolean(user.business.description), label: d.setupBusiness, href: "/settings" },
    { done: serviceCount > 0, label: d.setupServices, href: "/services" },
    { done: total > 0, label: d.setupInquiry, href: "/inquiries/new" },
  ];

  return (
    <>
      <PageHeader
        title={d.title}
        subtitle={`${d.hello}, ${user.name}!`}
        actions={
          <Link href="/inquiries/new" className={buttonClass("primary")}>
            ＋ {t.inquiries.new}
          </Link>
        }
      />

      {setup.some((s) => !s.done) ? (
        <Card title={d.setupTitle} className="mb-6 border-indigo-200 bg-indigo-50/40">
          <ol className="grid gap-2 md:grid-cols-3">
            {setup.map((s, i) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className={`flex items-center gap-3 rounded-lg border bg-white px-4 py-3 text-sm font-medium ${
                    s.done ? "border-emerald-200 text-slate-400 line-through" : "border-slate-200 text-slate-800 hover:border-indigo-300"
                  }`}
                >
                  <span
                    className={`grid h-6 w-6 flex-none place-items-center rounded-full text-xs ${
                      s.done ? "bg-emerald-100 text-emerald-700" : "bg-indigo-600 text-white"
                    }`}
                  >
                    {s.done ? "✓" : i + 1}
                  </span>
                  {s.label}
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile label={d.total} value={String(total)} href="/inquiries" />
        <StatTile label={d.toProcess} value={String(statusCount("NEW"))} href="/inquiries?status=NEW" />
        <StatTile label={d.awaitingApproval} value={String(statusCount("DRAFT"))} href="/inquiries?status=DRAFT" />
        <StatTile label={d.approved30} value={String(approved30.length)} href="/inquiries?status=APPROVED" />
        <StatTile label={d.pipeline} value={formatMoney(pipeline._sum.estimatedValue?.toString() ?? 0, currency)} />
        <StatTile label={d.avgResponse} value={avgMs === null ? "—" : formatDuration(avgMs)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card
          title={d.recent}
          className="lg:col-span-2"
          action={
            <Link href="/inquiries" className="text-sm font-medium text-indigo-600 hover:underline">
              {d.viewAll} →
            </Link>
          }
        >
          {recent.length === 0 ? (
            <p className="text-sm text-slate-500">{d.empty}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.map((i) => (
                <li key={i.id}>
                  <Link
                    href={`/inquiries/${i.id}`}
                    className="flex items-center justify-between gap-4 py-3 hover:bg-slate-50"
                    data-testid="recent-row"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900">{i.customerName}</p>
                      <p className="truncate text-sm text-slate-500">{i.summary || i.subject || i.message}</p>
                    </div>
                    <div className="flex flex-none flex-col items-end gap-1">
                      <Badge tone={i.status}>{t.status[i.status]}</Badge>
                      <span className="text-xs text-slate-400">{formatDate(i.createdAt)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card title={d.byUrgency}>
            <Bars rows={urgencyRows} />
            {unanalyzed ? (
              <p className="mt-3 text-xs text-slate-500">
                + {unanalyzed} {label(t.status, "NEW").toLowerCase()} (brez analize)
              </p>
            ) : null}
          </Card>
          <Card title={d.byCategory}>
            <Bars rows={byCategory.map((c) => ({ label: c.category ?? "—", value: c._count }))} />
          </Card>
        </div>
      </div>
    </>
  );
}
