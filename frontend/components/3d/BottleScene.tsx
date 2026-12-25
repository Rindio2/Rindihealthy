"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { createBottleLabelTexture } from "./createBottleTextures";

type BottleSceneProps = {
  progress?: number;
  liquidColor?: string;
  label?: string;
  pointer?: { x: number; y: number };
  pointerRef?: RefObject<{ x: number; y: number }>;
  autoRotate?: boolean;
  interactive?: boolean;
  centered?: boolean;
  presentation?: "hero" | "product";
  reducedMotion?: boolean;
};

// Helper to load and configure texture with proper sRGB color space
function useIngredientTextures(enabled: boolean) {
  return useMemo(() => {
    if (!enabled || typeof window === "undefined") {
      return {
        gingerTex: null,
        lemonTex: null,
        turmericTex: null,
        mintTex: null,
        celeryTex: null,
        beetrootTex: null,
        appleTex: null,
        basilTex: null,
      };
    }
    const loader = new THREE.TextureLoader();

    const configure = (tex: THREE.Texture) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      return tex;
    };

    const gingerTex = configure(loader.load("/ingredients/rung.avif"));
    const lemonTex = configure(loader.load("/ingredients/chanh.avif"));
    const turmericTex = configure(loader.load("/ingredients/nghe.avif"));
    const mintTex = configure(loader.load("/ingredients/bac-ha.avif"));
    const celeryTex = configure(loader.load("/ingredients/can-tay.avif"));
    const beetrootTex = configure(loader.load("/ingredients/cu-den.webp"));
    const appleTex = configure(loader.load("/ingredients/tao.webp"));
    const basilTex = configure(loader.load("/ingredients/hung-que.webp"));

    return {
      gingerTex,
      lemonTex,
      turmericTex,
      mintTex,
      celeryTex,
      beetrootTex,
      appleTex,
      basilTex,
    };
  }, [enabled]);
}

