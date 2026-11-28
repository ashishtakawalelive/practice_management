import Link from "next/link";
import { LogOut } from "lucide-react";
import { requirePortalUser } from "@/lib/portal";
import { LogoMark } from "@/components/logo";
import { portalLogout } from "../actions";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const cu = await requirePortalUser();
  return (
    <div className="app-canvas min-h-screen">
      <header className="no-print sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 md:px-8">
          <Link href="/portal" className="flex items-center gap-2.5">
            <LogoMark size={30} />
            <span className="leading-tight">
              <span className="block text-[15px] font-extrabold">{cu.org.name}</span>
              <span className="block text-[12px] font-semibold text-muted">Client portal · {cu.client.name}</span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-sm font-semibold text-muted sm:inline">{cu.name}</span>
            <form action={portalLogout}>
              <button title="Sign out" className="squash rounded-full p-2 text-[var(--n-700)] hover:bg-[var(--n-100)]">
                <LogOut className="h-[18px] w-[18px]" />
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="page-enter mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  );
}
