"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { Camera, Moon, Sun } from "lucide-react";
import type { AgentEstimationResult } from "@/lib/agent-calculator";
import type { PipeMaterialType } from "@/lib/types";

interface AgentGreenhouseVisualProps {
  location: string;
  lengthM: number;
  widthM: number;
  gutterHeightM: number;
  ridgeHeightM: number;
  pipeMaterialType: PipeMaterialType;
  includeIrrigation: boolean;
  dripLinesPerDam: number;
  includeMotor: boolean;
  includeAutoMixture: boolean;
  result: AgentEstimationResult;
  onSnapshotReady?: (dataUrl: string) => void;
}

type CameraPreset = "cutaway" | "interior" | "front";
type LightMode = "day" | "dusk";

/* ========================================================================= */
/* PROCEDURAL PBR TEXTURE GENERATORS (Zero external texture downloads)       */
/* ========================================================================= */

function createSoilTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#5c432c";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const s = 1 + Math.random() * 2.5;
    const v = Math.random();
    ctx.fillStyle =
      v > 0.65 ? "#73553a" : v > 0.3 ? "#4b3522" : "#3a2819";
    ctx.fillRect(x, y, s, s);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGroundTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#8e7c5b";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 3;
    const v = Math.random();
    ctx.fillStyle =
      v > 0.72 ? "#7a8556" : v > 0.4 ? "#9d8b69" : "#786649";
    ctx.fillRect(x, y, r, r);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteelRoughnessTexture(isGI: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = isGI ? "#4a4a4a" : "#7a7a7a";
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const g = isGI ? 55 + Math.random() * 45 : 95 + Math.random() * 40;
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fillRect(x, y, 3, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 12);
  return tex;
}

function createPolymerTexture(isSeal: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = isSeal ? "#ece8d5" : "#eef6f9";
  ctx.fillRect(0, 0, 256, 256);

  if (isSeal) {
    // Cross-laminated Silpaulin GSM weave pattern
    ctx.strokeStyle = "rgba(180,170,145,0.42)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 256; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else {
    // Subtle translucent UV film tension sheen
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "rgba(255,255,255,0.45)");
    grad.addColorStop(0.5, "rgba(220,242,250,0.12)");
    grad.addColorStop(1, "rgba(255,255,255,0.38)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createJaliTexture(isShade: boolean, isBlackShade: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = isShade
    ? isBlackShade
      ? "rgba(28, 34, 30, 0.85)"
      : "rgba(32, 118, 66, 0.78)"
    : "rgba(235, 242, 236, 0.72)";
  ctx.lineWidth = isShade ? 2.2 : 1.25;
  const step = isShade ? 6 : 5;
  for (let i = 0; i < 128; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ========================================================================= */
/* CUSTOM GLSL WATER SHADER (Animated ripples, Fresnel & flow)               */
/* ========================================================================= */

function createWaterShaderMaterial(isDusk: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: {
        value: new THREE.Color(isDusk ? "#0c2d42" : "#156380"),
      },
      uShallowColor: {
        value: new THREE.Color(isDusk ? "#1d657d" : "#4db3c8"),
      },
      uSunDir: {
        value: new THREE.Vector3(0.55, 0.75, 0.4).normalize(),
      },
      uSunColor: {
        value: new THREE.Color(isDusk ? "#ffb86c" : "#ffffff"),
      },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float w1 = sin(pos.x * 2.8 + uTime * 2.4) * 0.018;
        float w2 = cos(pos.z * 3.4 - uTime * 1.9) * 0.014;
        pos.y += w1 + w2;
        vWave = w1 + w2;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float ripple = sin(vWorldPos.x * 9.0 + uTime * 3.2) * cos(vWorldPos.z * 8.0 - uTime * 2.5);
        vec3 normal = normalize(vec3(ripple * 0.14, 1.0, (vWave * 3.5)));
        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);
        vec3 base = mix(uDeepColor, uShallowColor, clamp(0.35 + vWave * 10.0 + fresnel * 0.45, 0.0, 1.0));
        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(normal, halfVec), 0.0), 48.0);
        vec3 col = base + uSunColor * spec * 1.15;
        gl_FragColor = vec4(col, 0.86);
      }
    `,
  });
}

/* ========================================================================= */
/* CUSTOM GLSL MIST / IRRIGATION PARTICLE SHADER                             */
/* ========================================================================= */

function createMistParticleMaterial(isDusk: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(isDusk ? "#9fe3ff" : "#e8f8ff") },
      uSize: { value: isDusk ? 16.0 : 12.0 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uSize;
      attribute float aPhase;
      attribute float aSpeed;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float t = mod(uTime * aSpeed + aPhase, 1.0);
        p.y -= t * 1.65;
        p.x += sin(uTime * 1.4 + aPhase * 6.2831) * 0.14;
        p.z += cos(uTime * 1.1 + aPhase * 6.2831) * 0.14;
        vAlpha = sin(t * 3.14159) * 0.55;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * (8.0 / max(-mvPos.z, 1.0));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(uColor, soft * vAlpha);
      }
    `,
  });
}

