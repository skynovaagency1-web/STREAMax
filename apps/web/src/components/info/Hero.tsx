/** Opening block of an info page: small label, big serif title, intro line. */
export function InfoHero({ label, title, intro, children }: { label: string; title: string; intro?: string; children?: React.ReactNode }) {
  return (
    <section className="glass rounded-card p-7 sm:p-10">
      <p className="label">{label}</p>
      <h1 className="font-display mt-2 max-w-3xl text-4xl leading-tight font-semibold sm:text-6xl">{title}</h1>
      {intro && <p className="mt-4 max-w-2xl text-lg text-mist">{intro}</p>}
      {children}
    </section>
  );
}
