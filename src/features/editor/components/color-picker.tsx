import { RgbaColorPicker } from "react-colorful";
import { useState, useMemo } from "react";
import { colors } from "@/features/editor/types";
import { rgbaObjectToString } from "@/features/editor/utils";

interface ColorPickerProps {
  value: string;
  onChange: (value: string) => void;
}

// Helper: CMYK ↔ RGB conversions
const cmykToRgb = (c: number, m: number, y: number, k: number) => {
  const r = 255 * (1 - c) * (1 - k);
  const g = 255 * (1 - m) * (1 - k);
  const b = 255 * (1 - y) * (1 - k);
  return { r: Math.round(r), g: Math.round(g), b: Math.round(b) };
};

const rgbToCmyk = (r: number, g: number, b: number) => {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;
  const k = 1 - Math.max(rNorm, gNorm, bNorm);
  const c = (1 - rNorm - k) / (1 - k) || 0;
  const m = (1 - gNorm - k) / (1 - k) || 0;
  const y = (1 - bNorm - k) / (1 - k) || 0;
  return { c, m, y, k };
};

// prettier-ignore
const hexToRgb = (hex: string) => {
  let parsed = hex.replace("#", "");
  if (parsed.length === 3) {
    parsed = parsed.split("").map((x) => x + x).join("");
  }
  const num = parseInt(parsed, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
};

export const ColorPicker = ({ value, onChange }: ColorPickerProps) => {
  // Parse incoming value as RGBA
  const initialRGB = useMemo(() => {
    if (value.startsWith("rgb")) {
      const [r, g, b] = value
        .replace(/rgba?\(|\)/g, "")
        .split(",")
        .map((v) => parseFloat(v));
      return { r, g, b, a: 1 };
    }
    return { r: 0, g: 0, b: 0, a: 1 };
  }, [value]);

  const [color, setColor] = useState(initialRGB);
  const [cmyk, setCmyk] = useState(rgbToCmyk(color.r, color.g, color.b));

  // Update both RGB + CMYK when a color changes
  const handleColorChange = (newColor: any) => {
    setColor(newColor);
    const formattedValue = rgbaObjectToString(newColor);
    onChange(formattedValue);
    setCmyk(rgbToCmyk(newColor.r, newColor.g, newColor.b));
  };

  const handleCmykChange = (newCmyk: any) => {
    setCmyk(newCmyk);
    const rgb = cmykToRgb(newCmyk.c, newCmyk.m, newCmyk.y, newCmyk.k);
    const updatedColor = { ...rgb, a: color.a };
    setColor(updatedColor);
    const formattedValue = rgbaObjectToString(updatedColor);
    onChange(formattedValue);
  };

  const sliderBackgrounds = {
    c: "linear-gradient(to right, black, cyan)",
    m: "linear-gradient(to right, black, magenta)",
    y: "linear-gradient(to right, black, yellow)",
    k: "linear-gradient(to right, white, black)",
  };

  return (
    <div className="w-full space-y-4">
      <RgbaColorPicker
        color={color}
        onChange={handleColorChange}
        className="rounded-none"
      />
      <div className="space-y-2">
        {["C", "M", "Y", "K"].map((channel) => (
          <div key={channel} className="flex items-center space-x-2">
            <label htmlFor={channel} className="w-6 text-center">
              {channel}
            </label>
            <input
              id={channel}
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={cmyk[channel.toLowerCase() as keyof typeof cmyk]}
              onChange={(e) =>
                handleCmykChange({
                  ...cmyk,
                  [channel.toLowerCase()]: parseFloat(e.target.value),
                })
              }
              className="flex-1 appearance-none h-2 rounded-lg"
              style={{
                background:
                  sliderBackgrounds[
                    channel.toLowerCase() as keyof typeof sliderBackgrounds
                  ],
                borderRadius: 2,
                height: "8px",
              }}
            />
            <span className="w-10 text-right">
              {Math.round(
                cmyk[channel.toLowerCase() as keyof typeof cmyk] * 100
              )}
              %
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 pt-2">
        {colors.map((swatch) => {
          const isTransparent = swatch === "transparent";
          const isSelected =
            rgbaObjectToString(color) ===
            rgbaObjectToString({
              ...(isTransparent
                ? { r: 0, g: 0, b: 0, a: 0 }
                : hexToRgb(swatch)),
              a: isTransparent ? 0 : 1,
            });

          return (
            <button
              key={swatch}
              type="button"
              className={`w-6 h-6 rounded-full border ${
                isSelected
                  ? "ring-2 ring-blue-500 border-blue-500"
                  : "border-gray-300"
              }`}
              style={{
                backgroundColor: swatch,
                backgroundImage: isTransparent
                  ? "linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)"
                  : "",
                backgroundSize: isTransparent ? "8px 8px" : undefined,
                backgroundPosition: isTransparent
                  ? "0 0, 0 4px, 4px -4px, -4px 0px"
                  : undefined,
              }}
              onClick={() => {
                if (isTransparent) {
                  handleColorChange({ r: 0, g: 0, b: 0, a: 0 });
                } else {
                  const rgb = hexToRgb(swatch);
                  handleColorChange({ ...rgb, a: 1 });
                }
              }}
            />
          );
        })}
      </div>
    </div>
  );
};
