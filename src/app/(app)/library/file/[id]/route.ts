import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { LIBRARY_BUCKET, isUuid } from "@/lib/library";

/**
 * Stable link to a library file: checks the session (RLS), then redirects to a
 * short-lived signed URL. `?download=1` forces a download with the original name.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return new NextResponse("Not found", { status: 404 });

  const supabase = await createClient();
  const { data: file } = await supabase
    .from("library_files")
    .select("storage_path, external_url, file_name")
    .eq("id", id)
    .maybeSingle();
  if (!file) return new NextResponse("Not found", { status: 404 });

  if (file.external_url) return NextResponse.redirect(file.external_url);
  if (!file.storage_path) return new NextResponse("Not found", { status: 404 });

  const download = request.nextUrl.searchParams.has("download");
  const { data, error } = await supabase.storage
    .from(LIBRARY_BUCKET)
    .createSignedUrl(file.storage_path, 300, download ? { download: file.file_name ?? true } : undefined);
  if (error || !data) return new NextResponse("Fișierul nu este disponibil.", { status: 404 });

  return NextResponse.redirect(data.signedUrl);
}
