import type { Metadata } from "next";
import { AdminGate } from "@/components/dash/AdminGate";
import { PayoutCalculator, type CalcCreator } from "@/components/dash/PayoutCalculator";
import { listApplications } from "@/lib/creators";

export const metadata: Metadata = { title: "Payout calculator" };
export const dynamic = "force-dynamic";

/** Admin tool: work out what a filmmaker or artist is paid for a month, step by step. */
export default async function PayoutsPage() {
  const apps = await listApplications();
  const creators: CalcCreator[] = apps
    .filter((a) => a.status === "verified" || a.stats.plays30d > 0)
    .map((a) => ({ id: a.id, name: a.name, kind: a.kind, usage: a.stats.plays30d, country: a.country }));

  return (
    <AdminGate>
      <div>
        <p className="label">Money</p>
        <h1 className="font-display mt-1 text-4xl font-semibold sm:text-5xl">Payout calculator</h1>
        <p className="mt-2 max-w-2xl text-mist">
          See what a filmmaker or music artist gets paid for a month. Change any number and the result updates. Creators keep 70% of what
          their work earns after VAT and card fees, Davimaxx keeps 30%.
        </p>
      </div>
      <PayoutCalculator creators={creators} />
    </AdminGate>
  );
}
