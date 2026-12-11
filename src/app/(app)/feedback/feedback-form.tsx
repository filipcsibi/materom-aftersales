"use client";

import { useActionState } from "react";
import { sendFeedback } from "./actions";

export function FeedbackForm() {
  const [state, action, pending] = useActionState(sendFeedback, null);
  return (
    // Re-mount after a successful send so the field clears.
    <form action={action} key={state?.ok ? "sent" : "form"} className="space-y-3">
      <label htmlFor="feedback-message" className="block text-sm font-medium">
        Mesajul tău
      </label>
      <textarea
        id="feedback-message"
        name="message"
        required
        rows={7}
        maxLength={4000}
        placeholder="Ce merge bine, ce te încurcă, ce ai schimba…"
        className="input"
      />
      {state && (
        <p role="status" className={`text-sm ${state.ok ? "text-green-700" : "text-danger"}`}>
          {state.message}
        </p>
      )}
      <button disabled={pending} className="btn btn-primary">
        {pending ? "Se trimite…" : "Trimite anonim"}
      </button>
    </form>
  );
}
