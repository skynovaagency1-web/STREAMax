import { PageBackdrop } from "@/components/PageBackdrop";
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="tv" className="min-h-dvh">
      <PageBackdrop product="tv" />
      {children}
    </div>
  );
}
