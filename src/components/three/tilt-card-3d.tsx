"use client";

import { useRef, useState } from "react";

export function TiltCard3D({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, active: false });

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -py * 9,
      ry: px * 9,
      active: true,
    });
  }

  function handleLeave() {
    setTilt({ rx: 0, ry: 0, active: false });
  }

  return (
    <div
      style={{ perspective: "1000px" }}
      className="h-full"
    >
      <div
        ref={ref}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(${tilt.active ? 4 : 0}px)`,
          transformStyle: "preserve-3d",
          transition: tilt.active
            ? "transform 80ms ease-out"
            : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={`h-full ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
