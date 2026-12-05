import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { NavLink } from "@/components/nav-link";
import { t } from "@/i18n";
import { logoutAction } from "../(auth)/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const nav = [
    { href: "/dashboard", label: t.nav.dashboard, icon: "▦" },
    { href: "/inquiries", label: t.nav.inquiries, icon: "✉" },
    { href: "/inquiries/new", label: t.nav.newInquiry, icon: "＋" },
    { href: "/services", label: t.nav.services, icon: "€" },
    { href: "/settings", label: t.nav.settings, icon: "⚙" },
  ];
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-slate-200 bg-white md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col md:border-b-0 md:border-r">
        <Link href="/dashboard" className="flex items-center gap-2 px-5 py-5 text-lg font-bold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-sm text-white">LP</span>
          {t.app.name}
        </Link>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible">
          {nav.map((item) => (
            <NavLink key={item.href} href={item.href}>
              <span aria-hidden className="w-4 text-center">
                {item.icon}
              </span>
              <span className="whitespace-nowrap">{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="hidden border-t border-slate-200 p-4 md:block">
          <p className="truncate text-sm font-semibold text-slate-900">{user.business.name}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
          <form action={logoutAction} className="mt-3">
            <button className="text-sm font-medium text-slate-600 hover:text-red-600">{t.nav.logout}</button>
          </form>
        </div>
      </aside>
      <main className="flex-1 px-4 py-6 md:ml-64 md:px-10 md:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
        <form action={logoutAction} className="mt-10 md:hidden">
          <button className="text-sm font-medium text-slate-600">{t.nav.logout}</button>
        </form>
      </main>
    </div>
  );
}
