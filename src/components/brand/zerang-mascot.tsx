"use client";

import { motion } from "framer-motion";

export function ZerangMascot({
  size = 40,
  animated = true,
  className = "",
}: {
  size?: number;
  animated?: boolean;
  className?: string;
}) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      whileHover={animated ? { scale: 1.06, rotate: -3 } : undefined}
      whileTap={animated ? { scale: 0.96 } : undefined}
      transition={{ type: "spring", stiffness: 360, damping: 20 }}
      aria-label="نشان روباه زرنگ"
      role="img"
    >
      {/* Left sharp fox ear (Cobalt accent) */}
      <motion.polygon
        points="10,8 27,20 13,31"
        fill="#1D4ED8"
        stroke="#111827"
        strokeWidth="2.6"
        strokeLinejoin="round"
        initial={false}
        whileHover={animated ? { y: -1.5 } : undefined}
      />
      {/* Right sharp fox ear (Tangerine spark) */}
      <motion.polygon
        points="54,8 37,20 51,31"
        fill="#FF5C1B"
        stroke="#111827"
        strokeWidth="2.6"
        strokeLinejoin="round"
        initial={false}
        whileHover={animated ? { y: -1.5 } : undefined}
      />
      {/* Main geometric head shield */}
      <polygon
        points="13,26 32,17 51,26 45,45 32,57 19,45"
        fill="#FF5C1B"
        stroke="#111827"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Crisp white clever snout & cheek facets */}
      <polygon
        points="19,45 32,33 45,45 32,57"
        fill="#FFFFFF"
        stroke="#111827"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Cobalt brow bolt / clever crest */}
      <polygon
        points="26,22 32,17 38,22 32,29"
        fill="#1D4ED8"
      />
      {/* Left sharp eye */}
      <polygon points="21,31 27,33 23,37" fill="#111827" />
      {/* Right clever winking / alert eye */}
      <motion.path
        d="M37 33.5L43 31.5L41 36.5"
        stroke="#111827"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Geometric nose diamond */}
      <polygon points="29,45 32,42 35,45 32,49" fill="#111827" />
    </motion.svg>
  );
}
