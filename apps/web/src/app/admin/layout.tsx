import { Suspense } from "react";
import type { Metadata } from "next";
import { PageBackdrop } from "@/components/PageBackdrop";
import { AdminNav } from "@/components/dash/AdminNav";

export const metadata: Metadata = { title: { absolute: "Davimaxx Admin", template: "%s · Davimaxx Admin" }, robots: { index: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="tv" className="min-h-dvh">
      <PageBackdrop product="tv" />
      <div className="relative mx-auto flex max-w-[1500px] flex-col gap-6 p-4 lg:flex-row">
        <Suspense>
          <AdminNav />
        </Suspense>
        <main className="min-w-0 flex-1 pb-24">{children}</main>
      </div>
    </div>
  );
}
