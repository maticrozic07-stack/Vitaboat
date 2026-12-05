import Link from "next/link";
import { t } from "@/i18n";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-sky-50 px-4 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2 text-xl font-bold text-slate-900">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-600 text-white">LP</span>
        {t.app.name}
      </Link>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
        {children}
      </div>
    </div>
  );
}
