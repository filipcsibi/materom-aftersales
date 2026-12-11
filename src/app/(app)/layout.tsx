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
        <div className="mx-auto flex max-w-[96rem] flex-wrap items-center gap-x-8 px-4">
          <Link href="/technical-support" className="flex shrink-0 items-center py-4" aria-label="LEPAS">
            <Image src="/brand/lepas-alb.png" alt="LEPAS" width={720} height={128} priority className="h-5 w-auto" />
          </Link>
          <MainNav isImporter={isImporter} />
          <div className="ml-auto flex items-center gap-4 py-3 text-sm">
            <Link href="/account" className="text-right leading-tight text-white/90 transition hover:text-white">
              <span className="block max-w-40 truncate font-medium">{profile.full_name}</span>
              <span className="block max-w-40 truncate text-xs font-light text-white/60">
                {isImporter ? "Importator" : (profile.dealer?.name ?? "Dealer")}
              </span>
            </Link>
            <form action={signOut}>
              <button className="btn whitespace-nowrap border-white/25 bg-transparent text-white hover:border-white hover:text-white">
                Deconectare
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 text-xs font-light text-gray-500">
          <span>LEPAS România</span>
          <span className="tracking-wide">Drive Your Elegance</span>
        </div>
      </footer>
    </>
  );
}
