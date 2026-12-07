import Image from "next/image";
import Link from "next/link";
import { MainNav } from "@/components/main-nav";
import { requireProfile } from "@/lib/auth";
import { signOut } from "../login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const isImporter = profile.role === "importer";

  return (
    <>
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-10 gap-y-2 px-4">
          <Link href="/technical-support" className="flex items-center gap-3 py-4" aria-label="LEPAS Aftersales">
            <Image src="/brand/lepas-alb.png" alt="LEPAS" width={720} height={128} priority className="h-5 w-auto" />
            <span className="border-l border-white/25 pl-3 text-xs font-light uppercase tracking-[0.2em] text-white/70">
              Aftersales
            </span>
          </Link>
          <MainNav isImporter={isImporter} />
          <div className="ml-auto flex items-center gap-4 py-3 text-sm">
            <Link href="/account" className="text-right leading-tight text-white/90 transition hover:text-white">
              <span className="block font-medium">{profile.full_name}</span>
              <span className="block text-xs font-light text-white/60">
                {isImporter ? "Importator" : (profile.dealer?.name ?? "Dealer")}
              </span>
            </Link>
            <form action={signOut}>
              <button className="btn border-white/25 bg-transparent text-white hover:border-white hover:text-white">
                Deconectare
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 text-xs font-light text-gray-500">
          <span>LEPAS România · Portal aftersales</span>
          <span className="tracking-wide">Drive Your Elegance</span>
        </div>
      </footer>
    </>
  );
}
