"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const ORBIT_NODES = [
  { label: "علی · پایتون", color: 0x1d4ed8, hex: "#1D4ED8" },
  { label: "سارا · فتوشاپ", color: 0xff5c1b, hex: "#FF5C1B" },
  { label: "رضا · عکاسی", color: 0x059669, hex: "#059669" },
];

export function ZerangScene3D({ className = "" }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [fallback, setFallback] = useState(false);
  const pulseTargetRef = useRef<number>(0);

  useEffect(() => {
    pulseTargetRef.current = activeIdx;
  }, [activeIdx]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFallback(true);
      return;
    }

    const width = container.clientWidth || 460;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.setAttribute(
      "aria-label",
      "صحنه سه‌بعدی تعاملی چرخه مهارت زرنگ؛ با ماوس یا لمس برای چرخاندن بکشید"
    );
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const radius = 6.2;
    let theta = 0.45;
    let phi = 1.28;

    function updateCamera() {
      camera.position.set(
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.cos(theta)
      );
      camera.lookAt(0, 0, 0);
    }
    updateCamera();

    // Crisp studio lighting
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(5, 7, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xff5c1b, 2.8, 18);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    const coolLight = new THREE.PointLight(0x3b82f6, 2.4, 18);
    coolLight.position.set(4, 3, -4);
    scene.add(coolLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Central Sculpted Time-Exchange Knot
    const knotGeo = new THREE.TorusKnotGeometry(1.12, 0.3, 140, 22, 2, 3);
    const knotMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.25,
      metalness: 0.35,
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    rootGroup.add(knotMesh);

    // Subtle Neo-Brutalist wireframe cage around the knot
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x111827,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });
    const knotWire = new THREE.Mesh(knotGeo, wireMat);
    knotWire.scale.setScalar(1.015);
    rootGroup.add(knotWire);

    // Tilted Orbital Exchange Ring
    const ringGeo = new THREE.TorusGeometry(2.35, 0.045, 16, 100);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.3,
      metalness: 0.6,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.38;
    ringMesh.rotation.y = -0.25;
    rootGroup.add(ringMesh);

    // 3 Orbiting Skill Polyhedra
    const geometries = [
      new THREE.IcosahedronGeometry(0.42, 0),
      new THREE.OctahedronGeometry(0.44, 0),
      new THREE.DodecahedronGeometry(0.4, 0),
    ];
    const satellites: THREE.Mesh[] = ORBIT_NODES.map((node, i) => {
      const mat = new THREE.MeshStandardMaterial({
        color: node.color,
        roughness: 0.22,
        metalness: 0.28,
      });
      const mesh = new THREE.Mesh(geometries[i], mat);
      rootGroup.add(mesh);
      return mesh;
    });

    // Spherical drag-orbit (mouse + touch)
    let dragging = false;
    let prev = { x: 0, y: 0 };
    let velTheta = 0;
    let velPhi = 0;

    const canvas = renderer.domElement;

    const onMouseDown = (e: MouseEvent) => {
      dragging = true;
      prev = { x: e.clientX, y: e.clientY };
    };
    const onMouseUp = () => {
      dragging = false;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      velTheta = -dx * 0.006;
      velPhi = -dy * 0.006;
      theta += velTheta;
      phi = Math.max(0.25, Math.min(Math.PI - 0.25, phi + velPhi));
      updateCamera();
      prev = { x: e.clientX, y: e.clientY };
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      e.preventDefault();
      dragging = true;
      prev = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!dragging || e.touches.length !== 1) return;
      e.preventDefault();
      const t = e.touches[0];
      const dx = t.clientX - prev.x;
      const dy = t.clientY - prev.y;
      velTheta = -dx * 0.007;
      velPhi = -dy * 0.007;
      theta += velTheta;
      phi = Math.max(0.25, Math.min(Math.PI - 0.25, phi + velPhi));
      updateCamera();
      prev = { x: t.clientX, y: t.clientY };
    };
    const onTouchEnd = () => {
      dragging = false;
    };

    canvas.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 460;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!dragging) {
        theta += velTheta + (reducedMotion ? 0 : 0.0032);
        phi = Math.max(0.25, Math.min(Math.PI - 0.25, phi + velPhi));
        velTheta *= 0.92;
        velPhi *= 0.92;
        updateCamera();
      }

      if (!reducedMotion) {
        knotMesh.rotation.y = t * 0.28;
        knotMesh.rotation.x = Math.sin(t * 0.35) * 0.16;
        knotWire.rotation.copy(knotMesh.rotation);
      }

      satellites.forEach((sat, i) => {
        const angle = (reducedMotion ? 0 : t * 0.65) + (i * Math.PI * 2) / 3;
        const r = 2.35;
        const localPos = new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, 0);
        localPos.applyEuler(ringMesh.rotation);
        sat.position.copy(localPos);

        const targetScale = pulseTargetRef.current === i ? 1.28 : 0.96;
        sat.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
        if (!reducedMotion) {
          sat.rotation.x = t * 0.9 + i;
          sat.rotation.y = t * 0.7;
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("resize", onResize);
      knotGeo.dispose();
      knotMat.dispose();
      wireMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      geometries.forEach((g) => g.dispose());
      satellites.forEach((s) => (s.material as THREE.Material).dispose());
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div className={`relative select-none ${className}`}>
      <div
        ref={mountRef}
        className="h-[340px] w-full cursor-grab active:cursor-grabbing sm:h-[410px]"
      >
        {fallback && (
          <div className="flex h-full items-center justify-center rounded-2xl border-2 border-ink/20 bg-surface-muted text-xs text-ink-soft">
            نمای سه‌بعدی زرنگ
          </div>
        )}
      </div>

      {/* Interactive 3D Orbit Legend Pills */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        {ORBIT_NODES.map((node, i) => (
          <button
            key={node.label}
            type="button"
            onClick={() => setActiveIdx(i)}
            className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-[11px] font-bold transition ${
              activeIdx === i
                ? "border-ink bg-surface text-ink shadow-[2px_2px_0_#111827]"
                : "border-line bg-surface/80 text-ink-soft hover:border-ink/40"
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: node.hex }} />
            {node.label}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-center text-[11px] text-ink-soft">
        مدل سه‌بعدی WebGL تعاملی · برای چرخاندن در فضا بکشید
      </p>
    </div>
  );
}
