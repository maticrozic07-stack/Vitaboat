import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { t } from "@/i18n";

export default async function DashboardPage() {
  const user = await requireUser();
  return <PageHeader title={t.dashboard.title} subtitle={`${t.dashboard.hello}, ${user.name}!`} />;
}
