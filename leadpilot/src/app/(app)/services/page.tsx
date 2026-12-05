import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Badge, Card, Field, PageHeader, inputClass } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import { t } from "@/i18n";
import { createServiceAction, deleteServiceAction, updateServiceAction } from "./actions";

export const metadata = { title: `${t.services.title} – ${t.app.name}` };

type ServiceValues = {
  id?: string;
  name?: string;
  description?: string;
  price?: string;
  priceUnit?: string;
  priceNote?: string;
  active?: boolean;
};

function ServiceFields({ v = {}, prefix }: { v?: ServiceValues; prefix: string }) {
  const s = t.services;
  return (
    <div className="grid gap-3 md:grid-cols-6">
      <Field label={s.name} htmlFor={`${prefix}-name`} className="md:col-span-3">
        <input id={`${prefix}-name`} name="name" defaultValue={v.name} required className={inputClass} />
      </Field>
      <Field label={s.price} htmlFor={`${prefix}-price`}>
        <input
          id={`${prefix}-price`}
          name="price"
          inputMode="decimal"
          placeholder="0,00"
          defaultValue={v.price}
          className={inputClass}
        />
      </Field>
      <Field label={s.priceUnit} htmlFor={`${prefix}-priceUnit`}>
        <input
          id={`${prefix}-priceUnit`}
          name="priceUnit"
          defaultValue={v.priceUnit ?? "kos"}
          className={inputClass}
        />
      </Field>
      <Field label={s.priceNote} htmlFor={`${prefix}-priceNote`}>
        <input
          id={`${prefix}-priceNote`}
          name="priceNote"
          placeholder={s.priceNotePlaceholder}
          defaultValue={v.priceNote}
          className={inputClass}
        />
      </Field>
      <Field label={s.description} htmlFor={`${prefix}-description`} className="md:col-span-6">
        <textarea
          id={`${prefix}-description`}
          name="description"
          rows={2}
          defaultValue={v.description}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export default async function ServicesPage() {
  const user = await requireUser();
  const services = await db.service.findMany({
    where: { businessId: user.business.id },
    orderBy: [{ active: "desc" }, { name: "asc" }],
  });
  const s = t.services;

  return (
    <>
      <PageHeader title={s.title} subtitle={s.subtitle} />
      <Card title={s.add}>
        <ActionForm action={createServiceAction} resetOnSuccess>
          <ServiceFields prefix="new" />
          <div className="mt-4 flex justify-end">
            <SubmitButton>{s.add}</SubmitButton>
          </div>
        </ActionForm>
      </Card>

      <div className="mt-6 space-y-3">
        {services.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-500">{s.empty}</p>
          </Card>
        ) : null}
        {services.map((svc) => (
          <details
            key={svc.id}
            data-testid="service-row"
            className="group rounded-xl border border-slate-200 bg-white shadow-sm"
          >
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  {svc.name} {svc.active ? null : <Badge>{s.inactive}</Badge>}
                </p>
                {svc.description ? (
                  <p className="truncate text-sm text-slate-500">{svc.description}</p>
                ) : null}
              </div>
              <div className="flex items-center gap-4">
                <span className="font-semibold text-slate-900">
                  {svc.priceNote ? `${svc.priceNote} ` : ""}
                  {svc.price !== null ? formatMoney(svc.price.toString(), user.business.currency) : "—"}
                  <span className="text-sm font-normal text-slate-500"> / {svc.priceUnit}</span>
                </span>
                <span className="text-sm font-medium text-indigo-600 group-open:hidden">{s.edit}</span>
              </div>
            </summary>
            <div className="border-t border-slate-100 px-5 py-4">
              <ActionForm action={updateServiceAction}>
                <input type="hidden" name="id" value={svc.id} />
                <ServiceFields
                  prefix={svc.id}
                  v={{ ...svc, price: svc.price?.toString().replace(".", ",") ?? "" }}
                />
                <div className="mt-4 flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" name="active" defaultChecked={svc.active} /> {s.active}
                  </label>
                  <SubmitButton>{s.save}</SubmitButton>
                </div>
              </ActionForm>
              <ActionForm action={deleteServiceAction} confirmMessage={s.deleteConfirm} className="mt-2">
                <input type="hidden" name="id" value={svc.id} />
                <SubmitButton variant="secondary" className="text-red-600">
                  {s.delete}
                </SubmitButton>
              </ActionForm>
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
