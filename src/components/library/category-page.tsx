import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatBytes, formatDateTime } from "@/lib/format";
import { SECTIONS, isUuid, type LibraryFile, type LibrarySection } from "@/lib/library";
import { CategoryManage, FileActions, LinkForm } from "./admin";
import { Uploader } from "./uploader";

export async function LibraryCategoryPage({
  section,
  categoryId,
}: {
  section: LibrarySection;
  categoryId: string;
}) {
  const profile = await requireProfile();
  const isImporter = profile.role === "importer";
  if (!isUuid(categoryId)) notFound();
  const { path, title } = SECTIONS[section];

  const supabase = await createClient();
  const [{ data: category }, { data, error }] = await Promise.all([
    supabase
      .from("library_categories")
      .select("id, name")
      .eq("id", categoryId)
      .eq("section", section)
      .maybeSingle(),
    supabase
      .from("library_files")
      .select("id, title, note, file_name, external_url, mime_type, size_bytes, created_at")
      .eq("category_id", categoryId)
      .order("title"),
  ]);
  if (!category) notFound();
  const files = (data ?? []) as LibraryFile[];

  return (
    <div className="space-y-4">
      <div>
        <Link href={path} className="text-sm text-gray-600 hover:text-navy">
          ← {title}
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{category.name}</h1>
      </div>

      <div className="card">
        {error ? (
          <p className="p-6 text-sm text-danger">Eroare la încărcare: {error.message}</p>
        ) : files.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-500">Niciun fișier încă.</p>
        ) : (
          <ul className="divide-y divide-line">
            {files.map((f) => (
              <li key={f.id} className="flex flex-wrap items-start gap-x-6 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1 basis-72">
                  <a href={`/library/file/${f.id}`} target="_blank" rel="noreferrer" className="link">
                    {f.title}
                  </a>
                  {f.note && <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{f.note}</p>}
                  <p className="mt-1 break-all text-xs text-gray-500">
                    {f.external_url ? "Link extern" : f.file_name}
                    {f.size_bytes ? ` · ${formatBytes(f.size_bytes)}` : ""} · adăugat {formatDateTime(f.created_at)}
                  </p>
                  {isImporter && <FileActions file={{ id: f.id, title: f.title, note: f.note }} />}
                </div>
                {f.external_url ? (
                  <a href={`/library/file/${f.id}`} target="_blank" rel="noreferrer" className="btn shrink-0">
                    Deschide
                  </a>
                ) : (
                  <a href={`/library/file/${f.id}?download=1`} className="btn shrink-0">
                    Descarcă
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {isImporter && (
        <>
          <div className="card">
            <h2 className="card-title">Încarcă fișiere</h2>
            <div className="px-6 py-4">
              <Uploader section={section} categoryId={category.id} />
              <p className="mt-3 text-xs text-gray-500">
                Limita este de 50 MB pe fișier. Pentru fișiere mai mari, urcă-le pe un drive și adaugă linkul mai jos.
              </p>
            </div>
          </div>
          <div className="card max-w-xl">
            <h2 className="card-title">Adaugă link către un fișier</h2>
            <div className="px-6 py-4">
              <LinkForm categoryId={category.id} />
            </div>
          </div>
          <div className="card max-w-xl">
            <h2 className="card-title">Subcategorie</h2>
            <div className="px-6 py-4">
              <CategoryManage id={category.id} name={category.name} empty={files.length === 0} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
