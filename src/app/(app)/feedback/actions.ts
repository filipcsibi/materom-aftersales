"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { ok: boolean; message: string } | null;

/** Stores the text only: the row has no column for who sent it. */
export async function sendFeedback(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if ((await getProfile())?.role !== "dealer") {
    return { ok: false, message: "Doar dealerii pot trimite feedback." };
  }
  const message = z
    .string()
    .trim()
    .min(1, "Scrie un mesaj înainte de a trimite.")
    .max(4000, "Mesajul poate avea cel mult 4000 de caractere.")
    .safeParse(formData.get("message"));
  if (!message.success) return { ok: false, message: message.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("feedback").insert({ message: message.data });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/feedback");
  return { ok: true, message: "Mulțumim! Feedbackul a fost trimis anonim." };
}

export async function deleteFeedback(formData: FormData) {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  // RLS lets only the importer delete.
  const supabase = await createClient();
  await supabase.from("feedback").delete().eq("id", id.data);
  revalidatePath("/feedback");
}
