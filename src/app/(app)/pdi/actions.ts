"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/library";
import { parsePdi, pdiToRow, validatePdi, type PdiFieldName } from "@/lib/pdi";

export type PdiSaveResult =
  | { ok: true; id: string }
  | { ok: false; error: string; fieldErrors?: Partial<Record<PdiFieldName, string>> };

const dbError = (error: { code?: string; message: string }) =>
  error.code === "23505" ? "Există deja o fișă PDI pentru acest VIN." : error.message;

/** Creates the sheet (id null) or saves it; `submit` finalizes it and locks it for the dealer. */
export async function savePdi(id: string | null, input: unknown, submit: boolean): Promise<PdiSaveResult> {
  const profile = await requireProfile();
  if (profile.role !== "dealer") return { ok: false, error: "Doar dealerul poate completa fișa PDI." };
  if (id !== null && !isUuid(id)) return { ok: false, error: "Fișă invalidă." };

  const values = parsePdi(input);
  if (!values) return { ok: false, error: "Date invalide." };

  const supabase = await createClient();
  const vinErrors = validatePdi(values, false);
  const errors = validatePdi(values, submit);

  if (id === null) {
    if (vinErrors.vin) return { ok: false, error: vinErrors.vin, fieldErrors: vinErrors };
    // What was typed is kept as a draft even when it cannot be finalized yet.
    const complete = Object.keys(errors).length === 0;
    const { data, error } = await supabase
      .from("pdi_checklists")
      .insert({
        ...pdiToRow(values),
        dealer_id: profile.dealer_id,
        created_by: profile.id,
        status: submit && complete ? "submitted" : "draft",
      })
      .select("id")
      .single();
    if (error) return { ok: false, error: dbError(error), fieldErrors: error.code === "23505" ? { vin: dbError(error) } : undefined };
    revalidatePath("/pdi");
    if (!complete) redirect(`/pdi/${data.id}?incomplet=1`);
    return { ok: true, id: data.id };
  }

  const { data: current } = await supabase.from("pdi_checklists").select("status").eq("id", id).maybeSingle();
  if (!current) return { ok: false, error: "Fișă invalidă." };
  if (current.status === "submitted") {
    return { ok: false, error: "Fișa este finalizată și nu mai poate fi modificată." };
  }
  if (vinErrors.vin) return { ok: false, error: vinErrors.vin, fieldErrors: vinErrors };

  const complete = Object.keys(errors).length === 0;
  const { data, error } = await supabase
    .from("pdi_checklists")
    .update({ ...pdiToRow(values), status: submit && complete ? "submitted" : current.status })
    .eq("id", id)
    .in("status", ["draft", "reopened"])
    .select("id");
  if (error) return { ok: false, error: dbError(error), fieldErrors: error.code === "23505" ? { vin: dbError(error) } : undefined };
  if (!data || data.length === 0) return { ok: false, error: "Fișa nu mai poate fi modificată." };

  revalidatePath("/pdi");
  revalidatePath(`/pdi/${id}`);
  if (!complete) {
    return { ok: false, error: "Completează câmpurile marcate înainte de a finaliza. Restul a fost salvat.", fieldErrors: errors };
  }
  return { ok: true, id };
}

export async function deletePdiDraft(id: string) {
  const profile = await requireProfile();
  if (profile.role !== "dealer" || !isUuid(id)) redirect("/pdi");

  const supabase = await createClient();
  const { error } = await supabase.from("pdi_checklists").delete().eq("id", id).eq("status", "draft");
  if (error) throw new Error(error.message);

  revalidatePath("/pdi");
  redirect("/pdi");
}

/** Importer: sends a finalized sheet back to the dealer for changes. */
export async function reopenPdi(id: string) {
  const profile = await requireProfile();
  if (profile.role !== "importer" || !isUuid(id)) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("pdi_checklists")
    .update({ status: "reopened" })
    .eq("id", id)
    .eq("status", "submitted");
  if (error) throw new Error(error.message);

  revalidatePath("/pdi");
  revalidatePath(`/pdi/${id}`);
}
