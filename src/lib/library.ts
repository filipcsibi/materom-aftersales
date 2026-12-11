/** Repair manuals, software updates and technical upgrades share one model: section → subcategory → files. */
export type LibrarySection = "manuals" | "software" | "upgrades";

export const LIBRARY_BUCKET = "library";
/** Per-file limit of the storage plan. Larger files are added as links instead. */
export const LIBRARY_MAX_BYTES = 50 * 1024 * 1024;

export const SECTIONS: Record<LibrarySection, { path: string; title: string; intro: string }> = {
  manuals: {
    path: "/manuals",
    title: "Manuale de reparație",
    intro: "Documentația tehnică de service, pe modele.",
  },
  software: {
    path: "/software-updates",
    title: "Update software",
    intro: "Fișierele pentru actualizările de software, pe modele.",
  },
  upgrades: {
    path: "/technical-upgrades",
    title: "Technical Upgrades",
    intro: "Documentația pentru upgrade-urile tehnice, pe modele.",
  },
};

export type LibraryCategory = { id: string; section: LibrarySection; name: string };

export type LibraryFile = {
  id: string;
  title: string;
  note: string | null;
  /** Null for a link to a file hosted elsewhere. */
  file_name: string | null;
  external_url: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
};

export const isUuid = (v: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
