"use client";

import { useActionState, useState } from "react";
import {
  addLink,
  createCategory,
  deleteCategory,
  deleteFile,
  renameCategory,
  updateFile,
  type ActionState,
} from "@/app/(app)/library/actions";
import type { LibrarySection } from "@/lib/library";

function Feedback({ state }: { state: ActionState }) {
  if (!state) return null;
  return (
    <p role="status" className={`text-sm ${state.ok ? "text-green-700" : "text-danger"}`}>
      {state.message}
    </p>
  );
}

export function CategoryCreateForm({ section }: { section: LibrarySection }) {
  const [state, action, pending] = useActionState(createCategory, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="section" value={section} />
      <div className="flex gap-2">
        <label htmlFor="category-name" className="sr-only">
          Nume subcategorie
        </label>
        <input
          id="category-name"
          name="name"
          required
          maxLength={120}
          placeholder="ex. Manuale reparație Lepas L8"
          className="input"
        />
        <button disabled={pending} className="btn btn-primary shrink-0">
          {pending ? "Se adaugă…" : "Adaugă"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

export function LinkForm({ categoryId }: { categoryId: string }) {
  const [state, action, pending] = useActionState(addLink, null);
  return (
    // Re-mount after a successful add so the fields clear.
    <form action={action} key={state?.ok ? state.message : "form"} className="space-y-3">
      <input type="hidden" name="category_id" value={categoryId} />
      <div>
        <label htmlFor="link-title" className="mb-1 block text-sm font-medium">
          Titlu
        </label>
        <input id="link-title" name="title" required maxLength={200} className="input" />
      </div>
      <div>
        <label htmlFor="link-url" className="mb-1 block text-sm font-medium">
          Link
        </label>
        <input
          id="link-url"
          name="external_url"
          type="url"
          required
          maxLength={2000}
          placeholder="https://drive.google.com/…"
          className="input"
        />
        <p className="mt-1 text-xs text-gray-500">
          Linkul trebuie să fie partajat astfel încât dealerii să îl poată deschide.
        </p>
      </div>
      <div>
        <label htmlFor="link-note" className="mb-1 block text-sm font-medium">
          Notă <span className="font-normal text-gray-400">(opțional)</span>
        </label>
        <textarea id="link-note" name="note" rows={2} maxLength={1000} className="input" />
      </div>
      <Feedback state={state} />
      <button disabled={pending} className="btn btn-primary">
        {pending ? "Se adaugă…" : "Adaugă link"}
      </button>
    </form>
  );
}

export function CategoryManage({ id, name, empty }: { id: string; name: string; empty: boolean }) {
  const [renameState, rename, renaming] = useActionState(renameCategory, null);
  const [deleteState, remove, removing] = useActionState(deleteCategory, null);
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="space-y-4">
      <form action={rename} className="space-y-3">
        <input type="hidden" name="id" value={id} />
        <div className="flex gap-2">
          <label htmlFor="category-rename" className="sr-only">
            Nume subcategorie
          </label>
          <input id="category-rename" name="name" required maxLength={120} defaultValue={name} className="input" />
          <button disabled={renaming} className="btn shrink-0">
            {renaming ? "Se salvează…" : "Redenumește"}
          </button>
        </div>
        <Feedback state={renameState} />
      </form>

      {empty ? (
        <form action={remove} className="flex flex-wrap items-center gap-3 text-sm">
          <input type="hidden" name="id" value={id} />
          {confirming ? (
            <>
              <span>Ștergi subcategoria?</span>
              <button disabled={removing} className="btn btn-danger">
                {removing ? "Se șterge…" : "Da, șterge"}
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="btn">
                Renunță
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="btn btn-danger -ml-4">
              Șterge subcategoria
            </button>
          )}
          <Feedback state={deleteState} />
        </form>
      ) : (
        <p className="text-xs text-gray-500">Subcategoria poate fi ștearsă doar după ce nu mai are fișiere.</p>
      )}
    </div>
  );
}

export function FileActions({ file }: { file: { id: string; title: string; note: string | null } }) {
  const [mode, setMode] = useState<"idle" | "edit" | "delete">("idle");
  const [editState, edit, saving] = useActionState(async (prev: ActionState, fd: FormData) => {
    const res = await updateFile(prev, fd);
    if (res?.ok) setMode("idle");
    return res;
  }, null);
  const [deleteState, remove, removing] = useActionState(deleteFile, null);

  if (mode === "edit") {
    return (
      <form action={edit} className="mt-3 max-w-xl space-y-2">
        <input type="hidden" name="id" value={file.id} />
        <div>
          <label htmlFor={`title-${file.id}`} className="mb-1 block text-xs font-medium">
            Titlu
          </label>
          <input
            id={`title-${file.id}`}
            name="title"
            required
            maxLength={200}
            defaultValue={file.title}
            className="input"
          />
        </div>
        <div>
          <label htmlFor={`note-${file.id}`} className="mb-1 block text-xs font-medium">
            Notă <span className="font-normal text-gray-400">(opțional: versiune, instrucțiuni)</span>
          </label>
          <textarea
            id={`note-${file.id}`}
            name="note"
            rows={2}
            maxLength={1000}
            defaultValue={file.note ?? ""}
            className="input"
          />
        </div>
        {editState && !editState.ok && <Feedback state={editState} />}
        <div className="flex gap-2">
          <button disabled={saving} className="btn btn-primary">
            {saving ? "Se salvează…" : "Salvează"}
          </button>
          <button type="button" onClick={() => setMode("idle")} className="btn">
            Renunță
          </button>
        </div>
      </form>
    );
  }

  return (
    <form action={remove} className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      <input type="hidden" name="id" value={file.id} />
      {mode === "delete" ? (
        <>
          <span>Ștergi fișierul?</span>
          <button disabled={removing} className="font-medium text-danger hover:underline">
            {removing ? "Se șterge…" : "Da, șterge"}
          </button>
          <button type="button" onClick={() => setMode("idle")} className="text-gray-600 hover:underline">
            Renunță
          </button>
        </>
      ) : (
        <>
          <button type="button" onClick={() => setMode("edit")} className="text-gray-600 hover:text-navy hover:underline">
            Editează
          </button>
          <button type="button" onClick={() => setMode("delete")} className="text-danger hover:underline">
            Șterge
          </button>
        </>
      )}
      {deleteState && !deleteState.ok && <Feedback state={deleteState} />}
    </form>
  );
}
