import { fabric } from "fabric";

export type CanvasShape = "circle" | "square" | "triangle";

export const createClipShape = (
  canvasShape: CanvasShape,
  canvasWidth: number,
  canvasHeight: number
): fabric.Object => {
  const size = Math.min(canvasWidth, canvasHeight);

  switch (canvasShape) {
    case "circle": {
      const radius = Math.min(canvasWidth, canvasHeight) / 2;

      return new fabric.Circle({
        radius,
        left: canvasWidth! / 2 - radius,
        top: canvasHeight! / 2 - radius,
        name: "clip",
        fill: "white",
        selectable: false,
        hasControls: false,
        shadow: new fabric.Shadow({ color: "rgba(0,0,0,0.8)", blur: 5 }),
      });
    }

    case "square":
      return new fabric.Rect({
        width: size,
        height: size,
        left: canvasWidth / 2 - size / 2,
        top: canvasHeight / 2 - size / 2,
        name: "clip",
        fill: "white",
        selectable: false,
        hasControls: false,
        shadow: new fabric.Shadow({ color: "rgba(0,0,0,0.2)", blur: 5 }),
      });

    case "triangle":
      return new fabric.Triangle({
        width: size,
        height: size,
        left: canvasWidth / 2 - size / 2,
        top: canvasHeight / 2 - size / 2,
        name: "clip",
        fill: "white",
        selectable: false,
        hasControls: false,
        shadow: new fabric.Shadow({ color: "rgba(0,0,0,0.2)", blur: 5 }),
      });

    default:
      console.error(`Unsupported shape: ${canvasShape}`);
  }
};

export const createDottedBorderShape = (
  shape: "circle" | "square" | "triangle",
  width: number,
  height: number
): fabric.Object => {
  const strokeColor = "rgba(16,16,16,0.98)";
  const strokeWidth = 4;
  const strokeDashArray = undefined;

  switch (shape) {
    case "circle":
      return new fabric.Circle({
        radius: Math.min(width, height) / 2 - strokeWidth,
        fill: "transparent",
        stroke: strokeColor,
        strokeWidth,
        strokeDashArray,
        originX: "center",
        originY: "center",
        selectable: false,
        evented: false,
        excludeFromExport: true, // custom flag
      });
    case "square":
      return new fabric.Rect({
        width: width - strokeWidth * 2,
        height: height - strokeWidth * 2,
        fill: "transparent",
        stroke: strokeColor,
        strokeWidth,
        strokeDashArray,
        originX: "center",
        originY: "center",
        selectable: false,
        evented: false,
        excludeFromExport: true, // custom flag
      });
    case "triangle":
      return new fabric.Triangle({
        width: width - strokeWidth * 2,
        height: height - strokeWidth * 2,
        fill: "transparent",
        stroke: strokeColor,
        strokeWidth,
        strokeDashArray,
        originX: "center",
        originY: "center",
        selectable: false,
        evented: false,
        excludeFromExport: true, // custom flag
      });
  }
};