/* ========================================================================= */
/* MAIN WEBGL PBR 3D COMPONENT                                               */
/* ========================================================================= */

export function AgentGreenhouseVisual({
  location,
  lengthM,
  widthM,
  gutterHeightM,
  ridgeHeightM,
  pipeMaterialType,
  includeIrrigation,
  dripLinesPerDam,
  includeMotor,
  includeAutoMixture,
  result,
  onSnapshotReady,
}: AgentGreenhouseVisualProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const snapshotCbRef = useRef(onSnapshotReady);
  snapshotCbRef.current = onSnapshotReady;
  const cameraPresetRef = useRef<CameraPreset>("cutaway");
  const applyPresetFnRef = useRef<((preset: CameraPreset) => void) | null>(null);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("cutaway");
  const [lightMode, setLightMode] = useState<LightMode>("day");
  const [webglError, setWebglError] = useState(false);

  const handlePresetClick = (preset: CameraPreset) => {
    setCameraPreset(preset);
    cameraPresetRef.current = preset;
    applyPresetFnRef.current?.(preset);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    setWebglError(false);
    const width = container.clientWidth || 560;
    const height = container.clientHeight || 410;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = lightMode === "dusk" ? 1.15 : 1.06;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const isDusk = lightMode === "dusk";
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDusk ? "#132230" : "#cfe3ef");
    scene.fog = new THREE.FogExp2(isDusk ? "#132230" : "#d8e7ef", isDusk ? 0.015 : 0.011);

    // Clamp practical visualization dimensions so huge inputs stay readable & fast
    const L = Math.max(6, Math.min(48, lengthM || 24));
    const W = Math.max(4, Math.min(24, widthM || 8));
    const H = Math.max(2.0, Math.min(5.0, gutterHeightM || 3.0));
    const R = Math.max(H + 0.6, Math.min(H + 3.0, ridgeHeightM || H + 1.5));
    const rise = R - H;
    const halfW = W / 2;
    const halfL = L / 2;
    const numBays = Math.max(2, Math.min(18, result.numBaysLength));
    const bayStep = L / numBays;
    const isInverseV = result.topShape === "InverseV";
    const isGI = pipeMaterialType === "GI Pipe";
    const isSeal =
      result.polymerCategory === "Seal Polymer" ||
      result.polymerSpecLabel.toUpperCase().includes("GSM");
    const isShadeJali = result.jaliName.toLowerCase().includes("shade");
    const isBlackShade = result.jaliName.toLowerCase().includes("black");

    // Camera & OrbitControls
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 220);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 4;
    controls.maxDistance = Math.max(42, L * 2.2);

    const applyCameraPreset = (preset: CameraPreset) => {
      const diag = Math.max(L, W);
      if (preset === "interior") {
        camera.position.set(0.4, Math.min(H * 0.72, 2.2), halfL + 2.8);
        controls.target.set(0, 1.15, -halfL * 0.25);
      } else if (preset === "front") {
        camera.position.set(0, R * 0.85, halfL + Math.max(10, W * 1.35));
        controls.target.set(0, R * 0.5, 0);
      } else {
        camera.position.set(
          halfW + diag * 0.62,
          R + diag * 0.28,
          halfL + diag * 0.55
        );
        controls.target.set(0, H * 0.52, 0);
      }
      controls.update();
    };
    applyPresetFnRef.current = applyCameraPreset;
    applyCameraPreset(cameraPresetRef.current);

    // =====================================================================
    // LIGHTING + 2048x2048 SOFT SHADOW MAPPING
    // =====================================================================
    const hemiLight = new THREE.HemisphereLight(
      isDusk ? "#4c6b94" : "#e3f2ff",
      isDusk ? "#2a241c" : "#6c6348",
      isDusk ? 0.55 : 0.95
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      isDusk ? "#ff9f5a" : "#fff7e8",
      isDusk ? 1.15 : 2.35
    );
    sunLight.position.set(halfW + 14, R + 18, halfL + 10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    const shadowBound = Math.max(L, W) * 0.85 + 6;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 90;
    sunLight.shadow.camera.left = -shadowBound;
    sunLight.shadow.camera.right = shadowBound;
    sunLight.shadow.camera.top = shadowBound;
    sunLight.shadow.camera.bottom = -shadowBound;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Subtle cool sky rim light from opposite side
    const rimLight = new THREE.DirectionalLight(
      isDusk ? "#4670a8" : "#b8dcff",
      isDusk ? 0.45 : 0.55
    );
    rimLight.position.set(-halfW - 12, R + 8, -halfL - 10);
    scene.add(rimLight);

    // =====================================================================
    // PROCEDURAL TEXTURES & PBR MATERIALS
    // =====================================================================
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    const groundTex = track(createGroundTexture());
    const soilTex = track(createSoilTexture());
    const steelRoughTex = track(createSteelRoughnessTexture(isGI));
    const polyTex = track(createPolymerTexture(isSeal));
    const jaliTex = track(createJaliTexture(isShadeJali, isBlackShade));

    const groundMat = track(
      new THREE.MeshStandardMaterial({
        map: groundTex,
        roughness: 0.94,
        metalness: 0.0,
      })
    );

    const steelMat = track(
      new THREE.MeshStandardMaterial({
        color: isGI ? "#cfd8dc" : "#56636c",
        metalness: isGI ? 0.86 : 0.56,
        roughness: isGI ? 0.26 : 0.46,
        roughnessMap: steelRoughTex,
      })
    );

    const concreteMat = track(
      new THREE.MeshStandardMaterial({
        color: "#b7b4a6",
        roughness: 0.9,
        metalness: 0.04,
      })
    );

    const soilMat = track(
      new THREE.MeshStandardMaterial({
        map: soilTex,
        roughness: 0.92,
        metalness: 0.02,
      })
    );

    const polymerMat = track(
      new THREE.MeshPhysicalMaterial({
        map: polyTex,
        color: isSeal ? "#f4f0dc" : "#eef8fc",
        transparent: true,
        opacity: isSeal ? 0.46 : 0.34,
        roughness: isSeal ? 0.38 : 0.14,
        metalness: 0.02,
        clearcoat: isSeal ? 0.35 : 1.0,
        clearcoatRoughness: isSeal ? 0.4 : 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );

    const apronMat = track(
      new THREE.MeshStandardMaterial({
        color: "#eceee9",
        roughness: 0.55,
        metalness: 0.04,
        side: THREE.DoubleSide,
      })
    );

    const jaliMat = track(
      new THREE.MeshStandardMaterial({
        map: jaliTex,
        transparent: true,
        opacity: isShadeJali ? 0.78 : 0.62,
        roughness: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );

    // =====================================================================
    // ENVIRONMENT: TERRAIN, DISTANT NEPAL HILLS & WATER DRAINAGE CHANNEL
    // =====================================================================
    const groundGeo = track(new THREE.PlaneGeometry(160, 160));
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Interior compacted earth floor pad
    const floorGeo = track(new THREE.BoxGeometry(W + 0.6, 0.06, L + 0.6));
    const floorMat = track(
      new THREE.MeshStandardMaterial({ color: "#a08b69", roughness: 0.95 })
    );
    const floorPad = new THREE.Mesh(floorGeo, floorMat);
    floorPad.position.set(0, 0.02, 0);
    floorPad.receiveShadow = true;
    scene.add(floorPad);

    // Distant Pokhara hillside silhouettes
    const hillMat = track(
      new THREE.MeshStandardMaterial({
        color: isDusk ? "#1b303a" : "#5e7d63",
        roughness: 0.96,
      })
    );
    const hillPositions: Array<[number, number, number, number]> = [
      [-32, -48, 28, 12],
      [6, -54, 34, 15],
      [42, -45, 26, 10],
      [-46, -20, 22, 9],
    ];
    hillPositions.forEach(([hx, hz, hr, hh]) => {
      const hGeo = track(new THREE.ConeGeometry(hr, hh, 7));
      const hMesh = new THREE.Mesh(hGeo, hillMat);
      hMesh.position.set(hx, hh / 2 - 0.5, hz);
      scene.add(hMesh);
    });

    // =====================================================================
    // CUSTOM GLSL WATER SHADER: IRRIGATION SUPPLY CHANNEL / TANK SURFACE
    // =====================================================================
    const waterMat = track(createWaterShaderMaterial(isDusk));
    const waterTroughX = -halfW - 1.35;
    // Concrete canal walls alongside greenhouse
    const canalWallGeo = track(new THREE.BoxGeometry(0.95, 0.24, L + 1.2));
    const canalBase = new THREE.Mesh(canalWallGeo, concreteMat);
    canalBase.position.set(waterTroughX, 0.08, 0);
    canalBase.receiveShadow = true;
    scene.add(canalBase);

    const waterGeo = track(new THREE.PlaneGeometry(0.72, L + 0.9, 12, 48));
    waterGeo.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(waterTroughX, 0.21, 0);
    scene.add(waterMesh);

    // =====================================================================
    // GPU INSTANCED M15 CONCRETE PIERS + STEEL COLUMNS
    // =====================================================================
    const pierGeo = track(new THREE.BoxGeometry(0.36, 0.34, 0.36));
    const colGeo = track(new THREE.CylinderGeometry(0.055, 0.055, H, 10));
    const colLines = numBays + 1;
    const totalPierCols = colLines * 2;

    const pierInst = new THREE.InstancedMesh(pierGeo, concreteMat, totalPierCols);
    pierInst.castShadow = true;
    pierInst.receiveShadow = true;

    const colInst = new THREE.InstancedMesh(colGeo, steelMat, totalPierCols);
    colInst.castShadow = true;
    colInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i <= numBays; i++) {
      const z = -halfL + i * bayStep;
      for (const side of [-1, 1]) {
        const x = side * halfW;
        dummy.position.set(x, 0.17, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pierInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(x, H / 2, z);
        dummy.updateMatrix();
        colInst.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    pierInst.instanceMatrix.needsUpdate = true;
    colInst.instanceMatrix.needsUpdate = true;
    scene.add(pierInst, colInst);

    // =====================================================================
    // PROCEDURAL ROOF ARCHES / INVERSE-V TRUSSES & PURLINS
    // =====================================================================
    const getRoofY = (x: number): number => {
      const u = Math.min(1, Math.abs(x) / halfW);
      if (isInverseV) {
        return R - u * rise;
      }
      // Smooth parabolic/elliptical arch profile
      return H + rise * Math.sqrt(Math.max(0, 1 - u * u * 0.94));
    };

    const roofProfileSamples = isInverseV ? 2 : 18;
    const buildRibGeometry = (): THREE.BufferGeometry => {
      if (isInverseV) {
        const pts = [
          new THREE.Vector3(-halfW, H, 0),
          new THREE.Vector3(0, R, 0),
          new THREE.Vector3(halfW, H, 0),
        ];
        const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.02);
        return track(new THREE.TubeGeometry(curve, 16, 0.046, 8, false));
      }
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= roofProfileSamples; s++) {
        const t = s / roofProfileSamples;
        const x = -halfW + t * W;
        pts.push(new THREE.Vector3(x, getRoofY(x), 0));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      return track(new THREE.TubeGeometry(curve, 24, 0.046, 8, false));
    };

    const ribGeo = buildRibGeometry();
    const tieBeamGeo = track(new THREE.CylinderGeometry(0.03, 0.03, W, 8));
    tieBeamGeo.rotateZ(Math.PI / 2);
    const kingPostGeo = track(new THREE.CylinderGeometry(0.026, 0.026, rise, 8));

    for (let i = 0; i <= numBays; i++) {
      const z = -halfL + i * bayStep;
      const rib = new THREE.Mesh(ribGeo, steelMat);
      rib.position.z = z;
      rib.castShadow = true;
      scene.add(rib);

      // Horizontal tie chord & king post on Inverse-V or every 2nd bay on Curve
      if (isInverseV || i % 2 === 0) {
        const tie = new THREE.Mesh(tieBeamGeo, steelMat);
        tie.position.set(0, H + 0.02, z);
        tie.castShadow = true;
        scene.add(tie);

        const kp = new THREE.Mesh(kingPostGeo, steelMat);
        kp.position.set(0, H + rise / 2, z);
        kp.castShadow = true;
        scene.add(kp);
      }
    }

    // Longitudinal Purlins (Ridge, 2 Mid-Roof, 2 Gutter Rails)
    const purlinGeo = track(new THREE.CylinderGeometry(0.032, 0.032, L, 8));
    purlinGeo.rotateX(Math.PI / 2);
    const purlinXs = [-halfW, -halfW * 0.5, 0, halfW * 0.5, halfW];
    purlinXs.forEach((px) => {
      const pMesh = new THREE.Mesh(purlinGeo, steelMat);
      pMesh.position.set(px, getRoofY(px), 0);
      pMesh.castShadow = true;
      scene.add(pMesh);
    });

    // Front Entry Door Frame & Open Hinged Double Doors
    const doorW = Math.min(2.6, W * 0.34);
    const doorH = Math.min(2.35, H - 0.25);
    const doorPostGeo = track(new THREE.CylinderGeometry(0.04, 0.04, doorH, 8));
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(doorPostGeo, steelMat);
      post.position.set(side * (doorW / 2), doorH / 2, halfL);
      post.castShadow = true;
      scene.add(post);

      // Swung-open door leaf with mesh panel
      const leafW = doorW / 2;
      const leafGroup = new THREE.Group();
      leafGroup.position.set(side * (doorW / 2), doorH / 2, halfL);
      leafGroup.rotation.y = side === -1 ? -Math.PI * 0.62 : Math.PI * 0.62;

      const leafFrame = new THREE.Mesh(
        track(new THREE.BoxGeometry(leafW, doorH, 0.05)),
        track(
          new THREE.MeshStandardMaterial({
            color: "#d4ddd5",
            transparent: true,
            opacity: 0.42,
            roughness: 0.5,
          })
        )
      );
      leafFrame.position.x = -side * (leafW / 2);
      leafGroup.add(leafFrame);
      scene.add(leafGroup);
    }

    // =====================================================================
    // PROCEDURAL ROOF POLYMER SKIN (Cutaway front bay so interior is visible)
    // =====================================================================
    const coverStartZ = -halfL;
    const coverEndZ = halfL - bayStep * 0.72; // Cutaway front 72% of 1st bay
    const coverLen = Math.max(2, coverEndZ - coverStartZ);
    const segsX = isInverseV ? 2 : 24;
    const roofSkinGeo = track(new THREE.PlaneGeometry(W, coverLen, segsX, 1));
    const posAttr = roofSkinGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      const worldZ = (coverStartZ + coverEndZ) / 2 - py;
      posAttr.setXYZ(i, px, getRoofY(px) + 0.055, worldZ);
    }
    roofSkinGeo.computeVertexNormals();
    const roofSkin = new THREE.Mesh(roofSkinGeo, polymerMat);
    scene.add(roofSkin);

    // Sidewall Bottom Apron (0.7m) + Optional Jali (Insect Net / Shade Net)
    const apronH = Math.min(0.75, H * 0.3);
    const apronGeo = track(new THREE.PlaneGeometry(L, apronH));
    for (const side of [-1, 1]) {
      const apron = new THREE.Mesh(apronGeo, apronMat);
      apron.position.set(side * (halfW + 0.03), apronH / 2 + 0.04, 0);
      apron.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;
      apron.receiveShadow = true;
      scene.add(apron);

      if (result.hasJali) {
        const netH = Math.max(0.5, H - apronH - 0.05);
        const netGeo = track(new THREE.PlaneGeometry(coverLen, netH));
        const net = new THREE.Mesh(netGeo, jaliMat);
        net.position.set(
          side * (halfW + 0.035),
          apronH + netH / 2 + 0.04,
          (coverStartZ + coverEndZ) / 2
        );
        net.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(net);
      }
    }

    // =====================================================================
    // RAISED DAMS (ड्याङ) + GPU-INSTANCED CROPS, TOMATOES, STAKES & DRIP
    // =====================================================================
    const numDams = Math.max(1, Math.min(12, result.numDams));
    const damW = Math.max(0.45, Math.min(2.0, result.damWidthM));
    const gapM = Math.max(0.2, Math.min(1.2, (result.damGapCm || 40) / 100));
    const totalSpan = numDams * damW + (numDams - 1) * gapM;
    const fitScale = totalSpan > W - 0.7 ? (W - 0.7) / totalSpan : 1;
    const effDamW = damW * fitScale;
    const effGapM = gapM * fitScale;
    const effTotal = numDams * effDamW + (numDams - 1) * effGapM;
    const startX = -effTotal / 2 + effDamW / 2;
    const damLen = Math.max(3, L - 1.6);

    const damGeo = track(new THREE.BoxGeometry(effDamW, 0.28, damLen));
    const dripPipeMat = track(
      new THREE.MeshStandardMaterial({ color: "#1c2226", roughness: 0.42, metalness: 0.1 })
    );
    const submainMat = track(
      new THREE.MeshStandardMaterial({ color: "#687a86", roughness: 0.4, metalness: 0.2 })
    );
    const valveMat = track(
      new THREE.MeshStandardMaterial({ color: "#d63b2f", roughness: 0.35 })
    );

    const damXs: number[] = [];
    for (let d = 0; d < numDams; d++) {
      const dx = startX + d * (effDamW + effGapM);
      damXs.push(dx);

      const damMesh = new THREE.Mesh(damGeo, soilMat);
      damMesh.position.set(dx, 0.16, 0);
      damMesh.castShadow = true;
      damMesh.receiveShadow = true;
      scene.add(damMesh);

      if (includeIrrigation) {
        const lines = Math.max(1, Math.min(3, dripLinesPerDam));
        const latGeo = track(new THREE.CylinderGeometry(0.014, 0.014, damLen + 0.3, 6));
        latGeo.rotateX(Math.PI / 2);
        for (let l = 0; l < lines; l++) {
          const offset =
            lines === 1 ? 0 : -effDamW * 0.28 + (l / (lines - 1)) * (effDamW * 0.56);
          const lat = new THREE.Mesh(latGeo, dripPipeMat);
          lat.position.set(dx + offset, 0.31, 0.12);
          scene.add(lat);
        }
        // Individual red shut-off valve at front of dam
        const valve = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.09, 0.05, 0.04)),
          valveMat
        );
        valve.position.set(dx, 0.34, damLen / 2 + 0.35);
        scene.add(valve);
      }
    }

    // Front PVC Sub-Main Drip Header Pipe
    if (includeIrrigation) {
      const headerGeo = track(
        new THREE.CylinderGeometry(0.045, 0.045, effTotal + 0.9, 10)
      );
      headerGeo.rotateZ(Math.PI / 2);
      const header = new THREE.Mesh(headerGeo, submainMat);
      header.position.set(0, 0.24, damLen / 2 + 0.35);
      header.castShadow = true;
      scene.add(header);
    }

    // GPU InstancedMesh: Lush Tomato Plants, Red Fruits & Bamboo Stakes
    const plantsPerDam = Math.max(4, Math.min(18, Math.floor(damLen / 1.15)));
    const totalPlants = numDams * plantsPerDam;

    const stakeGeo = track(new THREE.CylinderGeometry(0.016, 0.02, 1.45, 6));
    const stakeMat = track(
      new THREE.MeshStandardMaterial({ color: "#8c7248", roughness: 0.88 })
    );
    const foliageGeo = track(new THREE.DodecahedronGeometry(0.24, 1));
    const foliageMat = track(
      new THREE.MeshStandardMaterial({ color: "#2d733c", roughness: 0.78 })
    );
    const tomatoGeo = track(new THREE.SphereGeometry(0.048, 8, 8));
    const tomatoMat = track(
      new THREE.MeshStandardMaterial({
        color: "#d93526",
        roughness: 0.25,
        metalness: 0.05,
      })
    );

    const stakeInst = new THREE.InstancedMesh(stakeGeo, stakeMat, totalPlants);
    const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, totalPlants * 3);
    const tomatoInst = new THREE.InstancedMesh(tomatoGeo, tomatoMat, totalPlants * 2);

    stakeInst.castShadow = true;
    foliageInst.castShadow = true;
    foliageInst.receiveShadow = true;

    let pIdx = 0;
    let fIdx = 0;
    let tIdx = 0;
    for (let d = 0; d < numDams; d++) {
      const dx = damXs[d];
      for (let p = 0; p < plantsPerDam; p++) {
        const z = -damLen / 2 + 0.55 + (p / Math.max(1, plantsPerDam - 1)) * (damLen - 1.1);
        const seed = (d * 31 + p * 17) % 19;
        const jx = ((seed % 5) - 2) * 0.04;

        // Bamboo stake
        dummy.position.set(dx + jx, 0.98, z);
        dummy.rotation.set(0, seed * 0.3, (seed % 3 - 1) * 0.03);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        stakeInst.setMatrixAt(pIdx++, dummy.matrix);

        // 3 stacked organic foliage clusters per plant
        for (let k = 0; k < 3; k++) {
          const s = 0.78 + ((seed + k * 3) % 5) * 0.1;
          dummy.position.set(
            dx + jx + (k - 1) * 0.07,
            0.55 + k * 0.32,
            z + ((k % 2) - 0.5) * 0.08
          );
          dummy.rotation.set(k * 0.7, seed * 0.5, k * 0.4);
          dummy.scale.set(s * 1.15, s * 0.95, s * 1.1);
          dummy.updateMatrix();
          foliageInst.setMatrixAt(fIdx++, dummy.matrix);
        }

        // 2 ripe red tomatoes per plant
        for (let t = 0; t < 2; t++) {
          dummy.position.set(
            dx + jx + (t === 0 ? 0.17 : -0.16),
            0.66 + t * 0.24,
            z + (t === 0 ? 0.11 : -0.1)
          );
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          tomatoInst.setMatrixAt(tIdx++, dummy.matrix);
        }
      }
    }
    stakeInst.instanceMatrix.needsUpdate = true;
    foliageInst.instanceMatrix.needsUpdate = true;
    tomatoInst.instanceMatrix.needsUpdate = true;
    scene.add(stakeInst, foliageInst, tomatoInst);

    // =====================================================================
    // OPTIONAL MOTOR PUMP, AUTO-MIXTURE FERTIGATION & SENSORS
    // =====================================================================
    const headworksX = -halfW + 0.75;
    const headworksZ = halfL - 0.75;

    if (includeMotor) {
      const motorPlinth = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.65, 0.24, 0.45)),
        concreteMat
      );
      motorPlinth.position.set(headworksX, 0.12, headworksZ);
      motorPlinth.castShadow = true;
      scene.add(motorPlinth);

      const motorMat = track(
        new THREE.MeshStandardMaterial({
          color: "#145ea8",
          metalness: 0.65,
          roughness: 0.3,
        })
      );
      const motorBody = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 16)),
        motorMat
      );
      motorBody.rotation.z = Math.PI / 2;
      motorBody.position.set(headworksX, 0.4, headworksZ);
      motorBody.castShadow = true;
      scene.add(motorBody);
    }

    if (includeAutoMixture) {
      const drumMat = track(
        new THREE.MeshStandardMaterial({
          color: "#1565c0",
          roughness: 0.36,
          metalness: 0.12,
        })
      );
      const drum = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.28, 0.28, 0.82, 20)),
        drumMat
      );
      drum.position.set(headworksX + 0.85, 0.44, headworksZ);
      drum.castShadow = true;
      scene.add(drum);

      const lid = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 20)),
        dripPipeMat
      );
      lid.position.set(headworksX + 0.85, 0.86, headworksZ);
      scene.add(lid);
    }

    // =====================================================================
    // EMISSIVE LIGHTING: RIDGE LED GROW-LIGHT BARS & SENSOR STATUS LEDS
    // =====================================================================
    const growLightEmissiveMat = track(
      new THREE.MeshStandardMaterial({
        color: isDusk ? "#fff0d6" : "#f5f7f4",
        emissive: new THREE.Color(isDusk ? "#ffcf8c" : "#d8f5e3"),
        emissiveIntensity: isDusk ? 2.4 : 0.75,
        roughness: 0.2,
      })
    );

    const numLights = Math.max(2, Math.min(6, Math.floor(L / 4.5)));
    const barGeo = track(new THREE.BoxGeometry(0.14, 0.05, 1.35));
    for (let i = 0; i < numLights; i++) {
      const lz = -halfL + ((i + 0.5) / numLights) * L;
      const bar = new THREE.Mesh(barGeo, growLightEmissiveMat);
      bar.position.set(0, R - 0.32, lz);
      scene.add(bar);

      if (isDusk && i % 2 === 0) {
        const pt = new THREE.PointLight("#ffd699", 4.5, 14, 1.6);
        pt.position.set(0, R - 0.55, lz);
        scene.add(pt);
      }
    }

    // Emissive Climate Sensor Mast (when sensors selected)
    let sensorLedMesh: THREE.Mesh | null = null;
    if (result.sensorLines.length > 0) {
      const mastX = halfW - 0.55;
      const mastZ = halfL - 1.1;
      const shieldMat = track(
        new THREE.MeshStandardMaterial({ color: "#f4f6f4", roughness: 0.35 })
      );
      const shield = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 12)),
        shieldMat
      );
      shield.position.set(mastX, H * 0.72, mastZ);
      scene.add(shield);

      const ledMat = track(
        new THREE.MeshStandardMaterial({
          color: "#00ff9d",
          emissive: new THREE.Color("#00ff9d"),
          emissiveIntensity: isDusk ? 3.4 : 2.1,
        })
      );
      sensorLedMesh = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.05, 10, 10)),
        ledMat
      );
      sensorLedMesh.position.set(mastX, H * 0.72 + 0.19, mastZ);
      scene.add(sensorLedMesh);
    }

    // =====================================================================
    // GPU PARTICLE SYSTEM: MICRO-FOGGER / IRRIGATION MIST & SUN MOTES
    // =====================================================================
    let mistMat: THREE.ShaderMaterial | null = null;
    if (includeIrrigation || includeMotor) {
      const particleCount = 320;
      const positions = new Float32Array(particleCount * 3);
      const phases = new Float32Array(particleCount);
      const speeds = new Float32Array(particleCount);

      for (let i = 0; i < particleCount; i++) {
        positions[i * 3 + 0] = (Math.random() - 0.5) * (W - 1.0);
        positions[i * 3 + 1] = H * 0.55 + Math.random() * (R - H * 0.45);
        positions[i * 3 + 2] = (Math.random() - 0.5) * (L - 1.2);
        phases[i] = Math.random();
        speeds[i] = 0.18 + Math.random() * 0.25;
      }

      const pGeo = track(new THREE.BufferGeometry());
      pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      pGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
      pGeo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));

      mistMat = track(createMistParticleMaterial(isDusk));
      const mistPoints = new THREE.Points(pGeo, mistMat);
      scene.add(mistPoints);
    }

    // =====================================================================
    // POST-PROCESSING PIPELINE: UNREAL BLOOM PASS + OUTPUT PASS
    // =====================================================================
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      isDusk ? 0.62 : 0.24,
      0.42,
      isDusk ? 0.72 : 0.88
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    // Resize Observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation Loop + Automatic Snapshot Capture for Page 3 Engineering Estimate
    const clock = new THREE.Clock();
    let rafId = 0;
    let capturedOnce = false;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      waterMat.uniforms.uTime.value = elapsed;
      if (mistMat) {
        mistMat.uniforms.uTime.value = elapsed;
      }
      if (sensorLedMesh) {
        const mat = sensorLedMesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity =
          (isDusk ? 2.8 : 1.6) + Math.sin(elapsed * 3.5) * 0.8;
      }
      controls.update();
      composer.render();
      if (!capturedOnce && elapsed > 0.15) {
        capturedOnce = true;
        try {
          const snap = renderer.domElement.toDataURL("image/png");
          snapshotCbRef.current?.(snap);
        } catch {
          // ignore snapshot error
        }
      }
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      composer.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [
    lengthM,
    widthM,
    gutterHeightM,
    ridgeHeightM,
    pipeMaterialType,
    includeIrrigation,
    dripLinesPerDam,
    includeMotor,
    includeAutoMixture,
    result.topShape,
    result.numBaysLength,
    result.numDams,
    result.damWidthM,
    result.damGapCm,
    result.polymerCategory,
    result.polymerSpecLabel,
    result.hasJali,
    result.jaliName,
    result.sensorLines.length,
    lightMode,
  ]);

  return (
    <div className="space-y-3">
      {/* Top Practical Controls Bar: Camera Views + Daylight/Dusk Bloom Mode */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-full border border-[#dce4d8] bg-[#f8f7f1] p-1">
          {(
            [
              { id: "cutaway", label: "3/4 Cutaway" },
              { id: "interior", label: "Inside Dams" },
              { id: "front", label: "Front Profile" },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => handlePresetClick(btn.id)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                cameraPreset === btn.id
                  ? "bg-[#153d2b] text-white"
                  : "text-[#4a5c4e] hover:text-[#153d2b]"
              }`}
            >
              <Camera className="h-3 w-3" />
              {btn.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setLightMode((m) => (m === "day" ? "dusk" : "day"))}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#c7d3c4] bg-white px-3 py-1.5 text-[11px] font-bold text-[#153d2b] transition hover:bg-[#eaf1e6]"
        >
          {lightMode === "day" ? (
            <>
              <Moon className="h-3.5 w-3.5 text-[#355c3d]" />
              Dusk Grow-Lights
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-[#d9754b]" />
              Daylight Sun
            </>
          )}
        </button>
      </div>

      {/* Live WebGL PBR Viewport */}
      <div className="relative overflow-hidden rounded-2xl border border-[#cbd9c9] bg-[#162721] shadow-inner">
        {webglError ? (
          <img
            src={
              result.topShape === "InverseV"
                ? "/images/roof-inverse-v.jpg"
                : "/images/roof-curve.jpg"
            }
            alt="Greenhouse architectural preview"
            className="h-[360px] w-full object-cover"
          />
        ) : (
          <div
            ref={mountRef}
            className="h-[360px] w-full cursor-grab active:cursor-grabbing sm:h-[395px]"
          />
        )}

        {/* Crisp Architectural Spec Overlay */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-[#153d2b]/85 px-2.5 py-1 text-[11px] font-bold text-[#dce9c7] backdrop-blur-xs">
            {result.topShape === "InverseV" ? "Inverse-V Truss" : "Curve Arch"} ·{" "}
            {pipeMaterialType}
          </span>
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#153d2b] shadow-xs">
            {lengthM}m × {widthM}m ({result.areaSqm} m²) · {result.numDams} Dams
          </span>
        </div>

        <div className="pointer-events-none absolute bottom-2.5 right-3 rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-semibold text-white/90 backdrop-blur-xs">
          Drag to orbit · Scroll to zoom · {location}
        </div>
      </div>

      {/* Quick Structural Readout Strip */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl border border-[#dce4d8] bg-[#f8f7f1] px-2.5 py-2">
          <span className="block text-[10px] font-bold uppercase text-[#5c785e]">
            Pipes &amp; M15
          </span>
          <strong className="text-[#153d2b] tabular-nums">
            {result.totalPipes6mPcs} pcs · {result.m15FootingsCount} piers
          </strong>
        </div>
        <div className="rounded-xl border border-[#dce4d8] bg-[#f8f7f1] px-2.5 py-2">
          <span className="block text-[10px] font-bold uppercase text-[#5c785e]">
            Polymer ({result.polymerSpecLabel})
          </span>
          <strong className="text-[#153d2b] tabular-nums">
            {result.totalPolymerAreaSqm} m²
          </strong>
        </div>
        <div className="rounded-xl border border-[#dce4d8] bg-[#f8f7f1] px-2.5 py-2">
          <span className="block text-[10px] font-bold uppercase text-[#5c785e]">
            Dams &amp; Jali
          </span>
          <strong className="text-[#153d2b] tabular-nums">
            {result.numDams} beds · {result.hasJali ? `${result.jaliAreaSqm}m²` : "No Jali"}
          </strong>
        </div>
      </div>
    </div>
  );
}
