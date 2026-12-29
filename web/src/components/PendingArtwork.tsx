import type { Category } from "../data/products.ts";

interface PendingArtworkProps {
  id: string;
  label: string;
  category?: Category;
  className?: string;
}

const PALETTES: Record<
  Category,
  { top: string; left: string; right: string; accent: string; dark: string }
> = {
  everyday: {
    top: "#f6fbff",
    left: "#c8e3f5",
    right: "#9ecae8",
    accent: "#4b9cd3",
    dark: "#2d5f82",
  },
  luxury: {
    top: "#fbf8ff",
    left: "#dccdf9",
    right: "#beaaec",
    accent: "#8c5ad6",
    dark: "#4c2c7e",
  },
  "real-estate": {
    top: "#fff9f6",
    left: "#f8cfc2",
    right: "#eab19e",
    accent: "#e37256",
    dark: "#7c3726",
  },
  businesses: {
    top: "#fffdf5",
    left: "#fae4a8",
    right: "#edd07d",
    accent: "#de9f22",
    dark: "#76510b",
  },
  infrastructure: {
    top: "#f6fdf9",
    left: "#c2ebd7",
    right: "#98d8b9",
    accent: "#36ad77",
    dark: "#1c5e40",
  },
};

type SilhouetteKind =
  | "device"
  | "vehicle"
  | "aviation"
  | "marine"
  | "jewel"
  | "home"
  | "tower"
  | "factory"
  | "transit"
  | "civic"
  | "island";

function pickSilhouette(id: string, category?: Category): SilhouetteKind {
  if (/(phone|tv|macbook|fridge|refrigerator|data-centre|software)/.test(id))
    return "device";
  if (/(jet|helicopter|airport)/.test(id)) return "aviation";
  if (/(yacht|speedboat)/.test(id)) return "marine";
  if (/(island|park)/.test(id)) return "island";
  if (/(watch|handbag|necklace)/.test(id)) return "jewel";
  if (/(bus|metro|highway|harley|scooter|car|mercedes|porsche|lamborghini|rolls|motorhome)/.test(id))
    return "vehicle";
  if (/(studio|3bhk|villa|apartment|penthouse|farmhouse|mansion|hotel)/.test(id))
    return "home";
  if (/(office|mall|township|hospital|library|school|healthcare)/.test(id))
    return "tower";
  if (/(factory|plant|petrol|coffee|restaurant|supermarket|cinema)/.test(id))
    return "factory";
  if (category === "infrastructure") return "civic";
  if (category === "businesses") return "factory";
  if (category === "real-estate") return "home";
  if (category === "luxury") return "vehicle";
  return "device";
}

/**
 * Temporary isometric matte-clay SVG vignette rendered ONLY for products
 * whose final WebP clay illustration is not yet generated. Preserves the exact
 * 4:3 frame, optical scale (~76% span), upper-left lighting, and lower-right
 * contact shadow, and always carries a subtle "Art pending" label so temporary
 * artwork is never presented as completed artwork.
 */
