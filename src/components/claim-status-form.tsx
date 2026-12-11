"use client";

import { useActionState, useState } from "react";
import { CLAIM_STATUS_LABEL, IMPORTER_STATUSES, type ClaimStatus } from "@/lib/claim-fields";
import { RejectedCountdown } from "./claim-deadline";
import { setClaimStatus } from "@/app/(app)/claims/actions";

/** Importer: status, note for the dealer and, when approving, the approved time units (UT). */
export function ClaimStatusForm({
  claimId,
  status: current,
  note,
  timeUnits,
  changedAt,
  rejectedAt,
}: {
  claimId: string;
  status: ClaimStatus;
  note: string | null;
  timeUnits: number | null;
  changedAt: string | null;
  /** Set while the claim is rejected: the dealer's 48 hours run from here. */
  rejectedAt: string | null;
}) {
  const [state, action, pending] = useActionState(setClaimStatus.bind(null, claimId), null);
  const [status, setStatus] = useState(current);
  const approving = status === "approved";

  return (
    <form action={action} className="card space-y-3 px-6 py-5">
      <h2 className="text-base font-semibold">Status cerere</h2>
      {rejectedAt && (
        <div className="text-sm">
          <RejectedCountdown rejectedAt={rejectedAt} />
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
        <div className="space-y-3">
          <div>
            <label htmlFor="claim-status" className="mb-1 block text-sm font-medium">
              Status
            </label>
            <select
              id="claim-status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ClaimStatus)}
              className="input"
            >
              {IMPORTER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {CLAIM_STATUS_LABEL[st]}
                </option>
              ))}
            </select>
          </div>
          {approving && (
            <div>
              <label htmlFor="claim-time-units" className="mb-1 block text-sm font-medium">
                <span className="mr-1 text-danger">*</span>Unități de timp aprobate (UT)
              </label>
              <input
                id="claim-time-units"
                name="approved_time_units"
                required
                inputMode="decimal"
                pattern="\d{1,6}([.,]\d{1,2})?"
                maxLength={9}
                defaultValue={timeUnits ?? ""}
                placeholder="ex. 12,5"
                className="input"
              />
              <p className="mt-1 text-xs text-gray-500">Suma unităților de timp, în UT. Obligatorie la aprobare.</p>
            </div>
          )}
        </div>
        <div>
          <label htmlFor="claim-note" className="mb-1 block text-sm font-medium">
            Notă pentru dealer <span className="font-normal text-gray-400">(opțional)</span>
          </label>
          <textarea
            id="claim-note"
            name="status_note"
            rows={2}
            maxLength={2000}
            defaultValue={note ?? ""}
            placeholder="De exemplu: ce trebuie corectat"
            className="input"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="btn btn-primary">
          {pending ? "Se salvează…" : "Salvează statusul"}
        </button>
        {state && (
          <p role="status" className={`text-sm ${state.ok ? "text-green-700" : "text-danger"}`}>
            {state.message}
          </p>
        )}
        <span className="text-xs text-gray-500">
          Dealerul poate modifica cererea cât timp nu este „Aprobat”.
          {changedAt && ` Ultima schimbare: ${changedAt}.`}
        </span>
      </div>
    </form>
  );
}
