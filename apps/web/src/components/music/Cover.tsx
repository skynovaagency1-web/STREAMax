import { img } from "@/lib/img";
/** Album/artist artwork: a real image when there is one, else a soft gradient. */
export function Cover({
  from,
  to,
  image,
  label,
  className = "",
}: {
  from: string;
  to: string;
  image?: string;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
    >
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img(image)} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      )}
      {label && (
        <>
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/55 to-transparent" />
          <span className="font-display absolute inset-x-3 bottom-3 text-lg leading-tight font-semibold text-[#f4ebe1] drop-shadow">{label}</span>
        </>
      )}
    </div>
  );
}
