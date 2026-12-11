import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import { formatDay, type PdiStatus } from "@/lib/pdi";
import { PdiStatusBadge } from "@/components/pdi-status";

type Row = {
  id: string;
  vin: string;
  model: string | null;
  inspection_date: string | null;
  status: PdiStatus;
  updated_at: string;
  dealer: { name: string } | null;
};

export default async function PdiPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const profile = await requireProfile();
  const isDealer = profile.role === "dealer";
  const q = ((await searchParams).q ?? "").replace(/[^\p{L}\p{N}\s\-]/gu, "").trim().slice(0, 40);

  const supabase = await createClient();
  let query = supabase
    .from("pdi_checklists")
    .select("id, vin, model, inspection_date, status, updated_at, dealer:dealers(name)")
    .order("updated_at", { ascending: false })
    .limit(300);
  if (q) query = query.or(`vin.ilike.%${q}%,model.ilike.%${q}%`);
  const { data, error } = await query;
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">PDI</h1>
          <p className="mt-1 text-sm text-gray-600">Fișa de verificare PDI, câte una pentru fiecare vehicul (VIN).</p>
        </div>
        {isDealer && (
          <Link href="/pdi/new" className="btn btn-primary ml-auto">
            + Fișă PDI nouă
          </Link>
        )}
      </div>

      <div className="card">
        <form className="flex gap-2 border-b border-line px-4 py-3" action="/pdi">
          <input name="q" defaultValue={q} placeholder="Caută VIN sau model" className="input w-64" />
          <button className="btn">Caută</button>
        </form>

        {error ? (
          <p className="p-6 text-sm text-danger">Eroare la încărcare: {error.message}</p>
        ) : rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-500">
            {q ? "Nicio fișă găsită." : isDealer ? "Nicio fișă PDI încă." : "Nicio fișă PDI finalizată încă."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-2 font-medium">VIN</th>
                  {!isDealer && <th className="px-4 py-2 font-medium">Dealer</th>}
                  <th className="px-4 py-2 font-medium">Model</th>
                  <th className="px-4 py-2 font-medium">Data inspecției</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Ultima modificare</th>
                  <th className="px-4 py-2 font-medium">
                    <span className="sr-only">PDF</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5">
                      <Link href={`/pdi/${r.id}`} className="link font-mono text-xs">
                        {r.vin}
                      </Link>
                    </td>
                    {!isDealer && <td className="px-4 py-2.5">{r.dealer?.name ?? "—"}</td>}
                    <td className="px-4 py-2.5">{r.model ?? "—"}</td>
                    <td className="whitespace-nowrap px-4 py-2.5">{formatDay(r.inspection_date) || "—"}</td>
                    <td className="px-4 py-2.5">
                      <PdiStatusBadge status={r.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-gray-600">{formatDateTime(r.updated_at)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <a href={`/pdi/${r.id}/pdf?download=1`} className="link whitespace-nowrap">
                        Descarcă PDF
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
