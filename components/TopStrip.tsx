import { site } from "@/lib/site";

const lines = [
  "Architecture, construction and interior design under one roof",
  "Homes, malls, hotels, hospitals and schools",
  "Floor plans and 3D views before work begins",
  "One team from empty plot to finished room",
];

/** The thin running strip above the navigation. */
export function TopStrip() {
  const { phone } = site.contact;
  return (
    <div className="strip relative flex h-9 items-center border-b border-white/15 bg-navy text-[0.82rem] font-medium text-white">
      <div className="strip-window min-w-0 flex-1 overflow-hidden">
        <div className="slide flex w-max">
          {[0, 1].map((copy) => (
            <ul key={copy} className="flex shrink-0" aria-hidden={copy === 1}>
              {[...lines, ...lines].map((l, i) => (
                <li key={i} className="flex items-center whitespace-nowrap" aria-hidden={i >= lines.length || undefined}>
                  {l}
                  <span className="ticks mx-7 h-2.5 w-[19px] opacity-70" />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      {phone && (
        <a href={`tel:${phone.replace(/\s/g, "")}`} className="flex h-full items-center bg-white/10 px-5 font-semibold hover:underline">
          Call {phone}
        </a>
      )}
    </div>
  );
}
