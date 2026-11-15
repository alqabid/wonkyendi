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
  className = 'w-full h-full',
}: WonkyendiCharacterPortraitProps) {
  const numVal = typeof number === 'number' ? number : parseInt(String(number), 10) || 10;
  const resolvedHair: HumanHairStyle =
    hairStyle || FALLBACK_HAIRSTYLES[Math.abs(numVal) % FALLBACK_HAIRSTYLES.length];
  const resolvedFacial: HumanFacialHair =
    facialHair || FALLBACK_FACIAL_HAIR[Math.abs(numVal) % FALLBACK_FACIAL_HAIR.length];
  const resolvedKeeper = isKeeper ?? numVal === 1;
  const isFtyKit = kitId === 'fty_free_the_youth';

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

        {/* Eye Clip Paths so Sclera & Iris sit naturally inside the eye socket */}
        <clipPath id={`wkEyeClipL-${idSuffix}`}>
          <ellipse cx="94.5" cy="57.5" rx="9" ry="6.6" />
        </clipPath>
        <clipPath id={`wkEyeClipR-${idSuffix}`}>
          <ellipse cx="125.5" cy="57.5" rx="9" ry="6.6" />
        </clipPath>
        {/* Clip Path for anatomical human torso so jersey stripes & stars follow the waist taper & hip flare */}
        <clipPath id={`wkTorsoClip-${idSuffix}`}>
          <path d="M 92 108 C 76 112 58 118 48 128 C 54 146 57 166 59 188 C 60 205 56 222 54 236 C 53 244 74 250 110 250 C 146 250 167 244 166 236 C 164 222 160 205 161 188 C 163 166 166 146 172 128 C 162 118 144 112 128 108 Z" />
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
            2. TAILORED FOOTBALL SHORTS & MUSCULAR HUMAN THIGHS (Lower Body)
           ================================================================= */}
        <g>
          {/* Left & Right Muscular Human Upper Thighs */}
          <path
            d="M 64 246 C 63 255 62 262 63 266 L 97 266 C 98 262 98 255 97 246 Z"
            fill={`url(#wkSkinBase-${idSuffix})`}
          />
          <path
            d="M 123 246 C 122 255 122 262 123 266 L 157 266 C 158 262 157 255 156 246 Z"
            fill={`url(#wkSkinBase-${idSuffix})`}
          />
          {/* Tailored Athletic Pelvis & Thigh Shorts with Curved Leg Openings & Inseam */}
          <path
            d="M 56 232 L 164 232 C 166 244 164 254 161 260 C 148 262 132 262 119 259 L 110 245 L 101 259 C 88 262 72 262 59 260 C 56 254 54 244 56 232 Z"
            fill={isFtyKit ? '#141413' : '#1E1B18'}
          />
          <path
            d="M 56 232 L 164 232 C 166 244 164 254 161 260 C 148 262 132 262 119 259 L 110 245 L 101 259 C 88 262 72 262 59 260 C 56 254 54 244 56 232 Z"
            fill={`url(#wkKitLight-${idSuffix})`}
          />
        </g>

        {/* =================================================================
            3. ANATOMICAL SCULPTED HUMAN ARMS, BENT ELBOWS, TAPERED FOREARMS
               & 5-FINGER SCULPTED HUMAN HANDS (Zero rectangular blocks)
           ================================================================= */}
        {/* LEFT ARM: Rounded Deltoid Sleeve -> Bent Elbow -> Muscular Tapered Forearm -> 5-Finger Hand */}
        <g>
          {/* Tapered Muscular Left Forearm (curves from elbow at x=31,y=164 to wrist at x=36,y=204) */}
          <path
            d="M 21 162 C 16 175 20 191 26 204 L 44 202 C 43 189 44 174 42 162 Z"
            fill={resolvedKeeper ? kitPrimary : `url(#wkSkinBase-${idSuffix})`}
          />
          <path
            d="M 21 162 C 16 175 20 191 26 204 L 44 202 C 43 189 44 174 42 162 Z"
            fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
          />
          {/* Contoured Athletic Wrist Tape / GK Strap */}
          <path
            d="M 25 198 Q 35 201 44 197 L 45 203 Q 35 207 26 204 Z"
            fill={resolvedKeeper ? '#18181B' : '#F8FAFC'}
          />
          {/* Sculpted 3D Human Left Hand (Contoured Palm + Thumb + Curled Fingers) */}
          <path
            d="M 25 203 C 21 210 22 221 29 226 C 35 229 44 227 48 221 C 51 215 49 206 44 202 Z"
            fill={resolvedKeeper ? '#18181B' : `url(#wkSkinBase-${idSuffix})`}
          />
          <path
            d="M 25 203 C 21 210 22 221 29 226 C 35 229 44 227 48 221 C 51 215 49 206 44 202 Z"
            fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
          />
          {/* Opposable Thumb & Articulated Knuckle/Finger Contours */}
          <path
            d="M 42 204 C 49 206 53 212 50 217 C 47 220 43 217 41 212 Z"
            fill={resolvedKeeper ? '#27272A' : `url(#wkNose-${idSuffix})`}
            opacity="0.88"
          />
          <path
            d="M 28 215 Q 36 218 44 214 M 29 220 Q 37 223 44 219"
            fill="none"
            stroke={resolvedKeeper ? '#09090B' : '#3B1D0E'}
            strokeWidth="1.3"
            opacity="0.45"
            strokeLinecap="round"
          />
        </g>

        {/* RIGHT ARM: Supports either Raised Celebration Pose ('captain', like Reference Image 1) or Natural Athletic Bent-Elbow Pose */}
        {pose === 'captain' ? (
          <g>
            {/* Raised Right Forearm Bending Upward from Shoulder Sleeve (Reference Image 1 Celebration) */}
            <path
              d="M 178 152 C 190 144 198 124 196 98 L 178 98 C 178 120 172 136 164 146 Z"
              fill={resolvedKeeper ? kitPrimary : `url(#wkSkinBase-${idSuffix})`}
            />
            <path
              d="M 178 152 C 190 144 198 124 196 98 L 178 98 C 178 120 172 136 164 146 Z"
              fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
            />
            {/* Wristband */}
            <path
              d="M 178 102 Q 187 100 196 102 L 196 96 Q 187 94 178 96 Z"
              fill={resolvedKeeper ? '#18181B' : '#F8FAFC'}
            />
            {/* Sculpted Power Fist at Top of Raised Forearm */}
            <path
              d="M 175 97 C 172 88 176 78 186 77 C 196 77 201 86 198 96 Z"
              fill={resolvedKeeper ? '#18181B' : `url(#wkSkinBase-${idSuffix})`}
            />
            <path
              d="M 175 97 C 172 88 176 78 186 77 C 196 77 201 86 198 96 Z"
              fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
            />
            <ellipse
              cx="181"
              cy="89"
              rx="6"
              ry="4.2"
              fill={resolvedKeeper ? '#27272A' : `url(#wkNose-${idSuffix})`}
              opacity="0.88"
            />
          </g>
        ) : (
          <g>
            {/* Tapered Muscular Right Forearm (curves from elbow at x=189,y=164 to wrist at x=184,y=204) */}
            <path
              d="M 199 162 C 204 175 200 191 194 204 L 176 202 C 177 189 176 174 178 162 Z"
              fill={resolvedKeeper ? kitPrimary : `url(#wkSkinBase-${idSuffix})`}
            />
            <path
              d="M 199 162 C 204 175 200 191 194 204 L 176 202 C 177 189 176 174 178 162 Z"
              fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
            />
            {/* Contoured Athletic Wrist Tape / GK Strap */}
            <path
              d="M 195 198 Q 185 201 176 197 L 175 203 Q 185 207 194 204 Z"
              fill={resolvedKeeper ? '#18181B' : '#F8FAFC'}
            />
            {/* Sculpted 3D Human Right Hand (Contoured Palm + Thumb + Curled Fingers) */}
            <path
              d="M 195 203 C 199 210 198 221 191 226 C 185 229 176 227 172 221 C 169 215 171 206 176 202 Z"
              fill={resolvedKeeper ? '#18181B' : `url(#wkSkinBase-${idSuffix})`}
            />
            <path
              d="M 195 203 C 199 210 198 221 191 226 C 185 229 176 227 172 221 C 169 215 171 206 176 202 Z"
              fill={resolvedKeeper ? `url(#wkKitLight-${idSuffix})` : `url(#wkSkin-${idSuffix})`}
            />
            {/* Opposable Thumb & Articulated Knuckle/Finger Contours */}
            <path
              d="M 178 204 C 171 206 167 212 170 217 C 173 220 177 217 179 212 Z"
              fill={resolvedKeeper ? '#27272A' : `url(#wkNose-${idSuffix})`}
              opacity="0.88"
            />
            <path
              d="M 192 215 Q 184 218 176 214 M 191 220 Q 183 223 176 219"
              fill="none"
              stroke={resolvedKeeper ? '#09090B' : '#3B1D0E'}
              strokeWidth="1.3"
              opacity="0.45"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* =================================================================
            4. ANATOMICAL 3D HUMAN TORSO, SLOPED SHOULDERS & DELTOID SLEEVES
               (Organic chest, narrow waist taper, flared hip hem & 3D cloth folds)
           ================================================================= */}
        {/* Left & Right Rounded Deltoid Shoulder Sleeves */}
        <path
          d="M 52 124 C 36 128 24 142 19 165 C 27 171 37 172 46 169 L 58 144 Z"
          fill={isFtyKit ? `url(#wkFtyGrad-${idSuffix})` : kitPrimary}
        />
        <path
          d="M 52 124 C 36 128 24 142 19 165 C 27 171 37 172 46 169 L 58 144 Z"
          fill={`url(#wkKitLight-${idSuffix})`}
        />
        <path
          d="M 168 124 C 184 128 196 142 201 165 C 193 171 183 172 174 169 L 162 144 Z"
          fill={isFtyKit ? `url(#wkFtyGrad-${idSuffix})` : kitPrimary}
        />
        <path
          d="M 168 124 C 184 128 196 142 201 165 C 193 171 183 172 174 169 L 162 144 Z"
          fill={`url(#wkKitLight-${idSuffix})`}
        />

        {/* Sleeve Trim Cuffs */}
        <path
          d="M 20 164 Q 33 170 46 168"
          fill="none"
          stroke={isFtyKit ? '#111111' : collarColor}
          strokeWidth="4.8"
          strokeLinecap="round"
        />
        <path
          d="M 200 164 Q 187 170 174 168"
          fill="none"
          stroke={isFtyKit ? '#111111' : collarColor}
          strokeWidth="4.8"
          strokeLinecap="round"
        />

        {/* Sculpted Human Torso Silhouette (Sloped Trapezius -> Broad Pectorals/Lats -> Tapered Waist -> Flared Hip Hem) */}
        <path
          d="M 92 108 C 76 112 58 118 48 128 C 54 146 57 166 59 188 C 60 205 56 222 54 236 C 53 244 74 250 110 250 C 146 250 167 244 166 236 C 164 222 160 205 161 188 C 163 166 166 146 172 128 C 162 118 144 112 128 108 Z"
          fill={isFtyKit ? `url(#wkFtyGrad-${idSuffix})` : kitPrimary}
        />

        {/* Jersey Pattern & Number Clipped cleanly inside the anatomical torso */}
        <g clipPath={`url(#wkTorsoClip-${idSuffix})`}>
          {isFtyKit ? (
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
          d="M 92 108 C 76 112 58 118 48 128 C 54 146 57 166 59 188 C 60 205 56 222 54 236 C 53 244 74 250 110 250 C 146 250 167 244 166 236 C 164 222 160 205 161 188 C 163 166 166 146 172 128 C 162 118 144 112 128 108 Z"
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

        {/* Athletic V-Neck / Polo Collar */}
        {isFtyKit ? (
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

        {/* Seamless 3D Sculpted Human Head with Tapered Jawline & Rounded Chin */}
        <path
          d="M 70 49 C 70 21 86 13 110 13 C 134 13 150 21 150 49 C 150 67 145 83 134 95 C 124 104 117 107 110 107 C 103 107 96 104 86 95 C 75 83 70 67 70 49 Z"
          fill={`url(#wkSkinBase-${idSuffix})`}
          filter={`url(#wkSoftShadow-${idSuffix})`}
        />
        <path
          d="M 70 49 C 70 21 86 13 110 13 C 134 13 150 21 150 49 C 150 67 145 83 134 95 C 124 104 117 107 110 107 C 103 107 96 104 86 95 C 75 83 70 67 70 49 Z"
          fill={`url(#wkSkin-${idSuffix})`}
        />

        {/* Airbrushed Temple Taper-Fade Shadow on Upper Sides of Head */}
        <path
          d="M 70.5 48 C 70.5 26 86 15 110 15 C 134 15 149.5 26 149.5 48 C 145 35 132 29 110 29 C 88 29 75 35 70.5 48 Z"
          fill="#16110E"
          opacity="0.34"
        />

        {/* Soft Warm Cheek Blush & Studio Rim Light */}
        <ellipse cx="83" cy="69" rx="10" ry="6.5" fill="#D96B52" opacity="0.22" />
        <ellipse cx="137" cy="69" rx="10" ry="6.5" fill="#D96B52" opacity="0.22" />
        <path
          d="M 92 24 Q 110 19 128 24"
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* =================================================================
            6. EXPRESSIVE 3D HUMAN EYES & EYEBROWS
               (Exact Reference Images 1-4 look: recessed eye socket shadow,
                crisp white half-moon sclera, large dark iris, specular catchlight,
                and smooth 3D skin-toned upper eyelid fold—no harsh comic strokes)
           ================================================================= */}
        {/* Eye Socket Ambient Shadows */}
        <ellipse cx="94.5" cy="57.2" rx="10.2" ry="7.6" fill="#2A1308" opacity="0.35" />
        <ellipse cx="125.5" cy="57.2" rx="10.2" ry="7.6" fill="#2A1308" opacity="0.35" />

        {/* Left Eye (Clipped Inside Eye Socket) */}
        <g clipPath={`url(#wkEyeClipL-${idSuffix})`}>
          {/* Warm-White Sclera with Subtle Top Shadow */}
          <ellipse cx="94.5" cy="57.5" rx="9" ry="6.6" fill="#F8FAFC" />
          <ellipse cx="94.5" cy="53" rx="9.5" ry="4" fill="#CBD5E1" opacity="0.55" />
          {/* Large Rich Dark Brown/Black Iris & Pupil */}
          <circle cx="95" cy="58.2" r="5" fill="#23140D" />
          <circle cx="95" cy="58.2" r="2.8" fill="#090605" />
          {/* Dual Specular Catchlights */}
          <circle cx="96.8" cy="56.5" r="1.6" fill="#FFFFFF" />
          <circle cx="93.4" cy="59.8" r="0.75" fill="#FFFFFF" opacity="0.75" />
          {/* Smooth 3D Skin-Toned Upper Eyelid Resting Across Top Half of Eye */}
          <path
            d="M 83 49 L 106 49 L 106 56.8 Q 94.5 55.2 83 56.8 Z"
            fill={`url(#wkLid-${idSuffix})`}
          />
          {/* Soft Dark Lash Margin Line */}
          <path
            d="M 84 56.8 Q 94.5 55.2 105 56.8"
            fill="none"
            stroke="#1C100B"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
        {/* Upper Eyelid Crease Line */}
        <path
          d="M 85.5 51.8 Q 94.5 48.8 103.5 51.8"
          fill="none"
          stroke="#3B1D0E"
          strokeWidth="1.2"
          opacity="0.55"
          strokeLinecap="round"
        />

        {/* Right Eye (Clipped Inside Eye Socket) */}
        <g clipPath={`url(#wkEyeClipR-${idSuffix})`}>
          <ellipse cx="125.5" cy="57.5" rx="9" ry="6.6" fill="#F8FAFC" />
          <ellipse cx="125.5" cy="53" rx="9.5" ry="4" fill="#CBD5E1" opacity="0.55" />
          <circle cx="125" cy="58.2" r="5" fill="#23140D" />
          <circle cx="125" cy="58.2" r="2.8" fill="#090605" />
          <circle cx="126.8" cy="56.5" r="1.6" fill="#FFFFFF" />
          <circle cx="123.4" cy="59.8" r="0.75" fill="#FFFFFF" opacity="0.75" />
          <path
            d="M 114 49 L 137 49 L 137 56.8 Q 125.5 55.2 114 56.8 Z"
            fill={`url(#wkLid-${idSuffix})`}
          />
          <path
            d="M 115 56.8 Q 125.5 55.2 136 56.8"
            fill="none"
            stroke="#1C100B"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
        <path
          d="M 116.5 51.8 Q 125.5 48.8 134.5 51.8"
          fill="none"
          stroke="#3B1D0E"
          strokeWidth="1.2"
          opacity="0.55"
          strokeLinecap="round"
        />

        {/* Thick Sculpted 3D Eyebrows (Reference Images 1-4) */}
        <path
          d="M 82.5 46.5 Q 93.5 43.2 103.5 45.8"
          fill="none"
          stroke={`url(#wkHair-${idSuffix})`}
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M 137.5 46.5 Q 126.5 43.2 116.5 45.8"
          fill="none"
          stroke={`url(#wkHair-${idSuffix})`}
          strokeWidth="5.2"
          strokeLinecap="round"
        />

        {/* =================================================================
            7. SINGLE SMOOTH 3D SCULPTED NOSE (Lineless Warm-Blushed Teardrop)
           ================================================================= */}
        {/* Soft Ambient Drop Shadow Under Nose */}
        <ellipse cx="110" cy="73.2" rx="9" ry="4.2" fill="#2A1208" opacity="0.38" />
        {/* Subtle Nose Bridge Contour */}
        <path
          d="M 106.5 54 Q 105 63 103 68 M 113.5 54 Q 115 63 117 68"
          fill="none"
          stroke="#3B1D0E"
          strokeWidth="1.4"
          opacity="0.24"
          strokeLinecap="round"
        />
        {/* Single Seamless 3D Sculpted Nose Tip & Wings */}
        <path
          d="M 110 56 C 106.5 56 104 63 101 67.5 C 99.5 70 101 73 104.5 73 C 106.5 73 108 73.8 110 73.8 C 112 73.8 113.5 73 115.5 73 C 119 73 120.5 70 119 67.5 C 116 63 113.5 56 110 56 Z"
          fill={`url(#wkNose-${idSuffix})`}
        />
        {/* Soft Nostril Shadows */}
        <ellipse cx="105.2" cy="71.8" rx="2.1" ry="1.1" fill="#240E07" opacity="0.55" />
        <ellipse cx="114.8" cy="71.8" rx="2.1" ry="1.1" fill="#240E07" opacity="0.55" />
        {/* 3D Specular Highlight on Nose Bridge & Tip */}
        <path
          d="M 109.5 57.5 L 109.2 66.5"
          fill="none"
          stroke="rgba(255,255,255,0.25)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <ellipse cx="109" cy="68.8" rx="2.6" ry="1.7" fill="rgba(255,255,255,0.3)" />

        {/* =================================================================
            8. SCULPTED 3D FULL LIPS & FACIAL HAIR (Goatee / Beard / Mustache / Clean)
           ================================================================= */}
        {/* Upper Lip */}
        <path
          d="M 99 84.5 Q 104.5 81.2 110 82.6 Q 115.5 81.2 121 84.5 Q 115.5 86.5 110 86.5 Q 104.5 86.5 99 84.5 Z"
          fill="#6E3326"
        />
        {/* Lower Lip with Soft 3D Sheen */}
        <path
          d="M 100 85.2 Q 110 92 120 85.2 Q 115 87.5 110 87.5 Q 105 87.5 100 85.2 Z"
          fill="#8C4436"
        />
        <ellipse cx="110" cy="88.2" rx="4.5" ry="1.2" fill="rgba(255,255,255,0.18)" />
        {/* Mouth Parting Line */}
        <path
          d="M 99.5 84.8 Q 110 86.2 120.5 84.8"
          fill="none"
          stroke="#260F08"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Facial Hair Variants */}
        {(resolvedFacial === 'goatee' ||
          resolvedFacial === 'mustache' ||
          resolvedFacial === 'beard') && (
          <g>
            {/* Contoured Mustache Framing the Upper Lip (Reference Images 2, 3, 4) */}
            <path
              d="M 96.5 83.2 Q 103 77.8 110 79.4 Q 117 77.8 123.5 83.2"
              fill="none"
              stroke={`url(#wkHair-${idSuffix})`}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Soul Patch Under Lower Lip */}
            <ellipse cx="110" cy="92.2" rx="2.6" ry="1.9" fill={`url(#wkHair-${idSuffix})`} />
          </g>
        )}

        {resolvedFacial === 'goatee' && (
          /* Sculpted Chin-Cup Goatee (Reference Images 2 & 3) */
          <path
            d="M 97.5 95.5 Q 102 102.5 110 103 Q 118 102.5 122.5 95.5 Q 120.5 106.8 110 107.2 Q 99.5 106.8 97.5 95.5 Z"
            fill={`url(#wkHair-${idSuffix})`}
          />
        )}

        {resolvedFacial === 'beard' && (
          /* Full Sculpted Jawline Chinstrap Beard (Reference Image 4) */
          <path
            d="M 71.5 61 C 73.5 81 86 97.5 110 98.5 C 134 97.5 146.5 81 148.5 61 C 147.5 84.5 135 106.8 110 107.5 C 85 106.8 72.5 84.5 71.5 61 Z"
            fill={`url(#wkHair-${idSuffix})`}
          />
        )}

        {/* =================================================================
            9. 5 DISTINCT 3D SCULPTED HAIRSTYLES (With 3D Volume Shading)
           ================================================================= */}
        {resolvedHair === 'short_curls_fade' && (
          /* Reference Images 1 & 2: High Skin-Fade with Tight 3D Textured Curls on Crown */
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 73 35 C 75 16 90 10 110 10 C 130 10 145 16 147 35 C 136 26 124 24 110 24 C 96 24 84 26 73 35 Z" />
            <circle cx="80" cy="23" r="9" />
            <circle cx="93" cy="17.5" r="10.5" />
            <circle cx="110" cy="15.5" r="11" />
            <circle cx="127" cy="17.5" r="10.5" />
            <circle cx="140" cy="23" r="9" />
            <circle cx="87" cy="25" r="8" />
            <circle cx="101" cy="23" r="8.5" />
            <circle cx="119" cy="23" r="8.5" />
            <circle cx="133" cy="25" r="8" />
            {/* Subtle 3D Curl Highlights */}
            <path
              d="M 88 15 Q 93 12 98 15 M 105 13 Q 110 10 115 13 M 122 15 Q 127 12 132 15"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        )}

        {resolvedHair === 'cornrows' && (
          /* Reference Image 3: Sleek Braided Cornrows Running Front-to-Back */
          <g fill="none" stroke={`url(#wkHair-${idSuffix})`} strokeLinecap="round">
            <path d="M 77 33 Q 82 13 94 12" strokeWidth="6.2" />
            <path d="M 88 28 Q 93 10 103 10" strokeWidth="6.8" />
            <path d="M 102 26 Q 106 9 110 9" strokeWidth="6.8" />
            <path d="M 118 26 Q 114 9 110 9" strokeWidth="6.8" />
            <path d="M 132 28 Q 127 10 117 10" strokeWidth="6.8" />
            <path d="M 143 33 Q 138 13 126 12" strokeWidth="6.2" />
          </g>
        )}

        {resolvedHair === 'dreadlocks' && (
          /* Reference Image 4: Crown Twists + Temple Fade (with flowing shoulder locs in layer 1) */
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 75 34 C 78 16 92 10 110 10 C 128 10 142 16 145 34 C 134 25 122 23 110 23 C 98 23 86 25 75 34 Z" />
            <ellipse cx="90" cy="17" rx="9" ry="5.2" transform="rotate(-12 90 17)" />
            <ellipse cx="110" cy="15" rx="10" ry="5.2" />
            <ellipse cx="130" cy="17" rx="9" ry="5.2" transform="rotate(12 130 17)" />
          </g>
        )}

        {resolvedHair === 'afro_fade' && (
          /* High-Top Sponge Twist Fade */
          <g fill={`url(#wkHair-${idSuffix})`}>
            <path d="M 72 35 L 75 14 Q 110 4 145 14 L 148 35 Q 110 24 72 35 Z" />
            <circle cx="83" cy="14" r="8.8" />
            <circle cx="97" cy="11" r="9.8" />
            <circle cx="110" cy="10" r="10.2" />
            <circle cx="123" cy="11" r="9.8" />
            <circle cx="137" cy="14" r="8.8" />
          </g>
        )}

        {resolvedHair === 'waves_fade' && (
          /* Crisp 360 Waves Close-Cropped Fade with Razor Line-Up */
          <g>
            <path
              d="M 71 37 C 72 17 88 12 110 12 C 132 12 148 17 149 37 C 137 27 124 25 110 25 C 96 25 83 27 71 37 Z"
              fill={`url(#wkHair-${idSuffix})`}
            />
            <path
              d="M 84 19 Q 110 14 136 19 M 80 25 Q 110 20 140 25"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.5"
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