export function PendingArtwork({
  id,
  label,
  category = "everyday",
  className,
}: PendingArtworkProps) {
  const p = PALETTES[category];
  const kind = pickSilhouette(id, category);

  return (
    <div
      className={className ? `art-pending ${className}` : "art-pending"}
      data-placeholder="true"
    >
      <svg
        viewBox="0 0 400 300"
        className="art-pending-svg"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id={`sh-${id}`} cx="54%" cy="54%" r="50%">
            <stop offset="0%" stopColor="#1e1914" stopOpacity="0.16" />
            <stop offset="70%" stopColor="#1e1914" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#1e1914" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft lower-right translucent contact shadow */}
        <ellipse cx="212" cy="212" rx="112" ry="38" fill={`url(#sh-${id})`} />

        {kind === "device" && (
          <g>
            {/* Isometric clay plinth / body */}
            <polygon points="200,82 302,134 200,186 98,134" fill={p.top} />
            <polygon points="98,134 200,186 200,214 98,162" fill={p.left} />
            <polygon points="302,134 200,186 200,214 302,162" fill={p.right} />
            {/* Screen / face accent */}
            <polygon points="200,98 278,137 200,176 122,137" fill={p.accent} opacity="0.88" />
            <circle cx="164" cy="148" r="10" fill={p.top} opacity="0.92" />
            <circle cx="192" cy="162" r="7" fill={p.top} opacity="0.7" />
          </g>
        )}

        {kind === "vehicle" && (
          <g>
            {/* Rounded isometric clay car / vehicle silhouette */}
            <polygon points="108,164 214,114 294,148 188,198" fill={p.accent} />
            <polygon points="108,164 188,198 188,220 108,186" fill={p.left} />
            <polygon points="294,148 188,198 188,220 294,170" fill={p.right} />
            {/* Cabin */}
            <polygon points="146,138 214,106 262,126 194,158" fill={p.top} />
            <polygon points="146,138 194,158 194,176 146,156" fill={p.dark} opacity="0.72" />
            <polygon points="262,126 194,158 194,176 262,144" fill={p.dark} opacity="0.52" />
            {/* Wheels */}
            <ellipse cx="144" cy="204" rx="14" ry="18" fill={p.dark} />
            <ellipse cx="256" cy="186" rx="14" ry="18" fill={p.dark} />
            <ellipse cx="144" cy="204" rx="6" ry="8" fill={p.top} />
            <ellipse cx="256" cy="186" rx="6" ry="8" fill={p.top} />
          </g>
        )}

        {kind === "aviation" && (
          <g>
            {/* Swept wings */}
            <polygon points="116,138 290,170 264,186 102,154" fill={p.left} />
            <polygon points="172,118 286,130 264,146 152,134" fill={p.right} />
            {/* Fuselage */}
            <polygon points="112,174 260,116 284,126 136,188" fill={p.top} />
            <polygon points="112,174 136,188 284,142 284,126" fill={p.accent} />
            {/* Tail fin */}
            <polygon points="256,118 278,86 292,92 276,128" fill={p.accent} />
            <circle cx="152" cy="166" r="6" fill={p.dark} />
          </g>
        )}

        {kind === "marine" && (
          <g>
            {/* Hull */}
            <polygon points="94,162 240,108 306,138 176,196" fill={p.top} />
            <polygon points="94,162 176,196 184,218 112,186" fill={p.accent} />
            <polygon points="306,138 176,196 184,218 296,162" fill={p.right} />
            {/* Upper deck */}
            <polygon points="148,142 232,110 272,128 190,160" fill={p.left} />
            <polygon points="168,128 228,104 252,116 192,140" fill={p.top} />
            <polygon points="176,158 214,142 226,148 188,164" fill={p.dark} opacity="0.55" />
          </g>
        )}

        {kind === "jewel" && (
          <g>
            {/* Cushion pedestal & sculpted clay object */}
            <polygon points="200,96 278,136 200,176 122,136" fill={p.top} />
            <polygon points="122,136 200,176 200,206 122,166" fill={p.left} />
            <polygon points="278,136 200,176 200,206 278,166" fill={p.right} />
            <circle cx="200" cy="134" r="34" fill={p.accent} />
            <circle cx="200" cy="134" r="22" fill={p.top} />
            <circle cx="200" cy="134" r="10" fill={p.dark} opacity="0.7" />
          </g>
        )}

        {kind === "home" && (
          <g>
            {/* Courtyard / base */}
            <polygon points="200,104 300,152 200,200 100,152" fill={p.left} />
            {/* House walls */}
            <polygon points="134,142 200,174 200,214 134,182" fill={p.top} />
            <polygon points="266,142 200,174 200,214 266,182" fill={p.right} />
            {/* Pitched roof */}
            <polygon points="200,80 274,136 200,172 126,136" fill={p.accent} />
            {/* Door & windows */}
            <polygon points="164,174 182,183 182,205 164,196" fill={p.dark} opacity="0.7" />
            <polygon points="220,172 242,161 242,181 220,192" fill={p.top} opacity="0.9" />
          </g>
        )}

        {kind === "tower" && (
          <g>
            {/* Tall clay building */}
            <polygon points="200,56 268,90 200,124 132,90" fill={p.top} />
            <polygon points="132,90 200,124 200,218 132,184" fill={p.left} />
            <polygon points="268,90 200,124 200,218 268,184" fill={p.right} />
            {/* Accent podium */}
            <polygon points="114,162 200,204 200,222 114,180" fill={p.accent} />
            <polygon points="286,162 200,204 200,222 286,180" fill={p.dark} opacity="0.55" />
            {/* Window bands */}
            <polygon points="146,112 186,132 186,144 146,124" fill={p.top} opacity="0.88" />
            <polygon points="146,136 186,156 186,168 146,148" fill={p.top} opacity="0.88" />
            <polygon points="214,132 254,112 254,124 214,144" fill={p.top} opacity="0.72" />
            <polygon points="214,156 254,136 254,148 214,168" fill={p.top} opacity="0.72" />
          </g>
        )}

        {(kind === "factory" || kind === "civic") && (
          <g>
            {/* Workshop / civic hall */}
            <polygon points="116,136 200,96 284,136 200,176" fill={p.top} />
            <polygon points="116,136 200,176 200,216 116,176" fill={p.left} />
            <polygon points="284,136 200,176 200,216 284,176" fill={p.right} />
            {/* Sawtooth / canopy accent */}
            <polygon points="134,112 200,82 266,112 200,142" fill={p.accent} />
            {/* Entrance & details */}
            <polygon points="144,164 176,180 176,204 144,188" fill={p.dark} opacity="0.72" />
            <circle cx="246" cy="116" r="14" fill={p.top} />
          </g>
        )}

        {kind === "island" && (
          <g>
            {/* Water rim + clay landform */}
            <ellipse cx="200" cy="182" rx="108" ry="44" fill={p.accent} opacity="0.55" />
            <ellipse cx="200" cy="172" rx="84" ry="34" fill={p.left} />
            <ellipse cx="200" cy="164" rx="68" ry="26" fill={p.top} />
            {/* Miniature trees / cottage */}
            <circle cx="174" cy="138" r="20" fill={p.accent} />
            <circle cx="222" cy="144" r="16" fill={p.right} />
            <rect x="194" y="142" width="22" height="18" rx="4" fill={p.dark} opacity="0.75" />
          </g>
        )}
      </svg>
    </div>
  );
}
