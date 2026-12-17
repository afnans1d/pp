import React, {useId} from 'react';
import {motion} from 'motion/react';

const BOTANICAL_DEEP = '/assets/template/botanical_deep.jpg';
const BOTANICAL_WIDE = '/assets/template/botanical_wide.jpg';
const BOTANICAL_BEIGE = '/assets/template/botanical_beige.jpg';

/**
 * Displays the authentic classical botanical paintings extracted directly
 * from the user's reference template.
 */
export const BotanicalArtwork: React.FC<{
  className?: string;
  variant?: 'deep' | 'wide' | 'beige';
}> = ({className = '', variant = 'deep'}) => {
  const src =
    variant === 'beige'
      ? BOTANICAL_BEIGE
      : variant === 'wide'
        ? BOTANICAL_WIDE
        : BOTANICAL_DEEP;

  return (
    <div className={`relative overflow-hidden bg-[#4C5E61] ${className}`} aria-hidden="true">
      <img
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
    </div>
  );
};

/**
 * Circular brush-stroke botanical medallion matching the Middle-Left slide
 * in the template using an organic SVG brush displacement mask over the real painting.
 */
export const BrushMedallion: React.FC<{className?: string}> = ({className = ''}) => {
  const maskId = useId().replace(/:/g, '');

  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <svg viewBox="0 0 300 300" className="w-full h-full overflow-visible">
        <defs>
          <filter id={`brushEdge-${maskId}`} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.045"
              numOctaves="4"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="16"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
          <mask id={`brushMask-${maskId}`}>
            <rect width="300" height="300" fill="black" />
            <circle
              cx="150"
              cy="150"
              r="128"
              fill="white"
              filter={`url(#brushEdge-${maskId})`}
            />
            <circle
              cx="150"
              cy="150"
              r="138"
              fill="none"
              stroke="white"
              strokeWidth="6"
              strokeDasharray="24 12 46 14 14 10"
              filter={`url(#brushEdge-${maskId})`}
            />
          </mask>
        </defs>

        <image
          href={BOTANICAL_WIDE}
          x="0"
          y="0"
          width="300"
          height="300"
          preserveAspectRatio="xMidYMid slice"
          mask={`url(#brushMask-${maskId})`}
        />
      </svg>
    </div>
  );
};

/**
 * Staggered vertical pill/capsule cutouts seamlessly aligned over a single
 * continuous botanical painting (matching the Bottom-Right template slide).
 */
export const StaggeredCapsules: React.FC<{
  className?: string;
  isPrintMode?: boolean;
}> = ({className = '', isPrintMode = false}) => {
  const clipId = useId().replace(/:/g, '');

  const capsules = [
    {x: 6, y: 120, w: 66, h: 175},
    {x: 84, y: 24, w: 66, h: 318},
    {x: 162, y: 82, w: 66, h: 256},
    {x: 240, y: 40, w: 66, h: 222},
  ];

  return (
    <div className={`relative w-full h-full ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 312 380"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full"
      >
        <defs>
          <clipPath id={`capsulesClip-${clipId}`}>
            {capsules.map((c, idx) => (
              <rect
                key={idx}
                x={c.x}
                y={c.y}
                width={c.w}
                height={c.h}
                rx={c.w / 2}
                ry={c.w / 2}
              />
            ))}
          </clipPath>
        </defs>

        <motion.g
          initial={isPrintMode ? false : {opacity: 0, y: 20}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.7, delay: 0.14, ease: [0.16, 1, 0.3, 1]}}
          clipPath={`url(#capsulesClip-${clipId})`}
        >
          <image
            href={BOTANICAL_DEEP}
            x="0"
            y="0"
            width="312"
            height="380"
            preserveAspectRatio="xMidYMid slice"
          />
        </motion.g>
      </svg>
    </div>
  );
};
