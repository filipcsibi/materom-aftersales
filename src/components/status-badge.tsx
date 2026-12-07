import { STATUS_LABEL } from "@/lib/ticket-fields";
import type { TicketStatus } from "@/lib/types";

const styles: Record<TicketStatus, string> = {
  draft: "bg-gray-100 text-gray-700",
  open: "bg-orange/15 text-[#8a5300]",
  closed: "bg-green/10 text-[#00684f]",
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <span className={`badge ${styles[status]}`}>{STATUS_LABEL[status]}</span>;
}
