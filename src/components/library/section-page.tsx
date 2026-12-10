import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SECTIONS, type LibrarySection } from "@/lib/library";
import { CategoryCreateForm } from "./admin";

type Row = { id: string; name: string; library_files: { count: number }[] };

export async function LibrarySectionPage({ section }: { section: LibrarySection }) {
  const profile = await requireProfile();
  const isImporter = profile.role === "importer";
  const { path, title, intro } = SECTIONS[section];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("library_categories")
    .select("id, name, library_files(count)")
    .eq("section", section)
    .order("name");
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-gray-600">{intro}</p>
      </div>

      {error ? (
        <p className="card p-6 text-sm text-danger">Eroare la încărcare: {error.message}</p>
      ) : rows.length === 0 ? (
        <p className="card p-10 text-center text-sm text-gray-500">
          {isImporter ? "Nicio subcategorie încă. Adaugă prima mai jos." : "Niciun document disponibil încă."}
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((c) => {
            const n = c.library_files[0]?.count ?? 0;
            return (
              <li key={c.id}>
                <Link
                  href={`${path}/${c.id}`}
                  className="card group flex h-full items-center justify-between gap-4 px-5 py-4 transition hover:border-navy"
                >
                  <span>
                    <span className="block font-bold tracking-tight">{c.name}</span>
                    <span className="mt-0.5 block text-sm text-gray-500">
                      {n === 0 ? "Niciun fișier" : n === 1 ? "1 fișier" : `${n} fișiere`}
                    </span>
                  </span>
                  <span aria-hidden className="text-gray-400 transition group-hover:text-orange">
                    →
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {isImporter && (
        <div className="card max-w-xl">
          <h2 className="card-title">Subcategorie nouă</h2>
          <div className="px-6 py-4">
            <CategoryCreateForm section={section} />
          </div>
        </div>
      )}
    </div>
  );
}
