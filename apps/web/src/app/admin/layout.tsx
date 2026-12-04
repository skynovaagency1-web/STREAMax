export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="tv" className="min-h-dvh">
      <div className="tv-backdrop" aria-hidden />
      {children}
    </div>
  );
}
