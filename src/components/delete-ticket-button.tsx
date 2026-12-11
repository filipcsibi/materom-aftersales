"use client";

import { useTransition } from "react";
import { deleteTicket } from "@/app/(app)/technical-support/actions";

export function DeleteTicketButton({ id, ticketNo }: { id: string; ticketNo: string | null }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="btn btn-danger"
      onClick={() => {
        const ok = window.confirm(
          `Ștergi definitiv tichetul ${ticketNo ?? ""}? Se șterg și fișierele atașate și mesajele. Acțiunea nu poate fi anulată.`,
        );
        if (ok) startTransition(() => deleteTicket(id));
      }}
    >
      {pending ? "Se șterge…" : "Șterge tichetul"}
    </button>
  );
}
