import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { deleteFeedback } from "./actions";
import { FeedbackForm } from "./feedback-form";

type Row = { id: string; message: string; created_on: string };

const formatDay = (day: string) => day.split("-").reverse().join(".");

export default async function Page() {
  const profile = await requireProfile();

  if (profile.role !== "importer") {
    return (
      <div className="max-w-2xl space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Feedback</h1>
          <p className="mt-1 text-sm text-gray-600">
            Spune-ne deschis ce părere ai despre colaborarea cu importatorul și despre această platformă.
          </p>
        </div>
        <div className="card">
          <div className="px-6 py-5">
            <FeedbackForm />
          </div>
        </div>
        <p className="text-xs text-gray-500">
          Feedbackul este anonim: salvăm doar textul și ziua în care a fost trimis, fără contul sau dealerul tău.
          Nu scrie în mesaj date după care ai putea fi recunoscut, dacă vrei să rămâi anonim. Mesajul nu mai
          poate fi văzut sau modificat după trimitere.
        </p>
      </div>
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("feedback")
    .select("id, message, created_on")
    .order("created_on", { ascending: false });
  const rows = (data ?? []) as Row[];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Feedback de la dealeri</h1>
        <p className="mt-1 text-sm text-gray-600">
          Mesaje anonime: nu se salvează cine le-a trimis, doar ziua.
        </p>
      </div>
      <div className="card">
        {error ? (
          <p className="p-6 text-sm text-danger">Eroare la încărcare: {error.message}</p>
        ) : rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-500">Niciun feedback încă.</p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((f) => (
              <li key={f.id} className="flex items-start gap-6 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-line break-words text-sm">{f.message}</p>
                  <p className="mt-1 text-xs text-gray-500">{formatDay(f.created_on)}</p>
                </div>
                <form action={deleteFeedback}>
                  <input type="hidden" name="id" value={f.id} />
                  <button className="btn shrink-0">Șterge</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
