"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, Moon, Sun } from "lucide-react";
import type { CameraPreset } from "./greenhouse/framing";
import type { ModelInput } from "./greenhouse/layout";
import { createViewer } from "./greenhouse/viewer";

interface AgentGreenhouseVisualProps extends ModelInput {
  location: string;
  onSnapshotReady?: (dataUrl: string) => void;
}

export function AgentGreenhouseVisual(props: AgentGreenhouseVisualProps) {
  const { location, lengthM, widthM, pipeMaterialType, result, onSnapshotReady } = props;
  const mountRef = useRef<HTMLDivElement>(null);
  const viewer = useRef<ReturnType<typeof createViewer> | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("cutaway");
  const [lightMode, setLightMode] = useState<"day" | "dusk">("day");
  const [webglError, setWebglError] = useState(false);

  const handlePresetClick = (preset: CameraPreset) => {
    setCameraPreset(preset);
    viewer.current?.select(preset);
  };

  useEffect(() => {
    if (!mountRef.current) return;
    let mounted = true;
    try {
      viewer.current = createViewer(mountRef.current, (image) => {
        if (mounted) onSnapshotReady?.(image);
      });
    } catch (error) {
      console.warn("3D preview unavailable", error);
      setWebglError(true);
      return;
    }
    return () => {
      mounted = false;
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [onSnapshotReady]);

  useEffect(() => {
    viewer.current?.configure(props, lightMode === "dusk");
  }, [props, lightMode]);

  return (
    <div className="ae-model">
      <div className="ae-model-tools">
        <div className="ae-cameras">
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
              aria-pressed={cameraPreset === btn.id}
            >
              <Camera className="h-3 w-3" />
              {btn.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setLightMode((m) => (m === "day" ? "dusk" : "day"))}
          className="ae-light"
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
      <div className="ae-canvas">
        {webglError ? (
          <img
            src={
              result.topShape === "InverseV"
                ? "/images/roof-inverse-v.jpg"
                : "/images/roof-curve.jpg"
            }
            alt="Greenhouse architectural preview"
            className="ae-scene object-cover"
          />
        ) : (
          <div
            ref={mountRef}
            className="ae-scene cursor-grab active:cursor-grabbing"
          />
        )}

        {/* Crisp Architectural Spec Overlay */}
        <div className="ae-model-spec">
          <span className="rounded-full bg-[#153d2b]/85 px-2.5 py-1 text-[11px] font-bold text-[#dce9c7] backdrop-blur-xs">
            {result.topShape === "InverseV" ? "Inverse-V Truss" : "Curve Arch"} ·{" "}
            {pipeMaterialType}
          </span>
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#153d2b] shadow-xs">
            {lengthM}m × {widthM}m ({result.areaSqm} m²) · {result.numDams} Dams
          </span>
        </div>

        <div className="ae-hint">
          Drag to orbit · Scroll to zoom · {location}
        </div>
      </div>

      {/* Quick Structural Readout Strip */}
      <div className="ae-readout">
        <div>
          <span>
            Pipes &amp; M15
          </span>
          <strong className="text-[#153d2b] tabular-nums">
            {result.totalPipes6mPcs} pcs · {result.m15FootingsCount} piers
          </strong>
        </div>
        <div>
          <span>
            Polymer ({result.polymerSpecLabel})
          </span>
          <strong className="text-[#153d2b] tabular-nums">
            {result.totalPolymerAreaSqm} m²
          </strong>
        </div>
        <div>
          <span>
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
