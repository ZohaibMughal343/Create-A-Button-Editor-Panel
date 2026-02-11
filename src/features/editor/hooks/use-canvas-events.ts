import { fabric } from "fabric";
import { useEffect, useState } from "react";
import { useEvent } from "react-use";

interface UseCanvasEventsProps {
  save: () => void;
  canvas: fabric.Canvas | null;
  setSelectedObjects: React.Dispatch<React.SetStateAction<fabric.Object[]>>;
  clearSelectionCallback?: () => void;
}

const getVisibleCanvasCenter = (canvas: fabric.Canvas) => {
  // screen center (pixels inside canvas element)
  const screenCenter = new fabric.Point(
    canvas.getWidth() / 2,
    canvas.getHeight() / 2
  );

  // viewportTransform maps canvas coords -> screen coords.
  // We need the inverse to map screen -> canvas coords.
  const vpt = canvas.viewportTransform;
  if (!vpt) return screenCenter;

  const inv = fabric.util.invertTransform(vpt);
  const canvasCenter = fabric.util.transformPoint(screenCenter, inv);
  return canvasCenter;
};

const initAligningGuidelines = (canvas: fabric.Canvas) => {
  if (!canvas || !canvas.width || !canvas.height) return;

  const aligningLineMargin = 5; // Snap margin
  const aligningLineColor = "#0365d7";
  const aligningLineWidth = 1;

  let centerX = canvas.getWidth() / 2;
  let centerY = canvas.getHeight() / 2;

  // Create center alignment lines
  const verticalLine = new fabric.Line([centerX, 0, centerX, canvas.height], {
    stroke: aligningLineColor,
    strokeWidth: aligningLineWidth,
    selectable: false,
    evented: false,
    opacity: 0,
    excludeFromExport: true,
  });

  const horizontalLine = new fabric.Line([0, centerY, canvas.width, centerY], {
    stroke: aligningLineColor,
    strokeWidth: aligningLineWidth,
    selectable: false,
    evented: false,
    opacity: 0,
    excludeFromExport: true,
  });

  (verticalLine as any).isGuideLine = true; // Mark as a helper object so it’s ignored in stacking and selection operations
  (horizontalLine as any).isGuideLine = true; // Mark as a helper object so it’s ignored in stacking and selection operations

  canvas.add(verticalLine, horizontalLine);

  const isInRange = (v1: number, v2: number) =>
    Math.abs(v1 - v2) <= aligningLineMargin;

  canvas.on("object:moving", (e) => {
    const object = e.target;
    if (!object) return;

    // compute center in canvas coordinates (accounts for zoom & pan)
    const centerPt = getVisibleCanvasCenter(canvas);
    const centerX = centerPt.x;
    const centerY = centerPt.y;

    // object.getCenterPoint() returns canvas coords already (works with transforms)
    const center = object.getCenterPoint();
    let snapX = center.x;
    let snapY = center.y;

    const snapVertically = isInRange(center.x, centerX);
    const snapHorizontally = isInRange(center.y, centerY);

    if (snapVertically) snapX = centerX;
    if (snapHorizontally) snapY = centerY;

    object.setPositionByOrigin(
      new fabric.Point(snapX, snapY),
      "center",
      "center"
    );
    object.setCoords();

    verticalLine.set({ opacity: snapVertically ? 1 : 0 });
    horizontalLine.set({ opacity: snapHorizontally ? 1 : 0 });
    canvas.requestRenderAll();
  });

  canvas.on("mouse:up", () => {
    verticalLine.set({ opacity: 0 });
    horizontalLine.set({ opacity: 0 });
    canvas.requestRenderAll();
  });

  const updateLines = () => {
    // compute center in canvas coordinates (accounts for zoom & pan)
    const centerPt = getVisibleCanvasCenter(canvas);
    const centerX = centerPt.x;
    const centerY = centerPt.y;

    // We'll set the lines to span well beyond the canvas visible bbox in canvas coords
    // Compute a bbox in canvas coords that covers the visible area (screen corners -> canvas coords)
    const topLeft = fabric.util.transformPoint(
      new fabric.Point(0, 0),
      fabric.util.invertTransform(canvas.viewportTransform)
    );
    const bottomRight = fabric.util.transformPoint(
      new fabric.Point(canvas.getWidth(), canvas.getHeight()),
      fabric.util.invertTransform(canvas.viewportTransform)
    );

    const minX = Math.min(topLeft.x, bottomRight.x) - 1000;
    const maxX = Math.max(topLeft.x, bottomRight.x) + 1000;
    const minY = Math.min(topLeft.y, bottomRight.y) - 1000;
    const maxY = Math.max(topLeft.y, bottomRight.y) + 1000;

    verticalLine.set({
      x1: centerX,
      x2: centerX,
      y1: minY,
      y2: maxY,
    });
    horizontalLine.set({
      x1: minX,
      x2: maxX,
      y1: centerY,
      y2: centerY,
    });

    verticalLine.setCoords();
    horizontalLine.setCoords();
    canvas.bringToFront(verticalLine);
    canvas.bringToFront(horizontalLine);
    canvas.requestRenderAll();
  };

  canvas.on("after:render", updateLines);
  updateLines();

  // --------------------------
  // Rotation Display (On-demand)
  // --------------------------
  canvas.on("object:rotating", (e) => {
    const object = e.target;
    if (!object || typeof object.angle !== "number") return;

    // Check if a rotation display already exists
    let rotationDisplay = canvas
      .getObjects()
      .find((o: any) => o.isGuideLine && o.rotationHelper) as fabric.Text;

    if (!rotationDisplay) {
      rotationDisplay = new fabric.Text("", {
        fontSize: 18,
        fill: "#000",
        fontFamily: "Arial",
        selectable: false,
        evented: false,
      });
      (rotationDisplay as any).isGuideLine = true; // Mark as a helper object so it’s ignored in stacking and selection operations
      (rotationDisplay as any).rotationHelper = true; // Mark specifically as a rotation indicator, so it can be safely removed after rotation
      canvas.add(rotationDisplay);
    }

    const bounds = object.getBoundingRect();
    rotationDisplay.set({
      text: `${object.angle.toFixed(0)}°`,
      left: bounds.left + bounds.width / 2 - 15,
      top: bounds.top + bounds.height + 55,
      opacity: 1,
    });
    rotationDisplay.setCoords();
    canvas.requestRenderAll();
  });

  canvas.on("object:modified", () => {
    const rotationDisplay = canvas
      .getObjects()
      .find((o: any) => o.isGuideLine && o.rotationHelper);
    if (rotationDisplay) {
      canvas.remove(rotationDisplay);
      canvas.requestRenderAll();
    }
  });
};

