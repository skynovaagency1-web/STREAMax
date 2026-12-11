import { canAdmin, creatorsLive } from "@/lib/creators";
import { DemoBanner } from "./ui";

/** Blocks admin pages for non-admins when live; shows a demo note otherwise. */
export async function AdminGate({ children }: { children: React.ReactNode }) {
  if (!(await canAdmin())) {
    return <p className="glass mx-auto mt-24 max-w-xl rounded-card p-6 text-center text-mist">This area is for the Davimaxx team. Sign in with an admin account.</p>;
  }
  return (
    <div className="space-y-6">
      {!creatorsLive && (
        <DemoBanner>Demo data. Once Supabase is connected, only the accounts in MODERATOR_EMAILS can open the admin site, and decisions are saved.</DemoBanner>
      )}
      {children}
    </div>
  );
}
