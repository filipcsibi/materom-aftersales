import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/library";
import { PDI_COLUMNS, rowToPdi, type PdiRow } from "@/lib/pdi";
import { buildPdiPdf } from "@/lib/pdi-pdf";

// Both files are listed in `outputFileTracingIncludes` (next.config.ts) so they ship with the function.
const TEMPLATE = path.join(process.cwd(), "assets/pdi/PDI_Checklist_RO.pdf");
const FONT = path.join(process.cwd(), "src/app/fonts/LEPASSansRO-Regular.ttf");

/** The manufacturer's PDI sheet with this checklist's values filled in. `?download=1` saves it. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return new NextResponse("Not found", { status: 404 });

  // RLS decides who may read the sheet.
  const supabase = await createClient();
  const { data } = await supabase
    .from("pdi_checklists")
    .select(`${PDI_COLUMNS}, dealer:dealers(name)`)
    .eq("id", id)
    .maybeSingle();
  if (!data) return new NextResponse("Not found", { status: 404 });
  const row = data as unknown as PdiRow & { dealer: { name: string } | null };

  const [template, font] = await Promise.all([readFile(TEMPLATE), readFile(FONT)]);
  const pdf = await buildPdiPdf(template, font, { dealerName: row.dealer?.name ?? "", values: rowToPdi(row) });

  const disposition = request.nextUrl.searchParams.has("download") ? "attachment" : "inline";
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${disposition}; filename="PDI_${row.vin}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
