import React from 'react';
import {
  HumanHairStyle,
  HumanFacialHair,
  JerseyPresetId,
} from '../game/types';

export interface WonkyendiCharacterPortraitProps {
  idSuffix: string;
  number: string | number;
  kitPrimary: string;
  kitSecondary?: string;
  collarColor?: string;
  numberColor?: string;
  skinColor?: string;
  noseColor?: string;
  hairStyle?: HumanHairStyle;
  facialHair?: HumanFacialHair;
  kitId?: JerseyPresetId;
  isKeeper?: boolean;
  pose?: 'clapping' | 'captain' | 'profile_left' | 'front' | 'compact';
  showGhanaStripe?: boolean;
  hasSunglasses?: boolean;
  hasDiamondGrillz?: boolean;
  hasTattoos?: boolean;
  className?: string;
}

const FALLBACK_HAIRSTYLES: HumanHairStyle[] = [
  'short_curls_fade',
  'cornrows',
  'dreadlocks',
  'afro_fade',
  'waves_fade',
];

const FALLBACK_FACIAL_HAIR: HumanFacialHair[] = [
  'goatee',
  'clean',
  'beard',
  'mustache',
];

/**
 * Renders the Wonkyendi 3D-sculpted human footballer portrait for the Squad, Kits,
 * Captain Cards, and Loading Screen—matching the exact `createGhanaianPlayerMesh`
 * 3D human model in the game (tapered jawline, lidded white-sclera eyes, eyebrows,
 * sculpted nose & lips, 5 hairstyles, 4 facial hair styles, and in-game jerseys).
 */