export function BottleScene({
  progress = 0,
  liquidColor = "#D97706",
  label = "RINDI HEALTHY",
  pointer = { x: 0, y: 0 },
  pointerRef,
  autoRotate = false,
  interactive = false,
  centered = false,
  presentation = "hero",
  reducedMotion = false,
}: BottleSceneProps) {
  const isProductPresentation = presentation === "product";
  const showIngredients = !interactive && !isProductPresentation;
  const bottleGroup = useRef<THREE.Group>(null);
  const capGroup = useRef<THREE.Group>(null);
  const condensationRef = useRef<THREE.InstancedMesh>(null);
  const capRibsRef = useRef<THREE.InstancedMesh>(null);
  const dropletsMeshRef = useRef<THREE.InstancedMesh>(null);

  // Individual refs for stationary floating ingredients
  const gingerMesh = useRef<THREE.Mesh>(null);
  const lemonWedgeMesh = useRef<THREE.Mesh>(null);
  const beetrootMesh = useRef<THREE.Mesh>(null);
  const turmericMesh = useRef<THREE.Mesh>(null);
  const appleMesh = useRef<THREE.Mesh>(null);
  const celeryMesh = useRef<THREE.Mesh>(null);
  const basilMesh = useRef<THREE.Mesh>(null);
  const mint1Mesh = useRef<THREE.Mesh>(null);
  const mint2Mesh = useRef<THREE.Mesh>(null);
  const mint4Mesh = useRef<THREE.Mesh>(null);
  const dropletsGroup = useRef<THREE.Group>(null);

  const {
    gingerTex,
    lemonTex,
    turmericTex,
    mintTex,
    celeryTex,
    beetrootTex,
    appleTex,
    basilTex,
  } = useIngredientTextures(showIngredients);

  useEffect(
    () => () => {
      [
        gingerTex,
        lemonTex,
        turmericTex,
        mintTex,
        celeryTex,
        beetrootTex,
        appleTex,
        basilTex,
      ].forEach((texture) => texture?.dispose());
    },
    [
      gingerTex,
      lemonTex,
      turmericTex,
      mintTex,
      celeryTex,
      beetrootTex,
      appleTex,
      basilTex,
    ],
  );

  // 1. Generate monolithic crystal glass profile with thick solid glass bottom
  const { glassGeometry, liquidGeometry } = useMemo(() => {
    const glassPoints: THREE.Vector2[] = [
      new THREE.Vector2(0.001, -1.52),
      new THREE.Vector2(0.42, -1.52),
      new THREE.Vector2(0.78, -1.48),
      new THREE.Vector2(0.92, -1.38),
      new THREE.Vector2(0.96, -1.20),
      new THREE.Vector2(0.96, 0.68),
      new THREE.Vector2(0.94, 0.84),
      new THREE.Vector2(0.88, 1.02),
      new THREE.Vector2(0.76, 1.20),
      new THREE.Vector2(0.58, 1.36),
      new THREE.Vector2(0.44, 1.48),
      new THREE.Vector2(0.44, 1.54),
      new THREE.Vector2(0.48, 1.58),
      new THREE.Vector2(0.44, 1.62),
      new THREE.Vector2(0.44, 1.66),
      new THREE.Vector2(0.465, 1.70),
      new THREE.Vector2(0.44, 1.74),
      new THREE.Vector2(0.44, 1.78),
      new THREE.Vector2(0.465, 1.82),
      new THREE.Vector2(0.44, 1.86),
      new THREE.Vector2(0.47, 1.90),
      new THREE.Vector2(0.45, 1.94),
      new THREE.Vector2(0.35, 1.94),
      new THREE.Vector2(0.35, 1.86),
      new THREE.Vector2(0.35, 1.48),
      new THREE.Vector2(0.48, 1.34),
      new THREE.Vector2(0.66, 1.16),
      new THREE.Vector2(0.78, 0.98),
      new THREE.Vector2(0.85, 0.82),
      new THREE.Vector2(0.86, 0.68),
      new THREE.Vector2(0.86, -1.02),
      new THREE.Vector2(0.82, -1.16),
      new THREE.Vector2(0.64, -1.24),
      new THREE.Vector2(0.32, -1.26),
      new THREE.Vector2(0.001, -1.26),
    ];

    const gGeo = new THREE.LatheGeometry(glassPoints, 64);
    gGeo.computeVertexNormals();

    const liquidPoints: THREE.Vector2[] = [
      new THREE.Vector2(0.001, -1.24),
      new THREE.Vector2(0.32, -1.24),
      new THREE.Vector2(0.62, -1.22),
      new THREE.Vector2(0.80, -1.14),
      new THREE.Vector2(0.845, -1.00),
      new THREE.Vector2(0.845, 0.68),
      new THREE.Vector2(0.82, 0.80),
      new THREE.Vector2(0.75, 0.92),
      new THREE.Vector2(0.68, 0.94),
      new THREE.Vector2(0.001, 0.92),
    ];

    const lGeo = new THREE.LatheGeometry(liquidPoints, 64);
    lGeo.computeVertexNormals();

    return { glassGeometry: gGeo, liquidGeometry: lGeo };
  }, []);

  useEffect(
    () => () => {
      glassGeometry.dispose();
      liquidGeometry.dispose();
    },
    [glassGeometry, liquidGeometry],
  );

  // 2. Generate dynamic label texture with Rindi Healthy logo
  const labelAccentColor = isProductPresentation ? "#D97706" : liquidColor;
  const labelTexture = useMemo(() => {
    if (typeof window === "undefined") return null;
    return createBottleLabelTexture({
      brand: "RINDI HEALTHY",
      name: label || "RINDI HEALTHY",
      subtext: "COLD PRESSED · 100% ORGANIC",
      volume: "30 ML",
      liquidColor: labelAccentColor,
    });
  }, [label, labelAccentColor]);

  // 3. Pre-calculate 3D floating droplets positions & scales
  const droplets = useMemo(() => {
    const data = [];
    const count = 22;
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2 + (i % 3) * 0.4;
      const radius = 1.35 + (i % 5) * 0.26;
      const y = -1.3 + (i / count) * 2.8 + Math.sin(i * 1.7) * 0.2;
      const size = 0.032 + (i % 4) * 0.018;
      data.push({
        initialX: Math.cos(theta) * radius,
        initialY: y,
        initialZ: Math.sin(theta) * radius,
        size,
        speed: 1.0 + (i % 3) * 0.4,
        phase: i * 1.3,
      });
    }
    return data;
  }, []);

  // 4. Pre-calculate glass surface condensation beads for chilled fresh look
  const condensationBeads = useMemo(() => {
    const data = [];
    const count = isProductPresentation ? 10 : 16;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.7;
      const y = -0.9 + (i / count) * 1.5 + ((i * 7) % 5) * 0.04;
      const radius = 0.968; // resting on glass outer wall
      const size = 0.024 + (i % 3) * 0.012;
      data.push({
        x: Math.cos(angle) * radius,
        y,
        z: Math.sin(angle) * radius,
        size,
      });
    }
    return data;
  }, [isProductPresentation]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    if (condensationRef.current) {
      condensationBeads.forEach((bead, i) => {
        dummy.position.set(bead.x, bead.y, bead.z);
        dummy.rotation.set(0, 0, 0);
        const s = bead.size / 0.03;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        condensationRef.current!.setMatrixAt(i, dummy.matrix);
      });
      condensationRef.current.instanceMatrix.needsUpdate = true;
    }
    if (capRibsRef.current) {
      for (let i = 0; i < 32; i++) {
        const angle = (i / 32) * Math.PI * 2;
        const radius = 0.488;
        dummy.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        capRibsRef.current.setMatrixAt(i, dummy.matrix);
      }
      capRibsRef.current.instanceMatrix.needsUpdate = true;
    }
    if (dropletsMeshRef.current) {
      droplets.forEach((d, i) => {
        dummy.position.set(d.initialX, d.initialY, d.initialZ);
        dummy.rotation.set(0, 0, 0);
        const s = d.size / 0.04;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        dropletsMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      dropletsMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [condensationBeads, droplets]);

  // Frame animation
  useFrame((state, delta) => {
    const time = reducedMotion ? 0 : state.clock.elapsedTime;
    const activePointer = reducedMotion ? { x: 0, y: 0 } : (pointerRef?.current ?? pointer);

    // 1. THE BOTTLE: Rotates around its Y axis on scroll/autoRotate, with mouse parallax
    if (bottleGroup.current) {
      const targetRotY =
        (autoRotate ? time * 0.4 : 0) +
        progress * Math.PI * 2.0 +
        activePointer.x * 0.25;

      const targetRotX = activePointer.y * 0.14;

      bottleGroup.current.rotation.y +=
        (targetRotY - bottleGroup.current.rotation.y) * Math.min(delta * 4.5, 1);
      bottleGroup.current.rotation.x +=
        (targetRotX - bottleGroup.current.rotation.x) * Math.min(delta * 4.5, 1);

      // Natural energetic 14-degree Z-tilt matching reference image
      const targetTiltZ = interactive
        ? 0
        : isProductPresentation
          ? 0.18 + Math.sin(time * 1.2) * 0.01
          : 0.22 + Math.sin(time * 1.2) * 0.02;
      bottleGroup.current.rotation.z +=
        (targetTiltZ - bottleGroup.current.rotation.z) * Math.min(delta * 3.5, 1);

      // Desktop starts slightly on the right, while the mobile hero stays centered.
      const shiftCurve = Math.max(0, Math.min(1, progress / 0.22));
      const smoothShift = 1 - shiftCurve * shiftCurve * (3 - 2 * shiftCurve);
      const targetPosX =
        interactive || centered || isProductPresentation
          ? 0
          : 0.95 * smoothShift + activePointer.x * 0.15;

      bottleGroup.current.position.x +=
        (targetPosX - bottleGroup.current.position.x) * Math.min(delta * 5.0, 1);

      // Organic floating bobbing motion for the bottle
      const floatY =
        reducedMotion
          ? 0
          : Math.sin(time * 1.5) * (isProductPresentation ? 0.025 : 0.05);
      bottleGroup.current.position.y =
        floatY -
        (isProductPresentation ? 0 : Math.max(0, progress - 0.82) * 0.4);
    }

    // Cap lift & twist animation on scroll
    if (capGroup.current) {
      const lift = isProductPresentation
        ? 0
        : Math.max(0, Math.min(1, (progress - 0.42) * 4.2));
      capGroup.current.position.y = 1.92 + lift * 0.65;
      capGroup.current.rotation.y = lift * Math.PI * 1.5;
      capGroup.current.rotation.z = lift * 0.32;
      capGroup.current.position.x = lift * 0.16;
    }

    // 2. SURROUNDING INGREDIENTS: Hidden at top of page (progress=0), emerge & burst out as text hides down
    if (showIngredients) {
      // Helper for smooth appearance curve as scroll progress advances
      const getMeshAppearance = (start = 0.04, end = 0.22) => {
        if (progress <= start) return 0;
        if (progress >= end) return 1;
        const t = (progress - start) / (end - start);
        return t * t * (3 - 2 * t);
      };

      // 1. Fresh Ginger (Closer to bottle on the left)
      if (gingerMesh.current) {
        const app = getMeshAppearance(0.04, 0.22);
        gingerMesh.current.visible = app > 0.001;
        const scale = 1.45 * app;
        gingerMesh.current.scale.set(scale, scale, scale);
        const targetX = -1.55;
        const targetY = 0.95 + Math.sin(time * 1.4) * 0.08;
        const targetZ = 0.35;
        gingerMesh.current.position.x = THREE.MathUtils.lerp(-0.4, targetX, app);
        gingerMesh.current.position.y = THREE.MathUtils.lerp(0.3, targetY, app);
        gingerMesh.current.position.z = THREE.MathUtils.lerp(0.15, targetZ, app);
      }

      // 2. Lemon Wedge (Closer to bottle on the upper right)
      if (lemonWedgeMesh.current) {
        const app = getMeshAppearance(0.06, 0.24);
        lemonWedgeMesh.current.visible = app > 0.001;
        const scale = 1.35 * app;
        lemonWedgeMesh.current.scale.set(scale, scale, scale);
        const targetX = 1.7;
        const targetY = 1.25 + Math.sin(time * 1.6 + 1.2) * 0.08;
        const targetZ = 0.3;
        lemonWedgeMesh.current.position.x = THREE.MathUtils.lerp(0.4, targetX, app);
        lemonWedgeMesh.current.position.y = THREE.MathUtils.lerp(0.35, targetY, app);
        lemonWedgeMesh.current.position.z = THREE.MathUtils.lerp(0.1, targetZ, app);
      }

      // 3. Fresh Beetroot (Bottom-Left - cu-den.webp)
      if (beetrootMesh.current) {
        const app = getMeshAppearance(0.07, 0.25);
        beetrootMesh.current.visible = app > 0.001;
        const scale = 1.35 * app;
        beetrootMesh.current.scale.set(scale, scale, scale);
        const targetX = -2.35;
        const targetY = -1.22 + Math.sin(time * 1.3 + 2.5) * 0.06;
        const targetZ = 0.3;
        beetrootMesh.current.position.x = THREE.MathUtils.lerp(-0.5, targetX, app);
        beetrootMesh.current.position.y = THREE.MathUtils.lerp(-0.4, targetY, app);
        beetrootMesh.current.position.z = THREE.MathUtils.lerp(0.1, targetZ, app);
      }

      // 4. Turmeric Root (Bottom-Right)
      if (turmericMesh.current) {
        const app = getMeshAppearance(0.08, 0.25);
        turmericMesh.current.visible = app > 0.001;
        const scale = 1.45 * app;
        turmericMesh.current.scale.set(scale, scale, scale);
        const targetX = 2.4;
        const targetY = -1.18 + Math.sin(time * 1.5 + 3.8) * 0.07;
        const targetZ = 0.18;
        turmericMesh.current.position.x = THREE.MathUtils.lerp(0.5, targetX, app);
        turmericMesh.current.position.y = THREE.MathUtils.lerp(-0.4, targetY, app);
        turmericMesh.current.position.z = THREE.MathUtils.lerp(0.1, targetZ, app);
      }

      // 5. Fresh Apple (Mid-Far-Right - tao.webp)
      if (appleMesh.current) {
        const app = getMeshAppearance(0.06, 0.24);
        appleMesh.current.visible = app > 0.001;
        const scale = 1.35 * app;
        appleMesh.current.scale.set(scale, scale, scale);
        const targetX = 3.0;
        const targetY = 0.1 + Math.sin(time * 1.5 + 1.8) * 0.08;
        const targetZ = 0.2;
        appleMesh.current.position.x = THREE.MathUtils.lerp(0.6, targetX, app);
        appleMesh.current.position.y = THREE.MathUtils.lerp(0.0, targetY, app);
        appleMesh.current.position.z = THREE.MathUtils.lerp(0.1, targetZ, app);
      }

      // 6. Crisp Fresh Celery (can-tay.png - Mid-Far-Left)
      if (celeryMesh.current) {
        const app = getMeshAppearance(0.05, 0.23);
        celeryMesh.current.visible = app > 0.001;
        const scale = 1.45 * app;
        celeryMesh.current.scale.set(scale, scale, scale);
        const targetX = -2.95;
        const targetY = -0.15 + Math.sin(time * 1.4 + 3.2) * 0.09;
        const targetZ = -0.08;
        celeryMesh.current.position.x = THREE.MathUtils.lerp(-0.6, targetX, app);
        celeryMesh.current.position.y = THREE.MathUtils.lerp(0.0, targetY, app);
        celeryMesh.current.position.z = THREE.MathUtils.lerp(-0.1, targetZ, app);
      }

      // 7. Aromatic Basil Leaf (hung-que.webp - Bottom-Center)
      if (basilMesh.current) {
        const app = getMeshAppearance(0.07, 0.25);
        basilMesh.current.visible = app > 0.001;
        const scale = 1.4 * app;
        basilMesh.current.scale.set(scale, scale, scale);
        const targetX = 0.25;
        const targetY = -1.48 + Math.sin(time * 1.6 + 4.5) * 0.06;
        const targetZ = 0.45;
        basilMesh.current.position.x = THREE.MathUtils.lerp(0.1, targetX, app);
        basilMesh.current.position.y = THREE.MathUtils.lerp(-0.5, targetY, app);
        basilMesh.current.position.z = THREE.MathUtils.lerp(0.1, targetZ, app);
      }

      // 8. Mint 1 (Top-Left Upper Corner - moved up to avoid ginger)
      if (mint1Mesh.current) {
        const app = getMeshAppearance(0.03, 0.19);
        mint1Mesh.current.visible = app > 0.001;
        const scale = 0.85 * app;
        mint1Mesh.current.scale.set(scale, scale, scale);
        const targetX = -2.45;
        const targetY = 2.25 + Math.sin(time * 1.8 + 0.5) * 0.07;
        const targetZ = 0.35;
        mint1Mesh.current.position.x = THREE.MathUtils.lerp(-1.0, targetX, app);
        mint1Mesh.current.position.y = THREE.MathUtils.lerp(1.2, targetY, app);
        mint1Mesh.current.position.z = THREE.MathUtils.lerp(0.2, targetZ, app);
      }

      // 9. Mint 2 (Top-Right Upper Inner)
      if (mint2Mesh.current) {
        const app = getMeshAppearance(0.05, 0.22);
        mint2Mesh.current.visible = app > 0.001;
        const scale = 0.85 * app;
        mint2Mesh.current.scale.set(scale, scale, scale);
        const targetX = 1.25;
        const targetY = 2.2 + Math.sin(time * 1.7 + 2.1) * 0.07;
        const targetZ = 0.35;
        mint2Mesh.current.position.x = THREE.MathUtils.lerp(0.3, targetX, app);
        mint2Mesh.current.position.y = THREE.MathUtils.lerp(0.8, targetY, app);
        mint2Mesh.current.position.z = THREE.MathUtils.lerp(0.2, targetZ, app);
      }

      // 11. Mint 4 (Far Bottom-Left)
      if (mint4Mesh.current) {
        const app = getMeshAppearance(0.07, 0.24);
        mint4Mesh.current.visible = app > 0.001;
        const scale = 0.7 * app;
        mint4Mesh.current.scale.set(scale, scale, scale);
        const targetX = -3.4;
        const targetY = -1.25 + Math.sin(time * 1.6 + 5.0) * 0.07;
        const targetZ = 0.3;
        mint4Mesh.current.position.x = THREE.MathUtils.lerp(-0.6, targetX, app);
        mint4Mesh.current.position.y = THREE.MathUtils.lerp(-0.6, targetY, app);
        mint4Mesh.current.position.z = THREE.MathUtils.lerp(0.1, targetZ, app);
      }

      // 12. Droplets Group
      if (dropletsGroup.current) {
        const app = getMeshAppearance(0.04, 0.20);
        dropletsGroup.current.visible = app > 0.001;
        const scale = app;
        dropletsGroup.current.scale.set(scale, scale, scale);
        dropletsGroup.current.position.y = Math.sin(time * 1.4) * 0.05;
      }
    }
  });

  return (
    <group position={[0, -0.05, 0]}>
      {/* =========================================================================
          1. THE 3D GINGER SHOT BOTTLE (Rotates on scroll, tilts, bobs)
          ========================================================================= */}
      <group
        ref={bottleGroup}
        scale={
          isProductPresentation ? [0.74, 0.8, 0.74] : [0.54, 0.66, 0.54]
        }
        position={[centered || isProductPresentation ? 0 : 0.95, 0, 0]}
      >
        {/* FRESH GLOWING COLD-PRESSED GINGER JUICE (Đậm màu & sóng sánh) */}
        <mesh geometry={liquidGeometry} renderOrder={1}>
          <meshPhysicalMaterial
            color={liquidColor}
            roughness={0.24}
            metalness={0.02}
            transmission={0}
            transparent={false}
            depthWrite={true}
            emissive={liquidColor}
            emissiveIntensity={0.06}
            clearcoat={0.65}
            clearcoatRoughness={0.1}
          />
        </mesh>

        {/* Suspended Fresh Pure Ginger Micro-Pulp Particles */}
        <Sparkles
          count={isProductPresentation ? 18 : 34}
          scale={[1.1, 2.2, 1.1]}
          position={[0, -0.2, 0]}
          size={2.4}
          speed={0.3}
          color="#FEF08A"
          opacity={0.92}
        />

        {/* CRYSTAL ULTRA-CLEAR PURE GLASS BODY (Chai thủy tinh cao cấp với ánh phản quang & sắc thủy tinh tự nhiên) */}
        <mesh geometry={glassGeometry} renderOrder={5}>
          <meshPhysicalMaterial
            color="#EBF5EF"
            transparent={true}
            opacity={0.36}
            roughness={0.06}
            metalness={0.1}
            ior={1.52}
            clearcoat={1.0}
            clearcoatRoughness={0.03}
            reflectivity={0.96}
            emissive="#E2F0E7"
            emissiveIntensity={0.07}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* 3D WRAPPED CRISP WHITE ARTISANAL PAPER LABEL */}
        {labelTexture && (
          <mesh
            position={[0, -0.18, 0]}
            rotation={[0, Math.PI, 0]}
            renderOrder={10}
          >
            <cylinderGeometry args={[0.968, 0.968, 1.36, 64, 1, true]} />
            <meshStandardMaterial
              map={labelTexture}
              roughness={0.65}
              metalness={0.02}
              polygonOffset
              polygonOffsetFactor={-4}
              polygonOffsetUnits={-4}
              side={THREE.FrontSide}
            />
          </mesh>
        )}

        {/* 4. LUXURY GOLD METALLIC FOIL NECK COLLAR RING */}
        <mesh position={[0, 1.58, 0]} renderOrder={12}>
          <cylinderGeometry args={[0.485, 0.485, 0.08, 48]} />
          <meshStandardMaterial
            color="#D97706" // Warm rich gold metallic
            roughness={0.18}
            metalness={0.88}
          />
        </mesh>

        {/* 5. FRESH CHILLED CONDENSATION DEW BEADS ON GLASS (Instanced) */}
        <instancedMesh
          ref={condensationRef}
          args={[undefined, undefined, condensationBeads.length]}
          renderOrder={14}
        >
          <sphereGeometry args={[0.03, 12, 12]} />
          <meshPhysicalMaterial
            color="#FFFFFF"
            transparent={true}
            opacity={0.6}
            roughness={0.04}
            metalness={0.0}
            clearcoat={1.0}
            clearcoatRoughness={0.02}
            depthWrite={false}
          />
        </instancedMesh>

        {/* 6. DARK FOREST GREEN ARTISANAL RIBBED CAP WITH GOLD CREST */}
        <group ref={capGroup} position={[0, 1.92, 0]} renderOrder={15}>
          {/* Main Cap Cylinder */}
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.485, 0.485, 0.44, 48]} />
            <meshStandardMaterial
              color="#133E26"
              roughness={0.38}
              metalness={0.12}
            />
          </mesh>

          {/* Rounded Top Crest */}
          <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.01, 0.485, 48]} />
            <meshStandardMaterial
              color="#16482D"
              roughness={0.32}
              metalness={0.15}
            />
          </mesh>

          {/* Luxury Gold Concentric Accent Ring on Cap */}
          <mesh position={[0, 0.221, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.18, 0.23, 36]} />
            <meshStandardMaterial
              color="#D97706"
              roughness={0.22}
              metalness={0.85}
            />
          </mesh>

          {/* Cap Center Brand Mark */}
          <mesh position={[0, 0.222, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.16, 32]} />
            <meshStandardMaterial
              color="#0F331F"
              roughness={0.25}
              metalness={0.35}
            />
          </mesh>

          {/* 32 Precision Vertical Ribbed Ridges (Instanced Knurling) */}
          <instancedMesh
            ref={capRibsRef}
            args={[undefined, undefined, 32]}
          >
            <boxGeometry args={[0.018, 0.39, 0.016]} />
            <meshStandardMaterial
              color="#1A5333"
              roughness={0.35}
              metalness={0.1}
            />
          </instancedMesh>

          {/* Tamper-evident Security Ring at Cap Base with Gold Line */}
          <mesh position={[0, -0.21, 0]}>
            <cylinderGeometry args={[0.492, 0.492, 0.04, 48]} />
            <meshStandardMaterial
              color="#16482D"
              roughness={0.4}
              metalness={0.12}
            />
          </mesh>
        </group>
      </group>

      {/* =========================================================================
          2. SURROUNDING 3D INGREDIENTS: FIXED IN PLACE, GENTLE UP/DOWN BOB ONLY
          ========================================================================= */}
      {showIngredients && (
        <group>
          {/* 1. FRESH GINGER ROOT (Closer to Bottle on Left) */}
          {gingerTex && (
            <mesh
              ref={gingerMesh}
              position={[-1.55, 0.95, 0.35]}
              rotation={[0.12, 0.2, 0.28]}
              scale={[0, 0, 0]}
              visible={false}
              renderOrder={20}
            >
              <planeGeometry args={[1.4, 0.95]} />
              <meshStandardMaterial
                map={gingerTex}
                transparent={true}
                alphaTest={0.02}
                roughness={0.35}
                metalness={0.05}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 2. FRESH LEMON WEDGE (Closer to Bottle on Upper Right) */}
          {lemonTex && (
            <mesh
              ref={lemonWedgeMesh}
              position={[1.7, 1.25, 0.3]}
              rotation={[-0.1, -0.2, -0.22]}
              scale={[0, 0, 0]}
              visible={false}
              renderOrder={20}
            >
              <planeGeometry args={[1.3, 0.9]} />
              <meshStandardMaterial
                map={lemonTex}
                transparent={true}
                alphaTest={0.02}
                roughness={0.3}
                metalness={0.05}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 3. FRESH BEETROOT (cu-den.webp - Bottom-Left) - Aspect Ratio: 1312/1199 = 1.094 */}
          {beetrootTex && (
            <mesh
              ref={beetrootMesh}
              position={[-2.4, -1.22, 0.3]}
              rotation={[0.2, 0.15, -0.15]}
              scale={[0, 0, 0]}
              visible={false}
              renderOrder={20}
            >
              <planeGeometry args={[1.368, 1.25]} />
              <meshStandardMaterial
                map={beetrootTex}
                transparent={true}
                alphaTest={0.02}
                roughness={0.3}
                metalness={0.05}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 4. TURMERIC ROOT WITH VIBRANT ORANGE CUT (Bottom-Right) */}
          {turmericTex && (
            <mesh
              ref={turmericMesh}
              position={[2.45, -1.18, 0.15]}
              rotation={[-0.15, -0.25, -0.35]}
              scale={[0, 0, 0]}
              visible={false}
              renderOrder={20}
            >
              <planeGeometry args={[1.35, 0.85]} />
              <meshStandardMaterial
                map={turmericTex}
                transparent={true}
                alphaTest={0.02}
                roughness={0.38}
                metalness={0.05}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 5. FRESH APPLE (tao.webp - Mid-Far-Right) - Aspect Ratio: 1448/1086 = 1.333 */}
          {appleTex && (
            <mesh
              ref={appleMesh}
              position={[3.1, 0.05, 0.2]}
              rotation={[-0.1, -0.2, 0.2]}
              scale={[0, 0, 0]}
              visible={false}
              renderOrder={20}
            >
              <planeGeometry args={[1.36, 1.02]} />
              <meshStandardMaterial
                map={appleTex}
                transparent={true}
                alphaTest={0.02}
                roughness={0.3}
                metalness={0.05}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 6. CRISP FRESH CELERY (can-tay.png - Mid-Far-Left) */}
          {celeryTex && (
            <mesh
              ref={celeryMesh}
              position={[-3.05, -0.05, -0.1]}
              rotation={[0.1, 0.25, -0.25]}
              scale={[0, 0, 0]}
              visible={false}
              renderOrder={20}
            >
              <planeGeometry args={[1.4, 0.95]} />
              <meshStandardMaterial
                map={celeryTex}
                transparent={true}
                alphaTest={0.02}
                roughness={0.35}
                metalness={0.05}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 7. AROMATIC BASIL LEAF (hung-que.webp - Bottom-Center) - Aspect Ratio: 1536/1024 = 1.50 */}
          {basilTex && (
            <mesh
              ref={basilMesh}
              position={[0.25, -1.48, 0.45]}
              rotation={[0.25, -0.15, 0.35]}
              scale={[0, 0, 0]}
              visible={false}
              renderOrder={20}
            >
              <planeGeometry args={[1.44, 0.96]} />
              <meshStandardMaterial
                map={basilTex}
                transparent={true}
                alphaTest={0.02}
                roughness={0.3}
                metalness={0.05}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 8. FRESH MINT LEAF (Top-Left Upper Corner) */}
          {mintTex && (
            <mesh
              ref={mint1Mesh}
              position={[-2.45, 2.25, 0.35]}
              rotation={[0.3, 0.2, 0.35]}
              scale={[0, 0, 0]}
              visible={false}
              renderOrder={22}
            >
              <planeGeometry args={[0.7, 0.5]} />
              <meshStandardMaterial
                map={mintTex}
                transparent={true}
                alphaTest={0.02}
                roughness={0.28}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 6. FRESH MINT LEAF (Right Midground) */}
          {mintTex && (
            <mesh
              ref={mint2Mesh}
              position={[1.25, 0.05, 0.5]}
              rotation={[-0.3, -0.3, 0.4]}
              scale={[0, 0, 0]}
              visible={false}
              renderOrder={22}
            >
              <planeGeometry args={[0.65, 0.45]} />
              <meshStandardMaterial
                map={mintTex}
                transparent={true}
                alphaTest={0.02}
                roughness={0.28}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* 8. FRESH MINT LEAF (Bottom Left Foreground) */}
          {mintTex && (
            <mesh
              ref={mint4Mesh}
              position={[-0.95, -1.5, 0.55]}
              rotation={[0.3, 0.1, -0.2]}
              scale={[0, 0, 0]}
              visible={false}
              renderOrder={22}
            >
              <planeGeometry args={[0.6, 0.42]} />
              <meshStandardMaterial
                map={mintTex}
                transparent={true}
                alphaTest={0.02}
                roughness={0.28}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}

          {/* =========================================================================
              3. 3D GLISTENING JUICE & WATER DROPLETS (Instanced, no transmission pass)
              ========================================================================= */}
          <group ref={dropletsGroup} scale={[0, 0, 0]} visible={false}>
            <instancedMesh
              ref={dropletsMeshRef}
              args={[undefined, undefined, droplets.length]}
              renderOrder={18}
            >
              <sphereGeometry args={[0.04, 14, 14]} />
              <meshPhysicalMaterial
                color="#FEF08A"
                transparent
                opacity={0.74}
                roughness={0.04}
                metalness={0.08}
                clearcoat={1.0}
                clearcoatRoughness={0.02}
                emissive="#FEF08A"
                emissiveIntensity={0.18}
                depthWrite={false}
              />
            </instancedMesh>
          </group>
        </group>
      )}

      {/* Radiant Glow Sparkles in Studio Atmosphere */}
      <Sparkles
        count={26}
        scale={[3.5, 4.2, 3.5]}
        size={2.2}
        speed={reducedMotion ? 0 : 0.28}
        color="#FEF08A"
        opacity={0.65}
      />
    </group>
  );
}
