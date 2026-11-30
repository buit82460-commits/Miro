"use client";

import React, { createContext, useContext, useState, useMemo } from 'react';
import {
  DEFAULT_LAB_CONFIG,
  FONT_CANDIDATES,
  MODULE_COLOR_RAMPS,
  type LabRuntimeConfig,
  type ModuleColorRamp,
} from './design-tokens';

interface LabTokenContextValue {
  config: LabRuntimeConfig;
  updateConfig: (patch: Partial<LabRuntimeConfig>) => void;
  resetConfig: () => void;
  activeModuleRamp: ModuleColorRamp;
  cssVariables: React.CSSProperties;
}

const LabTokenContext = createContext<LabTokenContextValue | null>(null);

export function LabTokenProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<LabRuntimeConfig>(DEFAULT_LAB_CONFIG);

  const updateConfig = (patch: Partial<LabRuntimeConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const resetConfig = () => {
    setConfig(DEFAULT_LAB_CONFIG);
  };

  const activeModuleRamp = MODULE_COLOR_RAMPS[config.activeModuleAccent];

  const cssVariables = useMemo<React.CSSProperties>(() => {
    const displaySpec = FONT_CANDIDATES.find((f) => f.id === config.displayFont) ?? FONT_CANDIDATES[0];
    const uiSpec = FONT_CANDIDATES.find((f) => f.id === config.uiFont) ?? FONT_CANDIDATES[0];

    return {
      '--ds-paper-canvas': config.pagePaperHex,
      '--ds-font-display': displaySpec.cssFamily,
      '--ds-font-ui': uiSpec.cssFamily,
      '--ds-radius-lg': `${config.cardRadiusPx}px`,
      '--ds-lip-depth': `${config.lipDepthPx}px`,
      '--ds-texture-opacity': String(config.textureOpacity),
      '--ds-washi-visible': config.washiTapeEnabled ? '1' : '0',
      '--ds-font-scale': String(config.fontScale),
    } as React.CSSProperties;
  }, [config]);

  return (
    <LabTokenContext.Provider
      value={{
        config,
        updateConfig,
        resetConfig,
        activeModuleRamp,
        cssVariables,
      }}
    >
      {children}
    </LabTokenContext.Provider>
  );
}

export function useLabTokens(): LabTokenContextValue {
  const ctx = useContext(LabTokenContext);
  if (!ctx) {
    throw new Error('useLabTokens must be used inside LabTokenProvider');
  }
  return ctx;
}
