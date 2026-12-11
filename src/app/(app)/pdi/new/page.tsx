import Link from "next/link";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { emptyPdi } from "@/lib/pdi";
import { PdiForm } from "@/components/pdi-form";

export default async function NewPdiPage() {
  const profile = await requireProfile();
  if (profile.role !== "dealer") redirect("/pdi");

  return (
    <div className="space-y-4">
      <div>
        <Link href="/pdi" className="text-sm text-gray-600 hover:text-navy">
          ← PDI
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Fișă PDI nouă</h1>
      </div>
      <PdiForm id={null} status="draft" dealerName={profile.dealer?.name ?? ""} initial={emptyPdi()} editable />
    </div>
  );
}
