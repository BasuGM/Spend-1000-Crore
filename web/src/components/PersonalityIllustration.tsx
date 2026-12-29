"use client";

import { getPersonalityAsset, isAssetReady } from "../lib/assets.ts";
import { sitePath } from "../lib/paths.ts";
import type { PersonalityId } from "../lib/personalityMeta.ts";

interface PersonalityIllustrationProps {
  personality: string | null;
  personalityId: PersonalityId | null;
  wash: string;
}

/**
 * Renders the final transparent WebP illustration when generated, or an
 * art-directed Clay miniature SVG fallback matching Personality-Prompts.json
 * with an honest pending indicator.
 */
export function PersonalityIllustration({
  personality,
  personalityId,
  wash,
}: PersonalityIllustrationProps) {
  const asset = personality ? getPersonalityAsset(personality) : undefined;

  if (asset && isAssetReady(asset.path)) {
    return (
      <div
        className="personality-stage"
        style={{ background: wash }}
      >
        <img
          src={sitePath(asset.path)}
          alt={asset.alt}
          width={asset.width}
          height={asset.height}
          className="personality-img"
        />
      </div>
    );
  }

  return (
    <div
      className="personality-stage personality-stage-svg"
      style={{ background: wash }}
      data-placeholder="true"
    >
      <PersonalitySvgScene id={personalityId} />
    </div>
  );
}

