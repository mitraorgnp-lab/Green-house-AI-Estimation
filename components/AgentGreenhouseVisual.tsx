"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, Moon, Sun } from "lucide-react";
import { toDevanagariDigits } from "@/lib/nepal-format";
import { translatePipeMaterial, translateRoofShape } from "@/lib/nepal-i18n";
import type { CameraPreset } from "./greenhouse/framing";
import type { ModelInput } from "./greenhouse/layout";
import { createViewer } from "./greenhouse/viewer";
import { useLanguage } from "./LanguageProvider";

interface AgentGreenhouseVisualProps extends ModelInput {
  location: string;
  onSnapshotReady?: (dataUrl: string) => void;
}

export function AgentGreenhouseVisual(props: AgentGreenhouseVisualProps) {
  const { lengthM, widthM, pipeMaterialType, result, onSnapshotReady } = props;
  const { lang, isNe, tr } = useLanguage();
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
              { id: "cutaway", label: tr("3/4 View", "३/४ दृश्य") },
              { id: "interior", label: tr("Inside Beds", "भित्रको ड्याङ") },
              { id: "front", label: tr("Front", "अगाडिबाट") },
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
              {tr("Night View", "रातिको दृश्य")}
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-[#d9754b]" />
              {tr("Daylight", "दिनको उज्यालो")}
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
          <span
            className="rounded-full bg-[#153d2b]/85 px-2.5 py-1 text-[11px] font-bold text-[#dce9c7] backdrop-blur-xs"
            title={`${translateRoofShape(result.topShape, lang)} · ${translatePipeMaterial(pipeMaterialType, lang)}`}
          >
            {isNe
              ? `${toDevanagariDigits(lengthM)} मि. × ${toDevanagariDigits(widthM)} मि. (${toDevanagariDigits(result.areaSqm)} व.मि.) · ${toDevanagariDigits(result.numDams)} ड्याङ`
              : `${lengthM}m × ${widthM}m (${result.areaSqm} m²) · ${result.numDams} beds`}
          </span>
        </div>

        <div className="ae-hint">
          {tr("Drag to rotate · Scroll to zoom", "घुमाउन तान्नुहोस् · जुम गर्न स्क्रोल")}
        </div>
      </div>

      {/* Quick Structural Readout Strip */}
      {result.structuralTakeoff.pipeGroups.some(g => g.cuttingPlan.requiresSplicing) && (
        <p className="ae-stock-note">
          {tr(
            "Stock boundaries are shown on long members. Joint locations are indicative and require engineered connection details. See the Engineering Estimate cutting schedule.",
            "लामा सदस्यमा स्टकको सीमा देखाइएको छ। जोडको स्थान संकेत मात्र हो; इन्जिनियरको जोड विवरण आवश्यक छ। इन्जिनियरिङ अनुमानमा काट्ने विवरण हेर्नुहोस्।"
          )}
        </p>
      )}
      <div className="ae-readout">
        <div>
          <span>{tr("Pipes", "पाइप")}</span>
          <strong className="text-[#153d2b] tabular-nums">
            {isNe
              ? `${toDevanagariDigits(result.totalPipes6mPcs)} थान`
              : `${result.totalPipes6mPcs} pcs`}
          </strong>
        </div>
        <div>
          <span>{tr("Polymer", "पोलिमर")}</span>
          <strong className="text-[#153d2b] tabular-nums">
            {isNe
              ? `${toDevanagariDigits(result.totalPolymerAreaSqm)} व.मि.`
              : `${result.totalPolymerAreaSqm} m²`}
          </strong>
        </div>
        <div>
          <span>{tr("Beds & Net", "ड्याङ र जाली")}</span>
          <strong className="text-[#153d2b] tabular-nums">
            {isNe
              ? `${toDevanagariDigits(result.numDams)} ड्याङ · ${
                  result.hasJali
                    ? `${toDevanagariDigits(result.jaliAreaSqm)} व.मि.`
                    : result.structuralTakeoff.topVentNetAreaSqm > 0
                      ? `${toDevanagariDigits(result.structuralTakeoff.topVentNetAreaSqm)} व.मि. भेन्ट`
                      : "जाली छैन"
                }`
              : `${result.numDams} beds · ${
                  result.hasJali
                    ? `${result.jaliAreaSqm} m²`
                    : result.structuralTakeoff.topVentNetAreaSqm > 0
                      ? `${result.structuralTakeoff.topVentNetAreaSqm} m² vent`
                      : "No net"
                }`}
          </strong>
        </div>
      </div>
    </div>
  );
}
