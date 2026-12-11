"use client";

import { useSyncExternalStore } from "react";

/** A rejected claim should be corrected by the dealer within this long. */
const REJECTED_WINDOW_MS = 48 * 60 * 60 * 1000;

const subscribe = (tick: () => void) => {
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
};
const now = () => Math.floor(Date.now() / 1000);
// The server does not know the reader's clock: the time appears once the page is live.
const noClock = () => null;

const two = (n: number) => String(n).padStart(2, "0");

/**
 * Countdown from the moment the claim was rejected. `compact` is the one-line form for tables.
 */
export function RejectedCountdown({ rejectedAt, compact }: { rejectedAt: string | null; compact?: boolean }) {
  const seconds = useSyncExternalStore(subscribe, now, noClock);
  if (!rejectedAt || seconds === null) return null;

  const left = Math.floor((new Date(rejectedAt).getTime() + REJECTED_WINDOW_MS) / 1000) - seconds;
  if (left <= 0) {
    return compact ? (
      <span className="block text-xs font-medium text-danger">Termen depășit</span>
    ) : (
      <p className="mt-1.5 font-medium text-danger">Termenul de 48 de ore pentru modificare a expirat.</p>
    );
  }

  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;
  if (compact) {
    return (
      <span className="block text-xs tabular-nums text-gray-600">
        rămas {h}h {two(m)}m
      </span>
    );
  }
  return (
    <p className="mt-1.5">
      <span className="text-gray-600">Timp rămas pentru modificare (48 de ore de la respingere): </span>
      <b className="tabular-nums">
        {h}h {two(m)}m {two(s)}s
      </b>
    </p>
  );
}
