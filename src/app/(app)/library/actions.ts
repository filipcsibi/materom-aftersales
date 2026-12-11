"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LIBRARY_BUCKET, SECTIONS } from "@/lib/library";

export type ActionState = { ok: boolean; message: string } | null;

const DENIED = { ok: false, message: "Doar importatorul poate modifica această secțiune." };

// RLS enforces this too; the check only gives a clear message.
async function isImporter() {
  return (await getProfile())?.role === "importer";
}

const name = z.string().trim().min(1, "Numele este obligatoriu.").max(120);

export async function createCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isImporter())) return DENIED;
  const parsed = z
    .object({ section: z.enum(["manuals", "software", "upgrades"]), name })
    .safeParse({ section: formData.get("section"), name: formData.get("name") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("library_categories").insert(parsed.data);
  if (error) {
    return { ok: false, message: error.code === "23505" ? "Există deja o subcategorie cu acest nume." : error.message };
  }
  revalidatePath(SECTIONS[parsed.data.section].path);
  return { ok: true, message: `Subcategoria „${parsed.data.name}” a fost adăugată.` };
}

export async function renameCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isImporter())) return DENIED;
  const parsed = z.object({ id: z.uuid(), name }).safeParse({ id: formData.get("id"), name: formData.get("name") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("library_categories")
    .update({ name: parsed.data.name })
    .eq("id", parsed.data.id);
  if (error) {
    return { ok: false, message: error.code === "23505" ? "Există deja o subcategorie cu acest nume." : error.message };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Salvat." };
}

/** Only empty subcategories can be deleted (the foreign key refuses otherwise). */
export async function deleteCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isImporter())) return DENIED;
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: "Subcategorie invalidă." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("library_categories")
    .delete()
    .eq("id", id.data)
    .select("section")
    .maybeSingle();
  if (error) {
    return {
      ok: false,
      message: error.code === "23503" ? "Șterge întâi fișierele din subcategorie." : error.message,
    };
  }
  if (!data) return { ok: false, message: "Subcategoria nu mai există." };
  const path = SECTIONS[data.section as keyof typeof SECTIONS].path;
  revalidatePath(path);
  redirect(path);
}

/** A file hosted elsewhere (shared drive): only the link is stored. */
export async function addLink(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isImporter())) return DENIED;
  const parsed = z
    .object({
      category_id: z.uuid(),
      title: z.string().trim().min(1, "Titlul este obligatoriu.").max(200),
      external_url: z
        .url("Linkul nu este valid.")
        .trim()
        .max(2000)
        .refine((u) => u.startsWith("https://"), "Linkul trebuie să înceapă cu https://"),
      note: z.string().trim().max(1000),
    })
    .safeParse({
      category_id: formData.get("category_id"),
      title: formData.get("title"),
      external_url: formData.get("external_url"),
      note: formData.get("note") ?? "",
    });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { note, ...row } = parsed.data;
  const { error } = await supabase.from("library_files").insert({ ...row, note: note || null });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/", "layout");
  return { ok: true, message: `Linkul „${row.title}” a fost adăugat.` };
}

export async function updateFile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isImporter())) return DENIED;
  const parsed = z
    .object({
      id: z.uuid(),
      title: z.string().trim().min(1, "Titlul este obligatoriu.").max(200),
      note: z.string().trim().max(1000),
    })
    .safeParse({ id: formData.get("id"), title: formData.get("title"), note: formData.get("note") ?? "" });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("library_files")
    .update({ title: parsed.data.title, note: parsed.data.note || null })
    .eq("id", parsed.data.id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/", "layout");
  return { ok: true, message: "Salvat." };
}

export async function deleteFile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!(await isImporter())) return DENIED;
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: "Fișier invalid." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("library_files")
    .delete()
    .eq("id", id.data)
    .select("storage_path")
    .maybeSingle();
  if (error) return { ok: false, message: error.message };
  if (data?.storage_path) await supabase.storage.from(LIBRARY_BUCKET).remove([data.storage_path]);
  revalidatePath("/", "layout");
  return { ok: true, message: "Fișierul a fost șters." };
}
