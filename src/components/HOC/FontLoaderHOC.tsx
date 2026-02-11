"use client";

import { useGetFonts } from "@/features/images/api/use-get-fonts";
import React, { useState, useEffect } from "react";

// 🔹 Props injected by HOC
export interface WithFontLoaderProps {
  loading: boolean;
  error: string | null;
  loadedFonts: Set<string>;
  loadFont: (fontName: string, fontUrl: string) => Promise<void>;
}

// 🔹 Type-safe HOC
export function withFontLoader<P extends object>(
  WrappedComponent: React.ComponentType<P & WithFontLoaderProps>
) {
  const ComponentWithFontLoader = (props: P) => {
    const [loadedFonts, setLoadedFonts] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    // 🔹 Fetch fonts using your hook
    const {
      data: fonts,
      isLoading: fontsLoading,
      isError: fontsError,
    } = useGetFonts();

    // 🔹 Load a single font
    const loadFont = async (fontName: string, fontUrl: string) => {
      if (loadedFonts.has(fontName)) return;

      setLoading(true);
      setError(null);

      try {
        const fontFace = new FontFace(fontName, `url(${fontUrl})`);
        const loadedFont = await fontFace.load();
        document.fonts.add(loadedFont);
        setLoadedFonts((prev) => new Set(prev).add(fontName));
      } catch (err: any) {
        console.error("Font load failed:", fontName, err);
        setError(`Failed to load font: ${fontName}`);
      } finally {
        setLoading(false);
      }
    };

    // 🔹 Automatically load fonts from the hook
    useEffect(() => {
      if (fontsLoading || fontsError || !fonts) return;

      const loadAllFonts = async () => {
        setLoading(true);
        await Promise.all(
          fonts.map((font: { font_name: string; font: string }) =>
            loadFont(font.font_name, font.font)
          )
        );
        setLoading(false);
      };

      loadAllFonts();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fonts, fontsLoading, fontsError]);

    return (
      <WrappedComponent
        {...props}
        loading={loading}
        error={error}
        loadedFonts={loadedFonts}
        loadFont={loadFont}
      />
    );
  };

  return ComponentWithFontLoader;
}
