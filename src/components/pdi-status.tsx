import { PDI_STATUS_LABEL, type PdiStatus } from "@/lib/pdi";

const styles: Record<PdiStatus, string> = {
  draft: "bg-gray-100 text-gray-700",
  submitted: "bg-green/10 text-[#00684f]",
  reopened: "bg-orange/15 text-[#8a5300]",
};

export function PdiStatusBadge({ status }: { status: PdiStatus }) {
  return <span className={`badge ${styles[status]}`}>{PDI_STATUS_LABEL[status]}</span>;
}
