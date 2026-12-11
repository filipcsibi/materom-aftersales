import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/library";
import { formatDateTime } from "@/lib/format";
import { PDI_COLUMNS, rowToPdi, type PdiRow, type PdiStatus } from "@/lib/pdi";
import { PdiForm } from "@/components/pdi-form";
import { PdiStatusBadge } from "@/components/pdi-status";
import { reopenPdi } from "../actions";

type Row = PdiRow & {
  id: string;
  status: PdiStatus;
  submitted_at: string | null;
  dealer: { name: string } | null;
};

const BANNER: Record<PdiStatus, string> = {
  draft: "Ciornă — fișa nu este încă vizibilă importatorului. Finalizeaz-o când ai terminat verificarea.",
  submitted: "Finalizată — fișa este vizibilă importatorului și nu mai poate fi modificată.",
  reopened: "Redeschisă de importator — fișa poate fi modificată și finalizată din nou.",
};

export default async function PdiDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ incomplet?: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const profile = await requireProfile();
  const supabase = await createClient();
  const { data } = await supabase
    .from("pdi_checklists")
    .select(`id, status, submitted_at, ${PDI_COLUMNS}, dealer:dealers(name)`)
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const row = data as unknown as Row;

  const isDealer = profile.role === "dealer";
  const editable = isDealer && row.status !== "submitted";
  const incomplete = editable && (await searchParams).incomplet === "1";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Link href="/pdi" className="text-sm text-gray-600 hover:text-navy">
            ← PDI
          </Link>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-bold tracking-tight">
            <span className="font-mono text-xl">{row.vin}</span>
            <PdiStatusBadge status={row.status} />
          </h1>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          {!isDealer && row.status === "submitted" && (
            <form action={reopenPdi.bind(null, row.id)}>
              <button className="btn">Redeschide pentru dealer</button>
            </form>
          )}
          <a href={`/pdi/${row.id}/pdf`} target="_blank" rel="noreferrer" className="btn">
            Vezi PDF
          </a>
          <a href={`/pdi/${row.id}/pdf?download=1`} className="btn btn-primary">
            Descarcă PDF
          </a>
        </div>
      </div>

      <p className="card px-5 py-3 text-sm text-gray-700">
        {BANNER[row.status]}
        {row.submitted_at && row.status === "submitted" ? ` Finalizată la ${formatDateTime(row.submitted_at)}.` : ""}
        {editable ? " PDF-ul conține ultima variantă salvată." : ""}
      </p>
      {incomplete && (
        <p role="status" className="card border-orange/40 bg-orange/10 px-5 py-3 text-sm">
          Fișa a fost salvată ca ciornă. Pentru a o finaliza, completează modelul, data inspecției și tipul inspecției.
        </p>
      )}

      <PdiForm
        id={row.id}
        status={row.status}
        dealerName={row.dealer?.name ?? ""}
        initial={rowToPdi(row)}
        editable={editable}
      />
    </div>
  );
}
