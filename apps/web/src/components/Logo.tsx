/**
 * Davimaxx wordmark with a product mark: a music note for Davimaxx Music, a play mark for Davimaxx TV.
 * The mark uses the Davigoo signature gradient.
 */
export function LogoMark({ product = "tv", className = "h-8 w-8" }: { product?: "music" | "tv"; className?: string }) {
  const id = `dx-${product}`;
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3C2A21" />
          <stop offset="0.4" stopColor="#8E735B" />
          <stop offset="0.75" stopColor="#CDB69E" />
          <stop offset="1" stopColor="#F2E6D8" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="18" fill={`url(#${id})`} />
      {product === "music" ? (
        <path
          d="M23.5 11v11.2a3.9 3.9 0 1 1-2-3.4V13.9l-5 1.4v8.9a3.9 3.9 0 1 1-2-3.4v-7.3Z"
          transform="translate(1.5 -0.5)"
          fill="#15120F"
        />
      ) : (
        <path d="M16.5 13.2v13.6L27 20Z" fill="#15120F" />
      )}
    </svg>
  );
}

export function Logo({ product }: { product?: "Music" | "TV" | "Admin" }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark product={product === "Music" ? "music" : "tv"} />
      <span className="font-display text-2xl leading-none font-semibold tracking-tight">
        Davi<span className="text-brand">maxx</span>
        {product && <span className="label ml-2 align-middle text-[0.6rem]">{product}</span>}
      </span>
    </span>
  );
}
