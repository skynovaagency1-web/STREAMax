import type { Metadata } from "next";
import { AdminGate } from "@/components/dash/AdminGate";
import { Panel, Pill, StatTile, fmtDate } from "@/components/dash/ui";
import { listMessages } from "@/lib/messages";

export const metadata: Metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

const TOPIC = { viewer: "Viewer help", creator: "Creator", rights: "Rights / content", press: "Press", partners: "Partnerships", other: "Other" } as const;

/** Messages sent from the public contact page. Reply by email. */
export default async function MessagesPage() {
  const list = await listMessages();
  const open = list.filter((m) => !m.handled);
  return (
    <AdminGate>
      <div>
        <p className="label">Inbox</p>
        <h1 className="font-display mt-1 text-4xl font-semibold sm:text-5xl">Messages</h1>
        <p className="mt-2 max-w-2xl text-mist">Everything sent from the Contact page. Reply by email: the button opens your mail app with the answer ready to write.</p>
      </div>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile label="To answer" value={String(open.length)} accent />
        <StatTile label="From creators" value={String(list.filter((m) => m.topic === "creator").length)} />
        <StatTile label="In French" value={String(list.filter((m) => m.lang === "fr").length)} />
        <StatTile label="Total" value={String(list.length)} />
      </div>
      <Panel>
        {list.length === 0 ? <p className="text-mist">No messages yet.</p> : (
          <ul className="divide-y divide-white/10">
            {list.map((m) => (
              <li key={m.id} className="flex flex-wrap items-start gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{m.name}</p>
                    <Pill tone={m.topic === "rights" ? "warn" : "wait"}>{TOPIC[m.topic]}</Pill>
                    <span className="font-mono text-[10px] uppercase text-mist">{m.lang}</span>
                    {m.handled && <Pill tone="ok">Answered</Pill>}
                  </div>
                  <p className="mt-1 text-sm">{m.message}</p>
                  <p className="mt-1 font-mono text-[11px] text-mist">{m.email} · {fmtDate(m.createdAt)}</p>
                </div>
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(m.lang === "fr" ? "Votre message à Davimaxx" : "Your message to Davimaxx")}`}
                  className="btn shrink-0 rounded-full border border-white/20 px-4 py-2 text-sm hover:bg-white/5">Reply</a>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </AdminGate>
  );
}