export const useCanvasEvents = ({
  save,
  canvas,
  setSelectedObjects,
  clearSelectionCallback,
}: UseCanvasEventsProps) => {
  const [isCtrlKey, setIsCtrlKey] = useState<boolean>(false);

  useEvent("keydown", (event: KeyboardEvent) => {
    if (event.ctrlKey) setIsCtrlKey(true);
  });

  useEvent("keyup", (event: KeyboardEvent) => {
    if (event.ctrlKey) setIsCtrlKey(false);
  });

  useEffect(() => {
    if (!canvas) return;

    // 🔑 Use Ctrl instead of Shift for multi-selection
    canvas.selectionKey = "ctrlKey";

    initAligningGuidelines(canvas);

    const handleSave = () => save();

    canvas.on("object:added", handleSave);
    canvas.on("object:removed", handleSave);
    canvas.on("object:modified", handleSave);

    canvas.on("selection:created", (e) => {
      const selected = e.selected ?? [];
      isCtrlKey
        ? setSelectedObjects((prev) => [...prev, ...selected])
        : setSelectedObjects(e.selected || []);
    });
    canvas.on("selection:updated", (e) => {
      const selected = e.selected ?? [];
      const deselected = e.deselected ?? [];
      isCtrlKey
        ? setSelectedObjects((prev) =>
          prev
            .filter((obj) => !deselected.includes(obj))
            .concat(selected.filter((obj) => !prev.includes(obj)))
        )
        : setSelectedObjects(e.selected || []);
    });
    canvas.on("selection:cleared", () => {
      setSelectedObjects([]);
      clearSelectionCallback?.();
    });

    return () => {
      canvas.off("object:added", handleSave);
      canvas.off("object:removed", handleSave);
      canvas.off("object:modified", handleSave);
      canvas.off("selection:created");
      canvas.off("selection:updated");
      canvas.off("selection:cleared");
      canvas.off("object:moving");
      canvas.off("mouse:up");
      canvas.off("object:rotating");

      // CRITICAL: Remove all helper objects you added
      canvas
        .getObjects()
        .filter((obj) => (obj as any).isGuideLine)
        .forEach((obj) => canvas.remove(obj));
    };
  }, [canvas, save, isCtrlKey, setSelectedObjects, clearSelectionCallback]);
};
