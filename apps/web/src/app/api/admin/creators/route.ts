import { NextResponse, type NextRequest } from "next/server";
import { applyAction, isAdminAction, isCheckId } from "@davimax/core/creators";
import { canAdmin, creatorsLive, getApplication } from "@/lib/creators";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

/**
 * Admin decisions on a creator: tick/untick a check, add a note, or change the status
 * (verify, request changes, reject, suspend...). In demo mode nothing is saved.
 */
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const back = (q: string) => NextResponse.redirect(new URL(`/admin/creators/${encodeURIComponent(id)}?${q}`, request.nextUrl.origin), 303);
  if (!creatorsLive) return back("demo=1");
  if (!(await canAdmin())) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const app = await getApplication(id);
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const db = createSupabaseAdmin();
  const who = (await getViewer())?.email ?? "Davimaxx team";

  const check = form.get("check");
  if (check !== null) {
    if (!isCheckId(check, app.kind)) return back("error=check");
    const checks = { ...app.checks, [check]: form.get("done") === "true" };
    await db.from("creator_applications").update({ checks }).eq("id", id);
    return back("saved=check");
  }

  const note = String(form.get("note") ?? "").trim();
  const action = form.get("action");
  if (action !== null) {
    if (!isAdminAction(action)) return back("error=action");
    const r = applyAction(app, action);
    if (!r.ok) return back(`error=${encodeURIComponent(r.error)}`);
    await db.from("creator_applications").update({ status: r.status, reviewed_by: who, reviewed_at: new Date().toISOString() }).eq("id", id);
    await db.from("creator_notes").insert({ application_id: id, author: who, text: `Status → ${r.status}${note ? `: ${note}` : ""}` });
    return back("saved=status");
  }
  if (note) {
    await db.from("creator_notes").insert({ application_id: id, author: who, text: note.slice(0, 2000) });
    return back("saved=note");
  }
  return back("error=empty");
}