export function WonkyendiGameCharacterSvg({
  idSuffix,
  number,
  kitPrimary,
  kitSecondary = '#F5D08A',
  collarColor = '#F5D08A',
  numberColor = '#FFFFFF',
  skinColor = '#C68655',
  hairStyle,
  facialHair,
  kitId,
  isKeeper,
  pose = 'compact',
  showGhanaStripe = true,
  hasSunglasses = false,
  hasDiamondGrillz = false,
  hasTattoos = false,
  className = 'w-full h-full',
}: WonkyendiCharacterPortraitProps) {
  const numVal = typeof number === 'number' ? number : parseInt(String(number), 10) || 10;
  const resolvedHair: HumanHairStyle =
    hairStyle || FALLBACK_HAIRSTYLES[Math.abs(numVal) % FALLBACK_HAIRSTYLES.length];
  const resolvedFacial: HumanFacialHair =
    facialHair || FALLBACK_FACIAL_HAIR[Math.abs(numVal) % FALLBACK_FACIAL_HAIR.length];
  const resolvedKeeper = isKeeper ?? numVal === 1;
  const isFtyKit = kitId === 'fty_free_the_youth';
  const isFtyTank = kitId === 'green_accra' && !resolvedKeeper;

  const isCompact = pose === 'compact';
  const viewBox = isCompact ? '26 4 168 212' : '0 0 220 265';

  return (
    <svg
      viewBox={viewBox}
      className={`${className} select-none overflow-visible`}
      aria-hidden="true"
    >
      <defs>
        {/* Soft 3D Studio Drop Shadow Filter (Lineless Clay/Vinyl Aesthetic) */}
        <filter id={`wkShadow-${idSuffix}`} x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow dx="0" dy="3.5" stdDeviation="3.2" floodColor="#140A05" floodOpacity="0.38" />
        </filter>
        <filter id={`wkSoftShadow-${idSuffix}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="1.8" floodColor="#1A0C05" floodOpacity="0.32" />
        </filter>

        {/* Warm 3D Subsurface Human Skin Gradient (Key Light Top-Left, Soft Rim Right, Warm Core Shadow) */}
        <radialGradient id={`wkSkin-${idSuffix}`} cx="38%" cy="28%" r="72%" fx="34%" fy="24%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
          <stop offset="18%" stopColor={skinColor} stopOpacity="1" />
          <stop offset="70%" stopColor={skinColor} stopOpacity="1" />
          <stop offset="100%" stopColor="#3B1D0E" stopOpacity="1" />
        </radialGradient>

        {/* Base Skin Fill under Highlight Gradient */}
        <linearGradient id={`wkSkinBase-${idSuffix}`} x1="0.15" y1="0.05" x2="0.85" y2="0.95">
          <stop offset="0%" stopColor={skinColor} />
          <stop offset="72%" stopColor={skinColor} />
          <stop offset="100%" stopColor="#4A2512" />
        </linearGradient>

        {/* Smooth 3D Sculpted Nose Blush Gradient (Reference Images 1-4 warm terracotta tip) */}
        <radialGradient id={`wkNose-${idSuffix}`} cx="42%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#E07A62" />
          <stop offset="55%" stopColor="#C46048" />
          <stop offset="100%" stopColor="#7C3626" />
        </radialGradient>

        {/* Smooth 3D Upper Eyelid Gradient */}
        <linearGradient id={`wkLid-${idSuffix}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4A2512" stopOpacity="0.55" />
          <stop offset="35%" stopColor={skinColor} stopOpacity="1" />
          <stop offset="100%" stopColor={skinColor} stopOpacity="1" />
        </linearGradient>

        {/* 3D Sculpted Warm Espresso Kid Hair Gradient */}
        <radialGradient id={`wkHair-${idSuffix}`} cx="38%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#4A2B18" />
          <stop offset="52%" stopColor="#24140C" />
          <stop offset="100%" stopColor="#120A06" />
        </radialGradient>

        {/* 3D Studio Key-Light & Form Shadow across Jersey */}
        <radialGradient id={`wkKitLight-${idSuffix}`} cx="35%" cy="22%" r="78%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.46)" />
        </radialGradient>

        {/* FTY Free The Youth Multi-Color Street Pattern */}
        <linearGradient id={`wkFtyGrad-${idSuffix}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#15803D" />
          <stop offset="38%" stopColor="#FACC15" />
          <stop offset="72%" stopColor="#16A34A" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>

        {/* Chrome / Platinum Metallic Gradient for Silver Teeth & Diamond Grillz */}
        <linearGradient id={`wkSilverTooth-${idSuffix}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="32%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#F8FAFC" />
        </linearGradient>

        {/* Eye Clip Paths for Huge Sparkly Kid Eyes */}
        <clipPath id={`wkEyeClipL-${idSuffix}`}>
          <ellipse cx="90.5" cy="55" rx="12.5" ry="13.5" />
        </clipPath>
        <clipPath id={`wkEyeClipR-${idSuffix}`}>
          <ellipse cx="129.5" cy="55" rx="12.5" ry="13.5" />
        </clipPath>
        {/* Clip Path for sleek tailored footballer torso */}
        <clipPath id={`wkTorsoClip-${idSuffix}`}>
          <path d="M 94 108 C 78 112 63 118 55 126 C 60 145 63 165 64 188 C 65 204 62 218 61 232 C 60 239 78 244 110 244 C 142 244 160 239 159 232 C 158 218 155 204 156 188 C 157 165 160 145 165 126 C 157 118 142 112 126 108 Z" />
        </clipPath>
      </defs>

      <g filter={`url(#wkShadow-${idSuffix})`}>
        {/* =================================================================
            1. BACK FLOWING DREADLOCKS / CORNROW TIPS (Behind neck & shoulders)
           ================================================================= */}
        {resolvedHair === 'dreadlocks' && (
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 72 56 Q 55 88 52 124 Q 58 128 65 120 Q 70 92 79 62 Z" />
            <path d="M 80 60 Q 65 94 62 130 Q 69 133 75 124 Q 79 95 86 64 Z" />
            <path d="M 88 64 Q 78 98 76 132 Q 83 132 87 122 Q 90 96 94 68 Z" />
            <path d="M 148 56 Q 165 88 168 124 Q 162 128 155 120 Q 150 92 141 62 Z" />
            <path d="M 140 60 Q 155 94 158 130 Q 151 133 145 124 Q 141 95 134 64 Z" />
            <path d="M 132 64 Q 142 98 144 132 Q 137 132 133 122 Q 130 96 126 68 Z" />
          </g>
        )}

        {resolvedHair === 'cornrows' && (
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 78 84 Q 74 96 76 109 Q 80 110 82 98 Q 83 89 81 84 Z" />
            <path d="M 87 86 Q 84 98 86 110 Q 90 111 91 99 Q 92 90 89 86 Z" />
            <path d="M 133 86 Q 136 98 134 110 Q 130 111 129 99 Q 128 90 131 86 Z" />
            <path d="M 142 84 Q 146 96 144 109 Q 140 110 138 98 Q 137 89 139 84 Z" />
          </g>
        )}

        {/* =================================================================
            2. TAILORED A-LINE FOOTBALL SHORTS & TONED HUMAN THIGHS
           ================================================================= */}
        <g>
          {/* Left & Right Toned Human Lower Thighs with optional knee/thigh tattoos */}
          <path
            d="M 67 244 C 66 254 67 262 68 266 L 96 266 C 97 262 97 254 96 244 Z"
            fill={`url(#wkSkinBase-${idSuffix})`}
          />
          <path
            d="M 124 244 C 123 254 123 262 124 266 L 152 266 C 153 262 154 254 153 244 Z"
            fill={`url(#wkSkinBase-${idSuffix})`}
          />
          {hasTattoos && (
            <g stroke="#0F172A" fill="#0F172A" opacity="0.68" strokeLinecap="round">
              <path d="M 75 256 L 82 262 L 89 256" fill="none" strokeWidth="1.6" />
              <circle cx="82" cy="259" r="2.2" />
              <path d="M 131 256 L 138 262 L 145 256" fill="none" strokeWidth="1.6" />
              <circle cx="138" cy="259" r="2.2" />
            </g>
          )}
          {/* Tailored A-Line Flared Shorts with Crisp Hem Separation */}
          <path
            d="M 62 230 L 158 230 C 161 242 162 252 158 258 C 145 261 130 261 118 258 L 110 242 L 102 258 C 90 261 75 261 62 258 C 58 252 59 242 62 230 Z"
            fill={isFtyKit ? '#141413' : kitSecondary}
          />
          <path
            d="M 62 230 L 158 230 C 161 242 162 252 158 258 C 145 261 130 261 118 258 L 110 242 L 102 258 C 90 261 75 261 62 258 C 58 252 59 242 62 230 Z"
            fill={`url(#wkKitLight-${idSuffix})`}
          />
        </g>

        {/* =================================================================
            3. LEAN SCULPTED ARMS, EXPOSED TATTOOED BICEPS & SLENDER 5-FINGER HANDS
           ================================================================= */}
        {/* LEFT ARM */}
        <g>
          {/* Exposed Lower Bicep + Lean Forearm from mid-bicep cuff (y=154) to wrist (y=204) */}
          <path
            d="M 27 154 C 22 170 24 188 29 204 L 44 202 C 42 188 43 170 46 154 Z"
            fill={resolvedKeeper ? kitPrimary : `url(#wkSkinBase-${idSuffix})`}
          />
          <path
            d="M 27 154 C 22 170 24 188 29 204 L 44 202 C 42 188 43 170 46 154 Z"
            fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
          />
          {hasTattoos && !resolvedKeeper && (
            <g stroke="#0F172A" strokeLinecap="round" fill="none" opacity="0.76">
              <path d="M 28 162 L 36 167 L 43 161" strokeWidth="1.8" />
              <path d="M 26 171 Q 35 176 42 170" strokeWidth="1.6" />
              <path d="M 27 180 L 34 186 L 42 179" strokeWidth="1.7" />
              <path d="M 29 190 Q 36 194 42 189" strokeWidth="1.3" />
              <circle cx="35" cy="175" r="2.2" fill="#0F172A" stroke="none" />
            </g>
          )}
          {/* Slim Wrist Tape / GK Strap */}
          <path
            d="M 28 199 Q 36 201 44 198 L 45 203 Q 36 206 29 204 Z"
            fill={resolvedKeeper ? '#18181B' : '#F8FAFC'}
          />
          {/* Slender 5-Finger Sculpted Human Left Hand */}
          <path
            d="M 29 203 C 26 211 26 221 30 227 C 32 228 33 221 34 218 C 35 224 37 229 39 229 C 40 229 41 221 41 218 C 43 224 44 227 46 226 C 48 224 47 215 45 203 Z"
            fill={resolvedKeeper ? '#18181B' : `url(#wkSkinBase-${idSuffix})`}
          />
          <path
            d="M 29 203 C 26 211 26 221 30 227 C 32 228 33 221 34 218 C 35 224 37 229 39 229 C 40 229 41 221 41 218 C 43 224 44 227 46 226 C 48 224 47 215 45 203 Z"
            fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
          />
          <path
            d="M 43 205 C 48 207 51 212 49 216 C 46 218 44 215 42 211 Z"
            fill={resolvedKeeper ? '#27272A' : `url(#wkNose-${idSuffix})`}
            opacity="0.88"
          />
        </g>

        {/* RIGHT ARM: Raised Celebration ('captain') or Natural Slender Athletic Pose */}
        {pose === 'captain' ? (
          <g>
            <path
              d="M 176 150 C 188 142 195 124 193 98 L 177 98 C 177 120 172 136 164 146 Z"
              fill={resolvedKeeper ? kitPrimary : `url(#wkSkinBase-${idSuffix})`}
            />
            <path
              d="M 176 150 C 188 142 195 124 193 98 L 177 98 C 177 120 172 136 164 146 Z"
              fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
            />
            <path
              d="M 177 102 Q 185 100 193 102 L 193 96 Q 185 94 177 96 Z"
              fill={resolvedKeeper ? '#18181B' : '#F8FAFC'}
            />
            <path
              d="M 175 97 C 172 88 176 79 185 78 C 194 78 198 86 196 96 Z"
              fill={resolvedKeeper ? '#18181B' : `url(#wkSkinBase-${idSuffix})`}
            />
            <path
              d="M 175 97 C 172 88 176 79 185 78 C 194 78 198 86 196 96 Z"
              fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
            />
            <ellipse
              cx="180"
              cy="89"
              rx="5.5"
              ry="4.0"
              fill={resolvedKeeper ? '#27272A' : `url(#wkNose-${idSuffix})`}
              opacity="0.88"
            />
          </g>
        ) : (
          <g>
            {/* Exposed Lower Bicep + Lean Forearm */}
            <path
              d="M 193 154 C 198 170 196 188 191 204 L 176 202 C 178 188 177 170 174 154 Z"
              fill={resolvedKeeper ? kitPrimary : `url(#wkSkinBase-${idSuffix})`}
            />
            <path
              d="M 193 154 C 198 170 196 188 191 204 L 176 202 C 178 188 177 170 174 154 Z"
              fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
            />
            {hasTattoos && !resolvedKeeper && (
              <g stroke="#0F172A" strokeLinecap="round" fill="none" opacity="0.76">
                <path d="M 192 162 L 184 167 L 177 161" strokeWidth="1.8" />
                <path d="M 194 171 Q 185 176 178 170" strokeWidth="1.6" />
                <path d="M 193 180 L 186 186 L 178 179" strokeWidth="1.7" />
                <path d="M 191 190 Q 184 194 178 189" strokeWidth="1.3" />
                <circle cx="185" cy="175" r="2.2" fill="#0F172A" stroke="none" />
              </g>
            )}
            <path
              d="M 192 199 Q 184 201 176 198 L 175 203 Q 184 206 191 204 Z"
              fill={resolvedKeeper ? '#18181B' : '#F8FAFC'}
            />
            {/* Slender 5-Finger Sculpted Human Right Hand */}
            <path
              d="M 191 203 C 194 211 194 221 190 227 C 188 228 187 221 186 218 C 185 224 183 229 181 229 C 180 229 179 221 179 218 C 177 224 176 227 174 226 C 172 224 173 215 175 203 Z"
              fill={resolvedKeeper ? '#18181B' : `url(#wkSkinBase-${idSuffix})`}
            />
            <path
              d="M 191 203 C 194 211 194 221 190 227 C 188 228 187 221 186 218 C 185 224 183 229 181 229 C 180 229 179 221 179 218 C 177 224 176 227 174 226 C 172 224 173 215 175 203 Z"
              fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
            />
            <path
              d="M 177 205 C 172 207 169 212 171 216 C 174 218 176 215 178 211 Z"
              fill={resolvedKeeper ? '#27272A' : `url(#wkNose-${idSuffix})`}
              opacity="0.88"
            />
          </g>
        )}

        {/* =================================================================
            4. TAILORED PIXAR FOOTBALLER TORSO & MID-BICEP SHORT SLEEVES
           ================================================================= */}
        {/* Left & Right Tailored Mid-Bicep Short Sleeves (ending cleanly at y=156 above bare tattooed biceps) */}
        <path
          d="M 58 122 C 42 126 30 138 25 156 C 32 160 41 160 49 157 L 61 139 Z"
          fill={
            isFtyTank
              ? `url(#wkSkinBase-${idSuffix})`
              : isFtyKit
              ? `url(#wkFtyGrad-${idSuffix})`
              : kitPrimary
          }
        />
        <path
          d="M 58 122 C 42 126 30 138 25 156 C 32 160 41 160 49 157 L 61 139 Z"
          fill={isFtyTank ? `url(#wkSkin-${idSuffix})` : `url(#wkKitLight-${idSuffix})`}
        />
        <path
          d="M 162 122 C 178 126 190 138 195 156 C 188 160 179 160 171 157 L 159 139 Z"
          fill={
            isFtyTank
              ? `url(#wkSkinBase-${idSuffix})`
              : isFtyKit
              ? `url(#wkFtyGrad-${idSuffix})`
              : kitPrimary
          }
        />
        <path
          d="M 162 122 C 178 126 190 138 195 156 C 188 160 179 160 171 157 L 159 139 Z"
          fill={isFtyTank ? `url(#wkSkin-${idSuffix})` : `url(#wkKitLight-${idSuffix})`}
        />
        {isFtyTank && hasTattoos && (
          <g stroke="#0F172A" strokeWidth="1.7" strokeLinecap="round" fill="none" opacity="0.72">
            <path d="M 46 134 Q 36 141 33 153" />
            <path d="M 49 143 L 38 151" />
            <path d="M 174 134 Q 184 141 187 153" />
            <path d="M 171 143 L 182 151" />
          </g>
        )}

        {/* Mid-Bicep Colored Sleeve Trim Cuffs */}
        {!isFtyTank && (
          <>
            <path
              d="M 26 155 Q 38 160 49 157"
              fill="none"
              stroke={isFtyKit ? '#111111' : collarColor}
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            <path
              d="M 194 155 Q 182 160 171 157"
              fill="none"
              stroke={isFtyKit ? '#111111' : collarColor}
              strokeWidth="4.4"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Sleek Tailored Footballer Torso Silhouette */}
        <path
          d="M 94 108 C 78 112 63 118 55 126 C 60 145 63 165 64 188 C 65 204 62 218 61 232 C 60 239 78 244 110 244 C 142 244 160 239 159 232 C 158 218 155 204 156 188 C 157 165 160 145 165 126 C 157 118 142 112 126 108 Z"
          fill={
            isFtyTank
              ? '#8B7355'
              : isFtyKit
              ? `url(#wkFtyGrad-${idSuffix})`
              : kitPrimary
          }
        />

        {/* Jersey Pattern & Number Clipped cleanly inside the anatomical torso */}
        <g clipPath={`url(#wkTorsoClip-${idSuffix})`}>
          {isFtyTank ? (
            <g>
              {/* Realtree Camo Organic Bark & Oak Leaf Patches */}
              <path d="M 54 134 L 84 126 L 76 154 Z" fill="#5A4632" opacity="0.78" />
              <path d="M 134 128 L 168 138 L 154 162 Z" fill="#4B5335" opacity="0.76" />
              <path d="M 62 170 L 96 158 L 88 192 Z" fill="#3D2F22" opacity="0.75" />
              <path d="M 118 164 L 156 174 L 142 204 Z" fill="#5A4632" opacity="0.78" />
              <path d="M 56 212 L 94 204 L 84 242 Z" fill="#4B5335" opacity="0.75" />
              <path d="M 122 214 L 162 208 L 152 246 Z" fill="#3D2F22" opacity="0.72" />
              {/* Rasta Red-Yellow-Green Tank Armhole Trim */}
              <path d="M 50 128 Q 57 148 59 166" fill="none" stroke="#DC2626" strokeWidth="5.2" strokeLinecap="round" />
              <path d="M 52 128 Q 59 148 61 166" fill="none" stroke="#FACC15" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M 54 128 Q 61 148 63 166" fill="none" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M 170 128 Q 163 148 161 166" fill="none" stroke="#DC2626" strokeWidth="5.2" strokeLinecap="round" />
              <path d="M 168 128 Q 161 148 159 166" fill="none" stroke="#FACC15" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M 166 128 Q 159 148 157 166" fill="none" stroke="#16A34A" strokeWidth="2.4" strokeLinecap="round" />
              {/* 3 Green FTY Stars */}
              <polygon points="88,136 91,143 98,143 92.5,147 94.5,154 88,150 81.5,154 83.5,147 78,143 85,143" fill="#16A34A" stroke="#DC2626" strokeWidth="1.2" />
              <polygon points="110,130 114,140 124,140 116,146 119,156 110,150 101,156 104,146 96,140 106,140" fill="#16A34A" stroke="#DC2626" strokeWidth="1.3" />
              <polygon points="132,136 135,143 142,143 136.5,147 138.5,154 132,150 125.5,154 127.5,147 122,143 129,143" fill="#16A34A" stroke="#DC2626" strokeWidth="1.2" />
              {/* Bold Yellow / Red / Green FTY Lettering */}
              <text
                x="110"
                y="194"
                textAnchor="middle"
                fill="#16A34A"
                fontFamily="'Archivo Black', sans-serif"
                fontWeight="900"
                fontSize="30"
                transform="translate(2, 3)"
              >
                FTY
              </text>
              <text
                x="110"
                y="194"
                textAnchor="middle"
                fill="#FACC15"
                stroke="#DC2626"
                strokeWidth="3.5"
                paintOrder="stroke"
                fontFamily="'Archivo Black', sans-serif"
                fontWeight="900"
                fontSize="30"
              >
                FTY
              </text>
              <text
                x="110"
                y="230"
                textAnchor="middle"
                fill="#FACC15"
                stroke="#DC2626"
                strokeWidth="2.4"
                paintOrder="stroke"
                fontFamily="'Archivo Black', 'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="24"
              >
                {number}
              </text>
            </g>
          ) : isFtyKit ? (
            <g>
              <rect x="70" y="110" width="12" height="142" fill="#111111" opacity="0.28" />
              <rect x="104" y="110" width="12" height="142" fill="#111111" opacity="0.28" />
              <rect x="138" y="110" width="12" height="142" fill="#111111" opacity="0.28" />
              <polygon
                points="110,136 123,168 158,168 130,189 141,224 110,203 79,224 90,189 62,168 97,168"
                fill="#0F0F0F"
                stroke="#DC2626"
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
              <polygon
                points="96,151 100,161 111,161 102,167 105,177 96,171 87,177 90,167 81,161 92,161"
                fill="#0F0F0F"
                stroke="#FFFFFF"
                strokeWidth="1.6"
              />
              <polygon
                points="79,169 82,176 90,176 84,181 86,189 79,184 72,189 74,181 68,176 76,176"
                fill="#0F0F0F"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <polygon
                points="92,184 96,195 108,195 98,202 102,213 92,206 82,213 86,202 76,195 88,195"
                fill="#0F0F0F"
                stroke="#FFFFFF"
                strokeWidth="1.6"
              />
              <text
                x="136"
                y="163"
                textAnchor="middle"
                fill="#DC2626"
                stroke="#0F0F0F"
                strokeWidth="2.4"
                paintOrder="stroke"
                fontFamily="'Archivo Black', sans-serif"
                fontWeight="900"
                fontSize="18"
              >
                23
              </text>
            </g>
          ) : (
            <>
              {/* Signature Ghana Red-Gold-Green Chest Ribbon + Woven Crest */}
              {showGhanaStripe && (
                <g>
                  <rect x="46" y="146" width="128" height="5.5" fill="#C92A2A" opacity="0.92" />
                  <rect x="46" y="151.5" width="128" height="5.5" fill="#F5C445" opacity="0.92" />
                  <rect x="46" y="157" width="128" height="5.5" fill="#1B6B45" opacity="0.92" />
                  {/* Woven Club Shield Crest */}
                  <path
                    d="M 132 132 L 146 132 L 146 145 C 146 151 139 155 139 155 C 139 155 132 151 132 145 Z"
                    fill="#181715"
                    stroke={kitSecondary}
                    strokeWidth="1.6"
                  />
                  <circle cx="139" cy="142" r="2.8" fill="#F5C445" />
                </g>
              )}

              {/* Bold Jersey Number */}
              <text
                x="110"
                y="214"
                textAnchor="middle"
                fill={numberColor}
                fontFamily="'Archivo Black', 'Plus Jakarta Sans', sans-serif"
                fontWeight="900"
                fontSize="42"
                letterSpacing="-1"
              >
                {number}
              </text>
            </>
          )}

          {/* Subtle 3D Pectoral Chest Definition & Fabric Drape Folds (like Reference Images 1-4) */}
          <path
            d="M 68 164 Q 88 171 105 164 M 152 164 Q 132 171 115 164"
            fill="none"
            stroke="rgba(0,0,0,0.18)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M 65 184 Q 72 212 64 238 M 155 184 Q 148 212 156 238"
            fill="none"
            stroke="rgba(0,0,0,0.16)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>

        {/* 3D Studio Lighting Overlay on Sculpted Torso */}
        <path
          d="M 94 108 C 78 112 63 118 55 126 C 60 145 63 165 64 188 C 65 204 62 218 61 232 C 60 239 78 244 110 244 C 142 244 160 239 159 232 C 158 218 155 204 156 188 C 157 165 160 145 165 126 C 157 118 142 112 126 108 Z"
          fill={`url(#wkKitLight-${idSuffix})`}
        />

        {/* =================================================================
            4. SHORT CUTE KID NECK & COLLAR
           ================================================================= */}
        <path
          d="M 96 96 L 124 96 L 126 119 C 118 127 102 127 94 119 Z"
          fill={`url(#wkSkinBase-${idSuffix})`}
        />
        <path
          d="M 96 96 L 124 96 L 126 119 C 118 127 102 127 94 119 Z"
          fill={`url(#wkSkin-${idSuffix})`}
        />
        {/* Soft 3D Ambient Occlusion Shadow Cast by Chin onto Neck */}
        <path
          d="M 96 98 Q 110 112 124 98 L 125 109 Q 110 118 95 109 Z"
          fill="#2A1208"
          opacity="0.34"
        />
        {hasTattoos && (
          <g stroke="#0F172A" fill="#0F172A" opacity="0.66" strokeLinecap="round">
            <path d="M 97 109 Q 103 113 107 109" fill="none" strokeWidth="1.4" />
            <path d="M 114 111 L 118 107 L 122 111 L 118 115 Z" />
          </g>
        )}

        {/* Athletic V-Neck / Polo Collar */}
        {isFtyTank ? (
          <g>
            <path
              d="M 85 113 Q 110 135 135 113"
              fill="none"
              stroke="#16A34A"
              strokeWidth="8.2"
              strokeLinecap="round"
            />
            <path
              d="M 86 113 Q 110 134 134 113"
              fill="none"
              stroke="#FACC15"
              strokeWidth="5.2"
              strokeLinecap="round"
            />
            <path
              d="M 87 113 Q 110 133 133 113"
              fill="none"
              stroke="#DC2626"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>
        ) : isFtyKit ? (
          <g>
            <path
              d="M 85 112 L 96 128 L 110 122 L 124 128 L 135 112"
              fill="#111111"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <circle cx="110" cy="122" r="2" fill="#FFFFFF" />
          </g>
        ) : (
          <path
            d="M 86 114 Q 110 132 134 114"
            fill="none"
            stroke={collarColor}
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        )}

        {/* =================================================================
            5. CUTE CHUBBY-CHEEKED 3D KID HEAD & PLUMP ROUNDED EARS
           ================================================================= */}
        {/* Left & Right Plump Rounded Kid Ears */}
        <g filter={`url(#wkSoftShadow-${idSuffix})`}>
          <ellipse
            cx="60"
            cy="60"
            rx="10"
            ry="13"
            transform="rotate(-10 60 60)"
            fill={`url(#wkSkinBase-${idSuffix})`}
          />
          <ellipse
            cx="60"
            cy="60"
            rx="10"
            ry="13"
            transform="rotate(-10 60 60)"
            fill={`url(#wkSkin-${idSuffix})`}
          />
          <ellipse
            cx="61"
            cy="60.5"
            rx="5.4"
            ry="7.8"
            transform="rotate(-10 61 60.5)"
            fill="#E86A58"
            opacity="0.36"
          />

          <ellipse
            cx="160"
            cy="60"
            rx="10"
            ry="13"
            transform="rotate(10 160 60)"
            fill={`url(#wkSkinBase-${idSuffix})`}
          />
          <ellipse
            cx="160"
            cy="60"
            rx="10"
            ry="13"
            transform="rotate(10 160 60)"
            fill={`url(#wkSkin-${idSuffix})`}
          />
          <ellipse
            cx="159"
            cy="60.5"
            rx="5.4"
            ry="7.8"
            transform="rotate(10 159 60.5)"
            fill="#E86A58"
            opacity="0.36"
          />
        </g>

        {/* Big Round Chubby-Cheeked Kid Head */}
        <path
          d="M 66 50 C 66 18 83 10 110 10 C 137 10 154 18 154 50 C 154 74 146 95 132 103 C 120 108 100 108 88 103 C 74 95 66 74 66 50 Z"
          fill={`url(#wkSkinBase-${idSuffix})`}
          filter={`url(#wkSoftShadow-${idSuffix})`}
        />
        <path
          d="M 66 50 C 66 18 83 10 110 10 C 137 10 154 18 154 50 C 154 74 146 95 132 103 C 120 108 100 108 88 103 C 74 95 66 74 66 50 Z"
          fill={`url(#wkSkin-${idSuffix})`}
        />

        {/* Soft Rosy-Peach Cheek Blush & Forehead Highlight */}
        <ellipse cx="110" cy="34" rx="16" ry="7.5" fill="rgba(255,244,234,0.18)" />
        <ellipse cx="81" cy="71" rx="10.5" ry="6.5" fill="#E86A58" opacity="0.34" />
        <ellipse cx="139" cy="71" rx="10.5" ry="6.5" fill="#E86A58" opacity="0.34" />

        {/* =================================================================
            6. HUGE SPARKLY ANIME / POP-MART KID EYES & CHUNKY PILL BROWS
           ================================================================= */}
        {/* Left Eye */}
        <g clipPath={`url(#wkEyeClipL-${idSuffix})`}>
          <ellipse cx="90.5" cy="55" rx="12.5" ry="13.5" fill="#FFFFFF" />
          <circle cx="91.5" cy="56" r="8.4" fill="#4A2511" />
          <circle cx="91.5" cy="59.5" r="5.6" fill="#8C4B24" opacity="0.55" />
          <circle cx="91.5" cy="56" r="4.3" fill="#090403" />
          <circle cx="87.8" cy="51.8" r="3.0" fill="#FFFFFF" />
          <circle cx="95.0" cy="59.8" r="1.2" fill="#FFFFFF" opacity="0.92" />
        </g>
        <path
          d="M 78.2 52.5 Q 90.5 40.5 102.8 52.5"
          fill="none"
          stroke="#1A0E08"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Right Eye */}
        <g clipPath={`url(#wkEyeClipR-${idSuffix})`}>
          <ellipse cx="129.5" cy="55" rx="12.5" ry="13.5" fill="#FFFFFF" />
          <circle cx="128.5" cy="56" r="8.4" fill="#4A2511" />
          <circle cx="128.5" cy="59.5" r="5.6" fill="#8C4B24" opacity="0.55" />
          <circle cx="128.5" cy="56" r="4.3" fill="#090403" />
          <circle cx="124.8" cy="51.8" r="3.0" fill="#FFFFFF" />
          <circle cx="132.0" cy="59.8" r="1.2" fill="#FFFFFF" opacity="0.92" />
        </g>
        <path
          d="M 117.2 52.5 Q 129.5 40.5 141.8 52.5"
          fill="none"
          stroke="#1A0E08"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Chunky Rounded-Pill Kid Eyebrows */}
        <path
          d="M 79 38.5 Q 90.5 33.5 101 37.5"
          fill="none"
          stroke={`url(#wkHair-${idSuffix})`}
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M 141 38.5 Q 129.5 33.5 119 37.5"
          fill="none"
          stroke={`url(#wkHair-${idSuffix})`}
          strokeWidth="5.2"
          strokeLinecap="round"
        />

        {/* =================================================================
            7. TINY SOFT ROUNDED BUTTON NOSE
           ================================================================= */}
        <ellipse
          cx="110"
          cy="68"
          rx="4.4"
          ry="3.2"
          fill={skinColor}
          filter={`url(#wkSoftShadow-${idSuffix})`}
        />
        <ellipse cx="110" cy="67.5" rx="3.4" ry="2.2" fill="#E86A58" opacity="0.22" />
        <ellipse cx="109.2" cy="66.8" rx="1.6" ry="0.9" fill="rgba(255,244,234,0.45)" />

        {/* =================================================================
            8. WIDE JOYFUL OPEN D-SHAPED KID SMILE & OPTIONAL GRILLZ / TATTOOS
           ================================================================= */}
        {hasTattoos && (
          <g stroke="#0F172A" fill="#0F172A" opacity="0.72" strokeLinecap="round">
            <path d="M 80 65 L 82.5 68.5 L 79.5 69.5 L 82 73" fill="none" strokeWidth="1.4" />
            <polygon points="140,65 141.4,67.5 144,68.8 141.4,70 140,72.5 138.6,70 136,68.8 138.6,67.5" />
          </g>
        )}

        {hasDiamondGrillz ? (
          <g>
            <path
              d="M 94 79 Q 110 81 126 79 C 125 93 95 93 94 79 Z"
              fill="#3A0C0E"
            />
            {[-10.5, -7.0, -3.5, 0, 3.5, 7.0].map((dx, i) => (
              <g key={i}>
                <rect
                  x={110 + dx}
                  y="79.5"
                  width="3.2"
                  height="5.2"
                  rx="0.8"
                  fill={`url(#wkSilverTooth-${idSuffix})`}
                  stroke="#334155"
                  strokeWidth="0.45"
                />
                {i >= 1 && i <= 4 && (
                  <circle cx={111.6 + dx} cy="82.0" r="0.7" fill="#FFFFFF" />
                )}
              </g>
            ))}
            <ellipse cx="110" cy="89" rx="8.8" ry="3.2" fill="#E46B7A" />
          </g>
        ) : (
          <g>
            {/* Dark Maroon Open Smile Cavity */}
            <path
              d="M 94 79 Q 110 81 126 79 C 125 93.5 95 93.5 94 79 Z"
              fill="#3A0C0E"
            />
            {/* Clean White Upper Teeth Strip */}
            <path
              d="M 95.5 79.4 Q 110 81.2 124.5 79.4 Q 123.5 83.6 110 84.0 Q 96.5 83.6 95.5 79.4 Z"
              fill="#FFFFFF"
            />
            {/* Cute Rosy-Pink Tongue */}
            <ellipse cx="110" cy="88.8" rx="9.2" ry="3.4" fill="#E46B7A" />
            <ellipse cx="110" cy="87.8" rx="5.6" ry="1.4" fill="#F694A4" />
          </g>
        )}

        {/* =================================================================
            9. CHUNKY STYLIZED KID HAIRSTYLES (NO ADULT FACIAL HAIR)
           ================================================================= */}
        {resolvedHair === 'short_curls_fade' && (
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 67 38 C 67 16 84 6 110 6 C 136 6 153 16 153 38 C 141 26 126 23 110 23 C 94 23 79 26 67 38 Z" />
            <circle cx="80" cy="18" r="8.5" />
            <circle cx="94" cy="13" r="9.5" />
            <circle cx="110" cy="11" r="10" />
            <circle cx="126" cy="13" r="9.5" />
            <circle cx="140" cy="18" r="8.5" />
            <circle cx="72" cy="27" r="7" />
            <circle cx="148" cy="27" r="7" />
          </g>
        )}

        {resolvedHair === 'cornrows' && (
          <g fill="none" stroke={`url(#wkHair-${idSuffix})`} strokeLinecap="round">
            <path d="M 70 35 Q 76 12 90 10" strokeWidth="6.0" />
            <path d="M 83 29 Q 89 8 101 8" strokeWidth="6.4" />
            <path d="M 99 26 Q 104 7 110 7" strokeWidth="6.4" />
            <path d="M 121 26 Q 116 7 110 7" strokeWidth="6.4" />
            <path d="M 137 29 Q 131 8 119 8" strokeWidth="6.4" />
            <path d="M 150 35 Q 144 12 130 10" strokeWidth="6.0" />
          </g>
        )}

        {/* Sunglasses Option */}
        {hasSunglasses && (
          <g>
            <path d="M 67 52 L 77 52 M 143 52 L 153 52" stroke="#0B0B0D" strokeWidth="3.0" strokeLinecap="round" />
            <path d="M 105.5 51.5 Q 110 49 114.5 51.5" fill="none" stroke="#0B0B0D" strokeWidth="3.2" strokeLinecap="round" />
            <rect x="76" y="43" width="30" height="21" rx="6" fill="#09090B" stroke="#18181B" strokeWidth="1.4" />
            <rect x="114" y="43" width="30" height="21" rx="6" fill="#09090B" stroke="#18181B" strokeWidth="1.4" />
            <path d="M 81 46 L 88 46 L 83 60 L 79 60 Z" fill="rgba(255,255,255,0.22)" />
            <path d="M 119 46 L 126 46 L 121 60 L 117 60 Z" fill="rgba(255,255,255,0.22)" />
          </g>
        )}

        {resolvedHair === 'dreadlocks' && (
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 68 36 C 71 15 86 7 110 7 C 134 7 149 15 152 36 C 140 25 126 22 110 22 C 94 22 80 25 68 36 Z" />
            <path d="M 71 25 Q 58 54 58 88 Q 63 92 68 86 Q 69 56 79 30 Z" />
            <path d="M 149 25 Q 162 54 162 88 Q 157 92 152 86 Q 151 56 141 30 Z" />
            <rect x="59" y="68" width="7.5" height="3.6" rx="1.2" fill="#F5C445" />
            <rect x="153.5" y="68" width="7.5" height="3.6" rx="1.2" fill="#F5C445" />
          </g>
        )}

        {resolvedHair === 'afro_fade' && (
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 67 36 C 64 12 82 2 110 2 C 138 2 156 12 153 36 Q 110 23 67 36 Z" />
            <circle cx="84" cy="11" r="10" />
            <circle cx="110" cy="8" r="11" />
            <circle cx="136" cy="11" r="10" />
          </g>
        )}

        {resolvedHair === 'waves_fade' && (
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 66 39 C 67 16 84 9 110 9 C 136 9 153 16 154 39 C 143 28 128 24 110 24 C 92 24 77 28 66 39 Z" />
            {/* Chunky swept kid bangs matching reference */}
            <path d="M 74 26 Q 82 40 90 30 Q 98 42 112 29 Q 124 41 134 29 Q 142 38 148 25 Q 110 16 74 26 Z" />
          </g>
        )}
      </g>
    </svg>
  );
}

interface TournamentSplashScreenProps {
  barFillRef: React.RefObject<HTMLDivElement | null>;
  kbTextRef: React.RefObject<HTMLSpanElement | null>;
  statusTextRef: React.RefObject<HTMLSpanElement | null>;
  isFadingOut: boolean;
}

/**
 * Wonkyendi 3D Startup Splash & Smooth Loader:
 * - Transparent over the right side so the LIVE 3D WebGL human characters stand in full 3D
 *   on top of the dark-black-shadow-covered distant 3D park & pitch!
 * - Also showcases the 3D human squad portraits and a human footballer runner on the loading bar.
 */
export function TournamentSplashScreen({
  barFillRef,
  kbTextRef,
  statusTextRef,
  isFadingOut,
}: TournamentSplashScreenProps) {
  return (
    <div
      style={{
        background:
          'linear-gradient(90deg, rgba(10, 9, 8, 0.9) 0%, rgba(14, 13, 12, 0.75) 40%, rgba(14, 13, 12, 0.14) 64%, rgba(14, 13, 12, 0.0) 100%)',
      }}
      className={`fixed inset-0 z-50 w-full h-full overflow-hidden select-none flex items-center justify-between px-6 sm:px-12 md:px-16 py-6 pointer-events-auto transition-opacity duration-500 ease-out ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Top-Left Geometric Pitch Lines in Warm Champagne Gold */}
      <svg
        viewBox="0 0 600 600"
        className="absolute -top-24 -left-24 w-[500px] h-[500px] opacity-[0.05] pointer-events-none"
        aria-hidden="true"
      >
        <path
          d="M 0 180 L 600 320 M 140 0 L 360 600 M 480 0 L 120 600 M 0 420 L 600 120"
          stroke="#F5D08A"
          strokeWidth="24"
        />
      </svg>

      {/* Top-Right Subtle Stadium Frame Ribbons in Exact Game Colors (Gold, Green, Red) */}
      <svg
        viewBox="0 0 500 360"
        className="absolute top-0 right-0 w-[48%] h-[58%] opacity-75 pointer-events-none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wkFlagWaveRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A8383B" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#181715" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="wkFlagWaveGreen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2E6B47" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#181715" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path
          d="M 180 0 Q 300 60 440 20 L 500 170 Q 340 195 210 110 Z"
          fill="url(#wkFlagWaveRed)"
        />
        <path
          d="M 240 40 Q 360 100 485 55 L 500 260 Q 350 245 240 160 Z"
          fill="url(#wkFlagWaveGreen)"
        />
        <polygon
          points="430,12 500,45 500,310 400,255"
          fill="none"
          stroke="#2E6B47"
          strokeWidth="10"
          opacity="0.65"
        />
        <polygon
          points="455,35 500,60 500,285 430,238"
          fill="none"
          stroke="#F5D08A"
          strokeWidth="4"
          opacity="0.6"
        />
      </svg>

      {/* Bottom-Right Iconic Diagonal Ribbons in EXACT Wonkyendi Game Kit Colors */}
      <svg
        viewBox="0 0 360 220"
        className="absolute bottom-0 right-0 w-60 sm:w-84 h-32 sm:h-44 pointer-events-none z-30"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polygon points="360,45 360,98 165,220 98,220" fill="#E5B842" />
        <polygon points="360,88 360,142 215,220 150,220" fill="#2E6B47" />
        <polygon points="360,128 360,185 268,220 200,220" fill="#A8383B" />
        <polygon points="360,172 360,220 360,220 258,220" fill="#F5D08A" />
      </svg>

      {/* =====================================================================
          LEFT COLUMN: WONKYENDI BRAND LOCKUP + 3D HUMAN SQUAD + LOADING BAR
         ===================================================================== */}
      <div className="relative z-20 w-full sm:w-[48%] max-w-xl flex flex-col justify-center gap-5">
        {/* 1. Dual Crest Lockup in Exact Wonkyendi Game Identity */}
        <div className="flex items-center gap-4 sm:gap-5">
          {/* Left Brand Lockup */}
          <div className="flex items-center gap-3">
            <img
              src="/wonkyendi-icon.svg"
              alt="Wonkyendi"
              referrerPolicy="no-referrer"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover border border-[#F5D08A]/60 shadow-xl shrink-0"
            />
            <div className="flex flex-col">
              <span className="wonkyendi-3d-letter text-2xl sm:text-3xl tracking-wider leading-none">
                WONKYENDI
              </span>
              <span className="text-[10px] sm:text-[11px] font-mono-num font-bold uppercase tracking-widest text-[#F5D08A] mt-1">
                GHANA 5v5 ARENA
              </span>
            </div>
          </div>

          {/* Vertical Divider Line */}
          <div className="h-11 w-px bg-[#F5D08A]/30 shrink-0" />

          {/* Right Tournament Crest & Title */}
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full p-0.5 bg-gradient-to-tr from-[#A8383B] via-[#E5B842] to-[#2E6B47] shadow-lg flex items-center justify-center shrink-0">
              <div className="w-full h-full rounded-full bg-[#181715] flex items-center justify-center">
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 text-[#F5D08A]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                  <path d="M4 22h16" />
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                  <path
                    d="M18 2H6v7a6 6 0 0 0 12 0V2Z"
                    fill="currentColor"
                    fillOpacity="0.25"
                  />
                </svg>
              </div>
            </div>

            <div className="flex flex-col">
              <span className="text-[9px] font-mono-num uppercase tracking-widest text-stone-300">
                CHAMPIONS
              </span>
              <span className="text-sm sm:text-base font-display font-black uppercase tracking-wide text-white leading-tight">
                WONKYENDI CUP
              </span>
              <span className="text-[9px] font-mono-num uppercase tracking-widest text-[#F5D08A]">
                ACCRA · KUMASI
              </span>
            </div>
          </div>
        </div>

        {/* 2. 3D Human Squad Showcase Strip (Featuring the 4 Sculpted Human Archetypes in In-Game Jerseys) */}
        <div className="w-full max-w-md flex items-center gap-2.5 bg-white/[0.04] border border-white/10 rounded-2xl p-2.5 backdrop-blur-md">
          <div className="flex -space-x-2 shrink-0">
            <div className="w-12 h-13 rounded-xl bg-stone-900/90 border border-[#F5D08A]/50 p-0.5 shadow-md overflow-hidden">
              <WonkyendiGameCharacterSvg
                idSuffix="splash-kudus"
                number={10}
                kitPrimary="#2E6B47"
                collarColor="#F5D08A"
                skinColor="#C68655"
                hairStyle="short_curls_fade"
                facialHair="goatee"
              />
            </div>
            <div className="w-12 h-13 rounded-xl bg-stone-900/90 border border-red-400/50 p-0.5 shadow-md overflow-hidden">
              <WonkyendiGameCharacterSvg
                idSuffix="splash-fty"
                number={23}
                kitPrimary="#15803D"
                kitId="fty_free_the_youth"
                skinColor="#BA7A4A"
                hairStyle="dreadlocks"
                facialHair="beard"
                hasSunglasses={true}
                hasDiamondGrillz={true}
                hasTattoos={true}
                showGhanaStripe={false}
              />
            </div>
            <div className="w-12 h-13 rounded-xl bg-stone-900/90 border border-amber-300/50 p-0.5 shadow-md overflow-hidden">
              <WonkyendiGameCharacterSvg
                idSuffix="splash-gk"
                number={1}
                kitPrimary="#E5B842"
                collarColor="#1C1917"
                numberColor="#1C1917"
                skinColor="#B87647"
                hairStyle="cornrows"
                facialHair="goatee"
                isKeeper={true}
              />
            </div>
            <div className="w-12 h-13 rounded-xl bg-stone-900/90 border border-stone-400/40 p-0.5 shadow-md overflow-hidden">
              <WonkyendiGameCharacterSvg
                idSuffix="splash-kumasi"
                number={7}
                kitPrimary="#A8383B"
                collarColor="#F5C445"
                skinColor="#D19466"
                hairStyle="short_curls_fade"
                facialHair="clean"
              />
            </div>
          </div>

          <div className="flex flex-col min-w-0 pl-1">
            <span className="text-[10px] font-mono-num font-bold uppercase tracking-widest text-[#F5D08A]">
              REAL-TIME 3D HUMAN SQUADS
            </span>
            <span className="text-xs font-sans text-stone-200 truncate">
              Accra Stars &amp; Kumasi United · FTY &amp; Classic Kits
            </span>
          </div>
        </div>

        {/* 3. Smooth 60FPS KB Counter + Human Footballer Loading Bar */}
        <div className="w-full max-w-md">
          <div className="flex items-baseline justify-between mb-1.5">
            <span
              ref={kbTextRef}
              className="text-xs sm:text-sm font-mono-num font-bold text-[#F5D08A] tracking-wide"
            >
              12 KB / 248 KB
            </span>
            <span className="text-[10px] font-mono-num uppercase tracking-widest text-emerald-300/90">
              3D ENGINE READY
            </span>
          </div>

          {/* High-Contrast Accra Turf Green & Champagne Gold Progress Bar with Human Star Badge */}
          <div className="relative w-full h-3.5 bg-white/12 rounded-full overflow-hidden border border-white/15 p-0.5">
            <div
              ref={barFillRef}
              className="relative h-full bg-gradient-to-r from-[#2E6B47] via-[#34D399] to-[#F5D08A] will-change-[width] rounded-full transition-none flex items-center justify-end pr-0.5"
              style={{ width: '5%' }}
            >
              <span className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#fff]" />
            </div>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-[#2E6B47]/40 border border-[#F5D08A]/60 overflow-hidden shrink-0">
              <WonkyendiGameCharacterSvg
                idSuffix="bar-runner"
                number={10}
                kitPrimary="#2E6B47"
                collarColor="#F5D08A"
                skinColor="#C68655"
                hairStyle="short_curls_fade"
                facialHair="goatee"
              />
            </div>
            <span
              ref={statusTextRef}
              className="text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-white"
            >
              WARMING UP.....
            </span>
          </div>
        </div>

        {/* 4. Concise Game Footer in Warm Stone & Gold */}
        <div className="w-full max-w-md text-[10px] sm:text-[11px] text-stone-300/90 leading-snug space-y-1 font-sans">
          <p>
            5v5 Ghanaian street and stadium football. Compete in the Wonkyendi
            Cup or play live 1v1 with a friend across devices.
          </p>
          <p className="text-[#F5D08A] font-medium">
            © Wonkyendi Football, 2026.
          </p>
        </div>
      </div>

      {/* RIGHT COLUMN IS 100% OPEN TRANSPARENT STAGE:
          Reveals the live 3D WebGL human game characters standing in front of the
          dark-black-shadow-covered distant 3D park & pitch! */}
      <div className="hidden sm:block w-[52%] h-full pointer-events-none" />
    </div>
  );
}
