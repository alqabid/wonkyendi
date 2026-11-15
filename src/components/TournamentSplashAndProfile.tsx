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

        {/* 3D Sculpted Dark Hair & Curl Volume Gradient */}
        <radialGradient id={`wkHair-${idSuffix}`} cx="38%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#382C26" />
          <stop offset="48%" stopColor="#1D1613" />
          <stop offset="100%" stopColor="#0C0908" />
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

        {/* Eye Clip Paths so Sclera & Iris sit naturally inside the eye socket */}
        <clipPath id={`wkEyeClipL-${idSuffix}`}>
          <ellipse cx="94.5" cy="57.5" rx="9" ry="6.6" />
        </clipPath>
        <clipPath id={`wkEyeClipR-${idSuffix}`}>
          <ellipse cx="125.5" cy="57.5" rx="9" ry="6.6" />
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
            4. MUSCULAR HUMAN NECK & COLLAR
           ================================================================= */}
        <path
          d="M 94 90 L 126 90 L 129 119 C 120 128 100 128 91 119 Z"
          fill={`url(#wkSkinBase-${idSuffix})`}
        />
        <path
          d="M 94 90 L 126 90 L 129 119 C 120 128 100 128 91 119 Z"
          fill={`url(#wkSkin-${idSuffix})`}
        />
        {/* Soft 3D Ambient Occlusion Shadow Cast by Chin onto Neck */}
        <path
          d="M 94 94 Q 110 111 126 94 L 127 107 Q 110 119 93 107 Z"
          fill="#1F0E06"
          opacity="0.42"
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
            5. SMOOTH, LINELESS 3D SCULPTED HUMAN HEAD & EARS
               (Matching Reference Images 1-4: rounded cranium, tapered jawline,
                warm-blushed ears, zero harsh comic outlines)
           ================================================================= */}
        {/* Left & Right Sculpted 3D Human Ears */}
        <g filter={`url(#wkSoftShadow-${idSuffix})`}>
          <ellipse
            cx="66.5"
            cy="63"
            rx="8.5"
            ry="13"
            transform="rotate(-8 66.5 63)"
            fill={`url(#wkSkinBase-${idSuffix})`}
          />
          <ellipse
            cx="66.5"
            cy="63"
            rx="8.5"
            ry="13"
            transform="rotate(-8 66.5 63)"
            fill={`url(#wkSkin-${idSuffix})`}
          />
          <ellipse
            cx="67.5"
            cy="63.5"
            rx="4.6"
            ry="7.8"
            transform="rotate(-8 67.5 63.5)"
            fill={`url(#wkNose-${idSuffix})`}
            opacity="0.72"
          />

          <ellipse
            cx="153.5"
            cy="63"
            rx="8.5"
            ry="13"
            transform="rotate(8 153.5 63)"
            fill={`url(#wkSkinBase-${idSuffix})`}
          />
          <ellipse
            cx="153.5"
            cy="63"
            rx="8.5"
            ry="13"
            transform="rotate(8 153.5 63)"
            fill={`url(#wkSkin-${idSuffix})`}
          />
          <ellipse
            cx="152.5"
            cy="63.5"
            rx="4.6"
            ry="7.8"
            transform="rotate(8 152.5 63.5)"
            fill={`url(#wkNose-${idSuffix})`}
            opacity="0.72"
          />
        </g>

        {/* Anatomically Proportioned Adult Human Head with Cheekbone, Gonial Jaw & Chiseled Chin */}
        <path
          d="M 74 48 C 74 22 89 14 110 14 C 131 14 146 22 146 48 C 146 61 144 74 139 85 C 132 97 121 106 110 106 C 99 106 88 97 81 85 C 76 74 74 61 74 48 Z"
          fill={`url(#wkSkinBase-${idSuffix})`}
          filter={`url(#wkSoftShadow-${idSuffix})`}
        />
        <path
          d="M 74 48 C 74 22 89 14 110 14 C 131 14 146 22 146 48 C 146 61 144 74 139 85 C 132 97 121 106 110 106 C 99 106 88 97 81 85 C 76 74 74 61 74 48 Z"
          fill={`url(#wkSkin-${idSuffix})`}
        />

        {/* Temple Taper-Fade & Subtle Sub-Malar Cheek Contour */}
        <path
          d="M 74.5 47 C 74.5 26 89 15 110 15 C 131 15 145.5 26 145.5 47 C 141 34 129 29 110 29 C 91 29 79 34 74.5 47 Z"
          fill="#16110E"
          opacity="0.34"
        />
        <path
          d="M 80 65 Q 84 79 92 86 M 140 65 Q 136 79 128 86"
          fill="none"
          stroke="#2A1208"
          strokeWidth="3.2"
          opacity="0.16"
          strokeLinecap="round"
        />

        {/* Subtle T-zone & Cheekbone Specular Highlights */}
        <ellipse cx="110" cy="40" rx="14" ry="7" fill="rgba(255,236,214,0.14)" />
        <ellipse cx="87" cy="66" rx="7" ry="3.8" fill="#E2A47E" opacity="0.16" />
        <ellipse cx="133" cy="66" rx="7" ry="3.8" fill="#E2A47E" opacity="0.16" />

        {/* =================================================================
            6. REALISTIC ALMOND HUMAN EYES & FEATHERED EYEBROWS
           ================================================================= */}
        {/* Deep Orbital Socket Shading */}
        <ellipse cx="95" cy="56.5" rx="9.8" ry="6.2" fill="#251006" opacity="0.34" />
        <ellipse cx="125" cy="56.5" rx="9.8" ry="6.2" fill="#251006" opacity="0.34" />

        {/* Left Eye (Almond aperture, warm ivory sclera, dark umber iris fibers) */}
        <g clipPath={`url(#wkEyeClipL-${idSuffix})`}>
          <ellipse cx="95" cy="56.8" rx="8.2" ry="5.0" fill="#ECE6E0" />
          <ellipse cx="95" cy="53" rx="8.8" ry="3.2" fill="#9CA3AF" opacity="0.48" />
          <circle cx="95.4" cy="56.8" r="4.1" fill="#3B2112" />
          <circle cx="95.4" cy="56.8" r="2.2" fill="#060403" />
          <circle cx="96.8" cy="55.4" r="1.2" fill="#FFFFFF" opacity="0.9" />
          <path
            d="M 85 50 L 105 50 L 105 55.6 Q 95 53.6 85 55.6 Z"
            fill={`url(#wkLid-${idSuffix})`}
          />
          <path
            d="M 86 55.6 Q 95 53.5 104 55.8"
            fill="none"
            stroke="#160C07"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M 86.5 51.8 Q 95 49.2 103.5 51.8"
          fill="none"
          stroke="#30160A"
          strokeWidth="1.0"
          opacity="0.52"
          strokeLinecap="round"
        />

        {/* Right Eye */}
        <g clipPath={`url(#wkEyeClipR-${idSuffix})`}>
          <ellipse cx="125" cy="56.8" rx="8.2" ry="5.0" fill="#ECE6E0" />
          <ellipse cx="125" cy="53" rx="8.8" ry="3.2" fill="#9CA3AF" opacity="0.48" />
          <circle cx="124.6" cy="56.8" r="4.1" fill="#3B2112" />
          <circle cx="124.6" cy="56.8" r="2.2" fill="#060403" />
          <circle cx="126.1" cy="55.4" r="1.2" fill="#FFFFFF" opacity="0.9" />
          <path
            d="M 115 50 L 135 50 L 135 55.6 Q 125 53.6 115 55.6 Z"
            fill={`url(#wkLid-${idSuffix})`}
          />
          <path
            d="M 116 55.8 Q 125 53.5 134 55.6"
            fill="none"
            stroke="#160C07"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M 116.5 51.8 Q 125 49.2 133.5 51.8"
          fill="none"
          stroke="#30160A"
          strokeWidth="1.0"
          opacity="0.52"
          strokeLinecap="round"
        />

        {/* Feathered Athletic Eyebrows */}
        <path
          d="M 84.5 47.4 Q 94.5 44.5 103.5 46.8"
          fill="none"
          stroke={`url(#wkHair-${idSuffix})`}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M 135.5 47.4 Q 125.5 44.5 116.5 46.8"
          fill="none"
          stroke={`url(#wkHair-${idSuffix})`}
          strokeWidth="3.6"
          strokeLinecap="round"
        />

        {/* =================================================================
            7. ANATOMICAL DORSAL NOSE BRIDGE, ALAR WINGS & NOSTRILS
           ================================================================= */}
        {/* Under-nose Columella Shadow */}
        <ellipse cx="110" cy="73.2" rx="7.6" ry="2.8" fill="#240F07" opacity="0.44" />
        {/* Lateral Nasal Bridge Shadows */}
        <path
          d="M 106.5 54 Q 105.5 62.5 103 68 M 113.5 54 Q 114.5 62.5 117 68"
          fill="none"
          stroke="#2E150A"
          strokeWidth="1.8"
          opacity="0.34"
          strokeLinecap="round"
        />
        {/* Sculpted Alar Base & Bridge Highlight */}
        <path
          d="M 110 54.5 C 107.6 54.5 106.5 62 103.8 66.8 C 102.4 69 103.6 71.8 106.2 71.8 C 107.8 71.8 108.8 72.6 110 72.6 C 111.2 72.6 112.2 71.8 113.8 71.8 C 116.4 71.8 117.6 69 116.2 66.8 C 113.5 62 112.4 54.5 110 54.5 Z"
          fill={`url(#wkSkinBase-${idSuffix})`}
          opacity="0.88"
        />
        <ellipse cx="105.6" cy="71.2" rx="2.0" ry="1.0" fill="#1D0A04" opacity="0.65" />
        <ellipse cx="114.4" cy="71.2" rx="2.0" ry="1.0" fill="#1D0A04" opacity="0.65" />
        <path
          d="M 110 55.5 L 110 66.5"
          fill="none"
          stroke="rgba(255,232,210,0.28)"
          strokeWidth="2.0"
          strokeLinecap="round"
        />
        {/* Philtrum Dimple */}
        <path
          d="M 110 74.5 L 110 80.5"
          fill="none"
          stroke="#261007"
          strokeWidth="2.2"
          opacity="0.22"
          strokeLinecap="round"
        />

        {/* =================================================================
            8. CUPID'S BOW LIPS, SILVER/DIAMOND GRILLZ & DERMAL INK
           ================================================================= */}
        {hasTattoos && (
          <g stroke="#0F172A" fill="#0F172A" opacity="0.72" strokeLinecap="round">
            <path d="M 85 65 L 87.5 68.5 L 84.5 69.5 L 87 73" fill="none" strokeWidth="1.4" />
            <polygon points="134,65 135.4,67.5 138,68.8 135.4,70 134,72.5 132.6,70 130,68.8 132.6,67.5" />
          </g>
        )}

        {hasDiamondGrillz ? (
          <g>
            {/* Upper & Lower Lips parted for confident diamond grillz grin */}
            <path
              d="M 97.5 83.2 Q 104 79.4 110 81.2 Q 116 79.4 122.5 83.2 Q 116.5 81.8 110 82.0 Q 103.5 81.8 97.5 83.2 Z"
              fill="#58281E"
            />
            <path
              d="M 98.5 85.2 Q 110 92.8 121.5 85.2 Q 115.5 88.2 110 88.4 Q 104.5 88.2 98.5 85.2 Z"
              fill="#7F3F33"
            />
            <ellipse cx="110" cy="84.7" rx="11.2" ry="3.2" fill="#140605" />
            {/* Iced-out Chrome / Silver Grillz Tooth Row + Diamond Sparkles */}
            {[-8.4, -5.6, -2.8, 0, 2.8, 5.6].map((dx, i) => (
              <g key={i}>
                <rect
                  x={110 + dx}
                  y="82.2"
                  width="2.5"
                  height="4.6"
                  rx="0.6"
                  fill={`url(#wkSilverTooth-${idSuffix})`}
                  stroke="#334155"
                  strokeWidth="0.45"
                />
                {i >= 1 && i <= 4 && (
                  <circle cx={111.25 + dx} cy="84.3" r="0.65" fill="#FFFFFF" />
                )}
              </g>
            ))}
            <path d="M 106 81.6 L 106 84.8 M 104.4 83.2 L 107.6 83.2" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" />
            <path d="M 115 83.5 L 115 86.3 M 113.6 84.9 L 116.4 84.9" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <path
              d="M 99.5 83.8 Q 104.8 80.8 110 82.2 Q 115.2 80.8 120.5 83.8 Q 115.5 85.4 110 85.4 Q 104.5 85.4 99.5 83.8 Z"
              fill="#58281E"
            />
            <path
              d="M 100.5 84.4 Q 110 90.4 119.5 84.4 Q 114.8 86.2 110 86.2 Q 105.2 86.2 100.5 84.4 Z"
              fill="#7F3F33"
            />
            <ellipse cx="110" cy="87.2" rx="4.2" ry="1.0" fill="rgba(255,224,205,0.22)" />
            <path
              d="M 99.8 84.1 Q 110 85.4 120.2 84.1"
              fill="none"
              stroke="#200C06"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Facial Hair Variants */}
        {(resolvedFacial === 'goatee' ||
          resolvedFacial === 'mustache' ||
          resolvedFacial === 'beard') && (
          <g>
            <path
              d="M 97.5 82.4 Q 103.5 77.6 110 79.2 Q 116.5 77.6 122.5 82.4"
              fill="none"
              stroke={`url(#wkHair-${idSuffix})`}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <ellipse cx="110" cy="91.2" rx="2.4" ry="1.7" fill={`url(#wkHair-${idSuffix})`} />
          </g>
        )}

        {resolvedFacial === 'goatee' && (
          <path
            d="M 99 94.5 Q 103 101 110 101.5 Q 117 101 121 94.5 Q 119 105.5 110 106 Q 101 105.5 99 94.5 Z"
            fill={`url(#wkHair-${idSuffix})`}
          />
        )}

        {resolvedFacial === 'beard' && (
          <path
            d="M 75.5 60 C 77.5 79 88 96 110 97 C 132 96 142.5 79 144.5 60 C 143.5 83.5 133 105.5 110 106.5 C 87 105.5 76.5 83.5 75.5 60 Z"
            fill={`url(#wkHair-${idSuffix})`}
          />
        )}

        {/* =================================================================
            9. 5 TEXTURED NON-BUBBLE HAIRSTYLES
           ================================================================= */}
        {resolvedHair === 'short_curls_fade' && (
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 75 36 C 76 17 91 9 110 9 C 129 9 144 17 145 36 C 134 26 123 24 110 24 C 97 24 86 26 75 36 Z" />
            <path
              d="M 84 21 Q 90 15 97 19 Q 104 13 110 17 Q 116 13 123 19 Q 130 15 136 21"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        )}

        {resolvedHair === 'cornrows' && (
          <g fill="none" stroke={`url(#wkHair-${idSuffix})`} strokeLinecap="round">
            <path d="M 78 33 Q 83 14 94 12" strokeWidth="5.2" />
            <path d="M 88 28 Q 93 10 103 10" strokeWidth="5.8" />
            <path d="M 102 26 Q 106 9 110 9" strokeWidth="5.8" />
            <path d="M 118 26 Q 114 9 110 9" strokeWidth="5.8" />
            <path d="M 132 28 Q 127 10 117 10" strokeWidth="5.8" />
            <path d="M 142 33 Q 137 14 126 12" strokeWidth="5.2" />
          </g>
        )}

        {/* Pixar-Style Glossy Black Sunglasses */}
        {hasSunglasses && (
          <g>
            {/* Temple arms */}
            <path d="M 74 54.5 L 82 54.5 M 138 54.5 L 146 54.5" stroke="#0B0B0D" strokeWidth="2.8" strokeLinecap="round" />
            {/* Nose bridge */}
            <path d="M 106.5 53.8 Q 110 51.8 113.5 53.8" fill="none" stroke="#0B0B0D" strokeWidth="3.0" strokeLinecap="round" />
            {/* Left & Right Glossy Black Frames + Polarized Dark Lenses */}
            <rect x="80.5" y="49.5" width="26.5" height="15.5" rx="4.5" fill="#09090B" stroke="#18181B" strokeWidth="1.3" />
            <rect x="113" y="49.5" width="26.5" height="15.5" rx="4.5" fill="#09090B" stroke="#18181B" strokeWidth="1.3" />
            <path d="M 85 52 L 91 52 L 86.5 62 L 83 62 Z" fill="rgba(255,255,255,0.22)" />
            <path d="M 117.5 52 L 123.5 52 L 119 62 L 115.5 62 Z" fill="rgba(255,255,255,0.22)" />
          </g>
        )}

        {resolvedHair === 'dreadlocks' && (
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 76 34 C 79 16 92 10 110 10 C 128 10 141 16 144 34 C 133 25 122 23 110 23 C 98 23 87 25 76 34 Z" />
            {/* Front temple/cheek framing dreadlocks + gold loc cuffs */}
            <path d="M 79 25 Q 67 52 67 86 Q 71 89 75 84 Q 76 55 85 30 Z" />
            <path d="M 141 25 Q 153 52 153 86 Q 149 89 145 84 Q 144 55 135 30 Z" />
            <rect x="67.5" y="68" width="6.5" height="3.2" rx="1" fill="#F5C445" />
            <rect x="146" y="68" width="6.5" height="3.2" rx="1" fill="#F5C445" />
            <path d="M 84 18 Q 95 12 106 16" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 114 16 Q 125 12 136 18" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}

        {resolvedHair === 'afro_fade' && (
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 75 35 L 78 13 Q 110 5 142 13 L 145 35 Q 110 24 75 35 Z" />
            <path
              d="M 84 17 Q 95 12 110 14 Q 125 12 136 17"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        )}

        {resolvedHair === 'waves_fade' && (
          <g>
            <path
              d="M 74 37 C 75 18 90 13 110 13 C 130 13 145 18 146 37 C 135 27 123 25 110 25 C 97 25 85 27 74 37 Z"
              fill={`url(#wkHair-${idSuffix})`}
            />
            <path
              d="M 85 19 Q 110 14 135 19 M 82 25 Q 110 20 138 25"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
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
