"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatBytes } from "@/lib/format";
import { LIBRARY_BUCKET, LIBRARY_MAX_BYTES, type LibrarySection } from "@/lib/library";

type Job = { key: string; name: string; size: number; progress: number; error?: string; done?: boolean };

function extension(name: string) {
  const m = /\.[A-Za-z0-9]{1,8}$/.exec(name);
  return m ? m[0].toLowerCase() : "";
}

const titleOf = (name: string) => name.replace(/\.[A-Za-z0-9]{1,8}$/, "").replace(/_+/g, " ").trim() || name;

/** Plain upload through XHR (instead of supabase-js) so large files show progress. */
function send(path: string, file: File, token: string, onProgress: (fraction: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/${LIBRARY_BUCKET}/${path}`);
    xhr.setRequestHeader("authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    xhr.setRequestHeader("content-type", file.type || "application/octet-stream");
    xhr.setRequestHeader("cache-control", "max-age=3600");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let message = `Eroare ${xhr.status}`;
      try {
        message = JSON.parse(xhr.responseText).message ?? message;
      } catch {}
      reject(
        new Error(
          xhr.status === 413 || /maximum allowed size/i.test(message)
            ? "Fișierul depășește limita de mărime a spațiului de stocare."
            : message,
        ),
      );
    };
    xhr.onerror = () => reject(new Error("Conexiunea s-a întrerupt. Încearcă din nou."));
    xhr.send(file);
  });
}

export function Uploader({ section, categoryId }: { section: LibrarySection; categoryId: string }) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [busy, setBusy] = useState(false);

  const patch = (key: string, change: Partial<Job>) =>
    setJobs((prev) => prev.map((j) => (j.key === key ? { ...j, ...change } : j)));

  async function upload(list: FileList | null) {
    if (!list || list.length === 0) return;
    const files = Array.from(list).map((file) => ({ file, key: crypto.randomUUID() }));
    setJobs(files.map(({ file, key }) => ({ key, name: file.name, size: file.size, progress: 0 })));
    setBusy(true);
    try {
      for (const { file, key } of files) {
        if (file.size > LIBRARY_MAX_BYTES) {
          patch(key, { error: `Depășește limita de ${formatBytes(LIBRARY_MAX_BYTES)}. Adaugă-l ca link.` });
          continue;
        }
        // Read the session per file: a long upload can outlive the previous token.
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token) {
          patch(key, { error: "Sesiunea a expirat. Reîncarcă pagina." });
          continue;
        }
        const path = `${section}/${categoryId}/${key}${extension(file.name)}`;
        try {
          await send(path, file, token, (progress) => patch(key, { progress }));
        } catch (e) {
          patch(key, { error: (e as Error).message });
          continue;
        }
        const { error } = await supabase.from("library_files").insert({
          category_id: categoryId,
          title: titleOf(file.name),
          storage_path: path,
          file_name: file.name,
          mime_type: file.type || null,
          size_bytes: file.size,
        });
        if (error) {
          await supabase.storage.from(LIBRARY_BUCKET).remove([path]);
          patch(key, { error: error.message });
          continue;
        }
        patch(key, { progress: 1, done: true });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn btn-primary">
          {busy ? "Se încarcă…" : "+ Alege fișiere"}
        </button>
        <p className="text-xs text-gray-500">
          Poți alege mai multe fișiere. Ține pagina deschisă până se termină încărcarea.
        </p>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {jobs.length > 0 && (
        <ul className="space-y-2 text-sm" aria-live="polite">
          {jobs.map((j) => (
            <li key={j.key}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate">{j.name}</span>
                <span className={`shrink-0 text-xs ${j.error ? "text-danger" : "text-gray-500"}`}>
                  {j.error ?? (j.done ? "Încărcat" : `${Math.round(j.progress * 100)}% din ${formatBytes(j.size)}`)}
                </span>
              </div>
              {!j.error && !j.done && (
                <div className="mt-1 h-1 overflow-hidden rounded bg-gray-100">
                  <div className="h-full bg-navy transition-[width]" style={{ width: `${j.progress * 100}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
