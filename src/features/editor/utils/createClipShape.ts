import { fabric } from "fabric";

// ─── Register Square ──────────────────────────────────────────────────────────
(fabric as any).Square = fabric.util.createClass(fabric.Rect, {
  type: "square",

  initialize(options: any) {
    this.callSuper("initialize", options);
  },

  toObject(propertiesToInclude: string[]) {
    return this.callSuper("toObject", propertiesToInclude);
  },
});

(fabric as any).Square.fromObject = (
  object: any,
  callback: (obj: any) => void
) => {
  return (fabric.Object as any)._fromObject("Square", object, callback);
};

// ─── Register CustomCircle ────────────────────────────────────────────────────
// fabric already has Circle, but if you override type: "circle" explicitly
// it still works fine. Only register if you use a non-standard type name.
(fabric as any).Circle.fromObject = (
  object: any,
  callback: (obj: any) => void
) => {
  return (fabric.Object as any)._fromObject("Circle", object, callback);
};

// ─── Register CustomTriangle ──────────────────────────────────────────────────
// fabric already handles type: "triangle" natively via fabric.Triangle
// Only needed if you use a custom type name like "customTriangle"
(fabric as any).Triangle.fromObject = (
  object: any,
  callback: (obj: any) => void
) => {
  return (fabric.Object as any)._fromObject("Triangle", object, callback);
};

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
        type: "circle",
        radius,
        left: canvasWidth / 2 - radius,
        top: canvasHeight / 2 - radius,
        name: "clip",
        fill: "white",
        selectable: false,
        hasControls: false,
        shadow: new fabric.Shadow({ color: "rgba(0,0,0,0.8)", blur: 5 }),
      });
    }

    case "square":
      return new (fabric as any).Square({
        type: "square",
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
        type: "triangle",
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