function PersonalitySvgScene({ id }: { id: PersonalityId | null }) {
  if (id === "people") {
    // Blue handcart overflowing with groceries, steel tiffins & tea kettle pouring into glasses
    return (
      <svg
        viewBox="0 0 400 300"
        fill="none"
        role="img"
        aria-label="Miniature illustration of a blue handcart with steel tiffins and a tea kettle pouring chai into glasses"
      >
        <ellipse cx="204" cy="248" rx="134" ry="24" fill="#9BC9E8" opacity="0.55" />
        {/* Wooden handle */}
        <path d="M74 166L116 184" stroke="#8C6239" strokeWidth="10" strokeLinecap="round" />
        {/* Blue handcart body */}
        <polygon points="108,162 246,124 306,152 168,192" fill="#77BDEA" />
        <polygon points="108,162 168,192 168,224 108,194" fill="#4696CC" />
        <polygon points="168,192 306,152 306,184 168,224" fill="#3279AA" />
        {/* Stacked steel tiffin carrier */}
        <rect x="148" y="102" width="44" height="58" rx="10" fill="#DDE3E8" />
        <line x1="148" y1="122" x2="192" y2="122" stroke="#9AA5AF" strokeWidth="3" />
        <line x1="148" y1="140" x2="192" y2="140" stroke="#9AA5AF" strokeWidth="3" />
        <path d="M158 102V88C158 84 182 84 182 88V102" stroke="#7A8691" strokeWidth="4" />
        {/* Brass chai kettle pouring stream */}
        <ellipse cx="232" cy="116" rx="28" ry="22" fill="#E9AE32" />
        <path d="M254 114L276 100" stroke="#D19419" strokeWidth="8" strokeLinecap="round" />
        <path d="M214 96C214 82 250 82 250 96" stroke="#A67410" strokeWidth="5" />
        <path d="M276 102C284 118 282 132 282 146" stroke="#C87533" strokeWidth="4.5" strokeLinecap="round" />
        {/* Row of cutting chai glasses */}
        <rect x="268" y="144" width="16" height="22" rx="4" fill="#FFFDF7" stroke="#D4B895" strokeWidth="2" />
        <rect x="270" y="152" width="12" height="12" rx="2" fill="#C87533" />
        <rect x="288" y="140" width="16" height="22" rx="4" fill="#FFFDF7" stroke="#D4B895" strokeWidth="2" />
        <rect x="290" y="148" width="12" height="12" rx="2" fill="#C87533" />
        {/* Grocery crates / produce pops */}
        <circle cx="132" cy="156" r="11" fill="#42B883" />
        <circle cx="144" cy="162" r="9" fill="#ED8065" />
        {/* Cart wheels */}
        <circle cx="152" cy="226" r="22" fill="#2E2E2E" />
        <circle cx="152" cy="226" r="10" fill="#B6BDC4" />
        <circle cx="264" cy="196" r="22" fill="#2E2E2E" />
        <circle cx="264" cy="196" r="10" fill="#B6BDC4" />
      </svg>
    );
  }

  if (id === "luxury-addict") {
    // Tiny marina garage with violet velvet car ramp leading onto a yacht
    return (
      <svg
        viewBox="0 0 400 300"
        fill="none"
        role="img"
        aria-label="Miniature illustration of a marina garage with a violet velvet ramp leading onto a white yacht"
      >
        <ellipse cx="204" cy="248" rx="142" ry="26" fill="#C4B0E6" opacity="0.55" />
        {/* Marina water pad */}
        <polygon points="82,202 222,150 332,190 192,244" fill="#8CC9EC" />
        {/* Violet velvet ramp */}
        <polygon points="78,166 154,142 198,166 122,194" fill="#9966DD" />
        <polygon points="78,166 122,194 122,210 78,182" fill="#6F3FB5" />
        {/* Miniature supercar on ramp */}
        <rect x="108" y="144" width="52" height="20" rx="8" transform="rotate(-16 108 144)" fill="#ED8065" />
        <rect x="122" y="136" width="24" height="10" rx="4" transform="rotate(-16 122 136)" fill="#2D2B32" />
        {/* Sleek white yacht */}
        <polygon points="164,174 282,134 328,154 222,206" fill="#FFFFFF" />
        <polygon points="164,174 222,206 222,226 176,202" fill="#E3DFEB" />
        <polygon points="222,206 328,154 316,184 222,226" fill="#C7C1D6" />
        {/* Upper deck cabin */}
        <polygon points="200,148 264,124 294,138 232,164" fill="#FFFDF9" />
        <polygon points="200,148 232,164 232,180 200,164" fill="#5D3794" />
        <polygon points="232,164 294,138 294,154 232,180" fill="#7D54BC" />
        {/* Gold accent trim */}
        <path d="M180 184L222 206L320 158" stroke="#E9AE32" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === "mogul") {
    // Three ascending coral townhouse roofs held together by an oversized brass key ring
    return (
      <svg
        viewBox="0 0 400 300"
        fill="none"
        role="img"
        aria-label="Miniature illustration of three ascending coral townhouses linked by an oversized brass key ring"
      >
        <ellipse cx="204" cy="248" rx="138" ry="24" fill="#E3B3A1" opacity="0.52" />
        {/* Oversized brass key ring looping behind/left */}
        <circle cx="114" cy="112" r="34" stroke="#D49B26" strokeWidth="11" />
        <circle cx="114" cy="112" r="34" stroke="#F4CA5E" strokeWidth="4" />
        <rect x="136" y="130" width="44" height="10" rx="5" transform="rotate(24 136 130)" fill="#D49B26" />
        {/* Townhouse 1 (shortest) */}
        <polygon points="104,172 146,144 188,162 146,190" fill="#F29F88" />
        <polygon points="108,174 146,190 146,232 108,216" fill="#FFF7F2" />
        <polygon points="146,190 184,164 184,206 146,232" fill="#F0C7B9" />
        {/* Townhouse 2 (mid) */}
        <polygon points="164,136 212,102 260,124 212,158" fill="#ED8065" />
        <polygon points="168,138 212,158 212,226 168,206" fill="#FFF7F2" />
        <polygon points="212,158 256,126 256,194 212,226" fill="#EAB2A0" />
        {/* Townhouse 3 (tallest) */}
        <polygon points="228,96 280,60 330,84 278,120" fill="#D55F44" />
        <polygon points="232,98 278,120 278,220 232,198" fill="#FFF7F2" />
        <polygon points="278,120 324,86 324,186 278,220" fill="#DF9C88" />
        {/* Warm sunlit windows */}
        <rect x="182" y="168" width="14" height="18" rx="3" fill="#ED8065" opacity="0.45" />
        <rect x="246" y="128" width="16" height="20" rx="3" fill="#D55F44" opacity="0.45" />
        <rect x="246" y="160" width="16" height="20" rx="3" fill="#D55F44" opacity="0.45" />
        <rect x="292" y="114" width="16" height="20" rx="3" fill="#FFF7F2" opacity="0.8" />
        <rect x="292" y="148" width="16" height="20" rx="3" fill="#FFF7F2" opacity="0.8" />
      </svg>
    );
  }

  if (id === "tycoon") {
    // Ochre production line passing miniature cartons from factory to storefront
    return (
      <svg
        viewBox="0 0 400 300"
        fill="none"
        role="img"
        aria-label="Miniature illustration of an ochre factory passing cartons along a conveyor belt to a storefront"
      >
        <ellipse cx="204" cy="248" rx="140" ry="24" fill="#DEC27B" opacity="0.52" />
        {/* Sawtooth ochre factory (left) */}
        <polygon points="84,116 128,84 128,108 172,76 212,102 156,138" fill="#FFF8E3" />
        <polygon points="84,116 156,138 156,216 84,190" fill="#E9AE32" />
        <polygon points="156,138 212,102 212,182 156,216" fill="#C98D1A" />
        {/* Chimney */}
        <rect x="104" y="64" width="18" height="36" rx="4" fill="#7D6B52" />
        {/* Conveyor belt bridge */}
        <polygon points="178,186 276,158 292,168 194,198" fill="#3B3832" />
        <polygon points="178,186 194,198 194,208 178,196" fill="#211F1B" />
        {/* Moving cartons */}
        <rect x="206" y="166" width="22" height="18" rx="3" fill="#C97E44" />
        <rect x="236" y="156" width="22" height="18" rx="3" fill="#D99056" />
        {/* Storefront (right) */}
        <polygon points="254,132 308,108 348,128 294,154" fill="#D95D48" />
        <polygon points="258,134 294,154 294,218 258,198" fill="#FFFDF6" />
        <polygon points="294,154 344,130 344,194 294,218" fill="#F2D79B" />
        {/* Store window */}
        <polygon points="304,162 334,148 334,180 304,194" fill="#56A9E0" opacity="0.65" />
      </svg>
    );
  }

  if (id === "builder") {
    // Mint bridge connecting a school courtyard to a hospital across a blue river
    return (
      <svg
        viewBox="0 0 400 300"
        fill="none"
        role="img"
        aria-label="Miniature illustration of a mint green bridge connecting a school to a hospital across a blue river"
      >
        <ellipse cx="204" cy="248" rx="142" ry="24" fill="#9EDAC0" opacity="0.52" />
        {/* Blue river ribbon */}
        <polygon points="146,162 246,136 286,232 162,250" fill="#6BB9EA" />
        {/* Mint arch bridge */}
        <path
          d="M126 190Q204 128 282 178"
          stroke="#42B883"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M126 190Q204 128 282 178"
          stroke="#A6E6C9"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* School building (left) */}
        <polygon points="68,144 116,120 162,140 114,164" fill="#E9AE32" />
        <polygon points="72,146 114,164 114,216 72,198" fill="#FFFDF6" />
        <polygon points="114,164 158,142 158,194 114,216" fill="#EEDAA6" />
        {/* Hospital building (right) */}
        <polygon points="244,122 298,96 346,118 292,144" fill="#DDECE5" />
        <polygon points="248,124 292,144 292,214 248,194" fill="#FFFFFF" />
        <polygon points="292,144 342,120 342,190 292,214" fill="#CBE5D8" />
        {/* Coral medical cross */}
        <rect x="266" y="148" width="8" height="24" rx="2" fill="#ED8065" />
        <rect x="258" y="156" width="24" height="8" rx="2" fill="#ED8065" />
      </svg>
    );
  }

  if (id === "collector") {
    // Five-cubby wooden display case crowded with five category miniatures
    return (
      <svg
        viewBox="0 0 400 300"
        fill="none"
        role="img"
        aria-label="Miniature illustration of a five-cubby wooden display case holding a miniature from each category"
      >
        <ellipse cx="204" cy="250" rx="136" ry="22" fill="#CFC4B0" opacity="0.55" />
        {/* Wooden cabinet shell */}
        <rect x="78" y="64" width="244" height="172" rx="18" fill="#C4925E" />
        <rect x="88" y="74" width="224" height="152" rx="12" fill="#9E6E3E" />
        {/* Cubby 1: Everyday (sky blue + scooter dot) */}
        <rect x="96" y="82" width="66" height="64" rx="8" fill="#E1F2FC" />
        <rect x="112" y="114" width="34" height="16" rx="6" fill="#56A9E0" />
        <circle cx="118" cy="134" r="6" fill="#2A2A2A" />
        <circle cx="140" cy="134" r="6" fill="#2A2A2A" />
        {/* Cubby 2: Luxury (lavender + watch dial) */}
        <rect x="168" y="82" width="64" height="64" rx="8" fill="#EEE5FF" />
        <rect x="193" y="90" width="14" height="48" rx="4" fill="#6F3FB5" />
        <circle cx="200" cy="114" r="14" fill="#E9AE32" />
        <circle cx="200" cy="114" r="10" fill="#FFFFFF" />
        {/* Cubby 3: Real estate (coral + villa roof) */}
        <rect x="238" y="82" width="66" height="64" rx="8" fill="#FFE5DC" />
        <polygon points="250,114 271,96 292,114" fill="#ED8065" />
        <rect x="255" y="114" width="32" height="22" rx="2" fill="#FFF7F2" />
        {/* Cubby 4: Businesses (yellow + factory) */}
        <rect x="96" y="152" width="100" height="66" rx="8" fill="#FFF1CB" />
        <polygon points="116,184 134,168 134,180 152,168 176,184" fill="#D19419" />
        <rect x="116" y="184" width="60" height="24" rx="3" fill="#E9AE32" />
        {/* Cubby 5: Infrastructure (mint + stadium ring) */}
        <rect x="202" y="152" width="102" height="66" rx="8" fill="#DDF5E9" />
        <ellipse cx="253" cy="188" rx="34" ry="18" fill="#FFFFFF" stroke="#42B883" strokeWidth="6" />
        <ellipse cx="253" cy="188" rx="20" ry="10" fill="#42B883" />
      </svg>
    );
  }

  if (id === "minimalist") {
    // Gleaming silver plane on one small black velvet cushion with generous negative space
    return (
      <svg
        viewBox="0 0 400 300"
        fill="none"
        role="img"
        aria-label="Miniature illustration of a single gleaming silver private jet resting on a black velvet cushion"
      >
        <ellipse cx="204" cy="236" rx="116" ry="22" fill="#C9C3B6" opacity="0.55" />
        {/* Black velvet cushion */}
        <rect x="114" y="176" width="172" height="44" rx="20" fill="#1D1D20" />
        <rect x="122" y="170" width="156" height="36" rx="16" fill="#2B2B30" />
        <path d="M132 194Q200 206 268 194" stroke="#E9AE32" strokeWidth="2.5" opacity="0.7" />
        {/* Gleaming silver private jet */}
        <polygon points="130,136 226,112 246,126 164,158" fill="#B8C2CC" />
        <ellipse cx="206" cy="144" rx="84" ry="20" transform="rotate(-11 206 144)" fill="#E4E9EE" />
        <ellipse cx="212" cy="138" rx="68" ry="8" transform="rotate(-11 212 138)" fill="#FFFFFF" opacity="0.85" />
        {/* Tail fin */}
        <polygon points="124,148 104,104 128,108 148,146" fill="#9AA6B2" />
        {/* Cockpit glass */}
        <path d="M254 126Q274 124 282 132Q268 138 252 136Z" fill="#1A3A3A" />
      </svg>
    );
  }

  if (id === "balanced") {
    // Balanced five-spoke carousel with all five category tokens equally spaced
    return (
      <svg
        viewBox="0 0 400 300"
        fill="none"
        role="img"
        aria-label="Miniature illustration of a balanced five-spoke carousel representing all five spending categories equally"
      >
        <ellipse cx="200" cy="248" rx="132" ry="24" fill="#CFC7B4" opacity="0.5" />
        {/* Carousel base */}
        <ellipse cx="200" cy="218" rx="108" ry="30" fill="#EAE2D2" stroke="#C5BAA3" strokeWidth="3" />
        {/* Center brass column */}
        <rect x="190" y="92" width="20" height="126" rx="8" fill="#D49B26" />
        {/* Canopy roof */}
        <polygon points="94,104 200,56 306,104" fill="#FFFDF6" stroke="#D9D0BE" strokeWidth="3" />
        <circle cx="200" cy="54" r="9" fill="#E9AE32" />
        {/* 5 category gondolas equally spaced */}
        <line x1="126" y1="104" x2="126" y2="202" stroke="#C5BAA3" strokeWidth="3" />
        <rect x="108" y="176" width="36" height="28" rx="8" fill="#56A9E0" />
        <line x1="162" y1="104" x2="162" y2="214" stroke="#C5BAA3" strokeWidth="3" />
        <rect x="144" y="188" width="36" height="28" rx="8" fill="#9966DD" />
        <line x1="200" y1="104" x2="200" y2="220" stroke="#C5BAA3" strokeWidth="3" />
        <rect x="182" y="194" width="36" height="28" rx="8" fill="#ED8065" />
        <line x1="238" y1="104" x2="238" y2="214" stroke="#C5BAA3" strokeWidth="3" />
        <rect x="220" y="188" width="36" height="28" rx="8" fill="#E9AE32" />
        <line x1="274" y1="104" x2="274" y2="202" stroke="#C5BAA3" strokeWidth="3" />
        <rect x="256" y="176" width="36" height="28" rx="8" fill="#42B883" />
      </svg>
    );
  }

  // Empty finish (spent === 0): serene untouched vault stacks
  return (
    <svg
      viewBox="0 0 400 300"
      fill="none"
      role="img"
      aria-label="Illustration of an untouched stack of golden rupee bars waiting to be spent"
    >
      <ellipse cx="200" cy="236" rx="110" ry="22" fill="#D9CEB8" opacity="0.55" />
      <rect x="122" y="176" width="156" height="36" rx="14" fill="#D49B26" />
      <rect x="128" y="142" width="144" height="36" rx="14" fill="#E9AE32" />
      <rect x="134" y="108" width="132" height="36" rx="14" fill="#F6CA5E" />
      <text
        x="200"
        y="133"
        textAnchor="middle"
        fill="#6B4905"
        fontSize="24"
        fontWeight="600"
        fontFamily="Inter, sans-serif"
      >
        ₹
      </text>
    </svg>
  );
}
