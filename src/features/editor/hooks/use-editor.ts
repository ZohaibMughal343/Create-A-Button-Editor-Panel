import { fabric } from "fabric";
import { useCallback, useState, useMemo, useRef } from "react";

import {
  Editor,
  FILL_COLOR,
  STROKE_WIDTH,
  STROKE_COLOR,
  CIRCLE_OPTIONS,
  DIAMOND_OPTIONS,
  TRIANGLE_OPTIONS,
  BuildEditorProps,
  RECTANGLE_OPTIONS,
  EditorHookProps,
  STROKE_DASH_ARRAY,
  SAVE_OPTIONS_BASE,
  TEXT_OPTIONS,
  FONT_FAMILY,
  FONT_WEIGHT,
  FONT_SIZE,
  JSON_KEYS,
} from "@/features/editor/types";
import { useHistory } from "@/features/editor/hooks/use-history";
import {
  createFilter,
  downloadFile,
  isTextType,
  transformText,
} from "@/features/editor/utils";
import { useHotkeys } from "@/features/editor/hooks/use-hotkeys";
import { useClipboard } from "@/features/editor/hooks//use-clipboard";
import { useAutoResize } from "@/features/editor/hooks/use-auto-resize";
import { useCanvasEvents } from "@/features/editor/hooks/use-canvas-events";
import { useWindowEvents } from "@/features/editor/hooks/use-window-events";
import { useLoadState } from "@/features/editor/hooks/use-load-state";
import { useCanvasShape } from "@/context/CanvasShapeContext";
import {
  createClipShape,
  createDottedBorderShape,
} from "../utils/createClipShape";
import { useEditorTourGuide } from "./use-editor-tour";

const buildEditor = ({
  selectedShapeScaleFactor,
  initialStateReference,
  canvasHistoryRef,
  setHistoryIndex,
  loadingRef,
  save,
  undo,
  redo,
  canRedo,
  canUndo,
  autoZoom,
  copy,
  paste,
  canvas,
  fillColor,
  fontFamily,
  setFontFamily,
  setFillColor,
  strokeColor,
  setStrokeColor,
  strokeWidth,
  setStrokeWidth,
  selectedObjects,
  strokeDashArray,
  setStrokeDashArray,
  currentlyEditingPathIndex,
  setCurrentlyEditingPathIndex,
}: BuildEditorProps): Editor => {
  const generateSaveOptions = () => {
    const visualBounds = getVisualBoundsFromStorage();
    if (visualBounds) return { ...SAVE_OPTIONS_BASE, ...visualBounds };

    const { width, height, left, top } = getWorkspace() as fabric.Rect;
    return { ...SAVE_OPTIONS_BASE, width, height, left, top };
  };

  // Helper function — recursively applies fill to object and all its children
  function applyFillRecursively(object: fabric.Object, fillColor: string) {
    // Case 1: It's a group → recurse into its objects
    if (object.type === "group") {
      (object as fabric.Group)._objects?.forEach((child: fabric.Object) => {
        applyFillRecursively(child, fillColor);
      });
    }

    // Case 2: Regular object (path, circle, rect, etc.)
    // Special handling for objects that use "currentColor" (common in SVG icons)
    if (
      typeof object.fill === "string" &&
      object.fill.toLowerCase() === "currentColor"
    ) {
      object.set("fill", fillColor);
    } else if (object.fill && typeof object.fill === "string") {
      object.set("fill", fillColor);
    }
    object.setCoords();
  }

  function getVisualBoundsFromStorage() {
    try {
      const raw = localStorage.getItem("visualBounds");
      const parsed = JSON.parse(raw ?? "{}");

      if (parsed?.width && parsed?.height) return parsed;
    } catch (e) {
      console.error("Error parsing visual bounds:", e);
    }
    return null;
  }

  const savePng = () => {
    const options = generateSaveOptions();

    // Hide non-exportable objects (like drawingBoundaryGuide)
    canvas
      .getObjects()
      .filter((object) => object.excludeFromExport)
      .forEach((object) => (object.visible = true));

    // Reset zoom and export
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = canvas.toDataURL({
      ...options,
    });

    // Show non-exportable objects (like drawingBoundaryGuide)
    canvas
      .getObjects()
      .filter((object) => object.excludeFromExport)
      .forEach((object) => (object.visible = true));

    downloadFile(dataUrl, "png");
    autoZoom();
  };

  const saveSvg = () => {
    const options = generateSaveOptions();

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = canvas.toDataURL(options);

    downloadFile(dataUrl, "svg");
    autoZoom();
  };

  const saveJpg = () => {
    const options = generateSaveOptions();

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = canvas.toDataURL(options);

    downloadFile(dataUrl, "jpg");
    autoZoom();
  };

  const savePreview = () => {
    const options = generateSaveOptions();

    // Hide non-exportable objects (like drawingBoundaryGuide)
    canvas
      .getObjects()
      .filter((object) => object.excludeFromExport)
      .forEach((object) => (object.visible = true));

    const viewportTransform = canvas.viewportTransform!;

    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    const dataUrl = canvas.toDataURL(options);

    canvas.setViewportTransform(viewportTransform);

    // Show non-exportable objects (like drawingBoundaryGuide)
    canvas
      .getObjects()
      .filter((object) => object.excludeFromExport)
      .forEach((object) => (object.visible = true));

    localStorage.setItem("previewImage", dataUrl);
    // downloadFile(dataUrl, "jpg");
    // autoZoom();
  };

  const saveJson = async () => {
    const dataUrl = canvas.toJSON(JSON_KEYS);

    await transformText(dataUrl.objects);
    const fileString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(dataUrl, null, "\t"),
    )}`;
    downloadFile(fileString, "json");
  };

  const loadJson = (json: string) => {
    const data = JSON.parse(json);
    loadingRef.current = true;

    canvas.loadFromJSON(data, () => {
      canvasHistoryRef.current = [initialStateReference.current!, json];
      loadingRef.current = false;
      setHistoryIndex(1);

      autoZoom();
    });
  };

  const getWorkspace = () => {
    return canvas.getObjects().find((object) => object.name === "clip");
  };

  /*************  ✨ Windsurf Command ⭐  *************/
  /**
   * Centers a fabric object on the workspace.
   * @param {fabric.Object} object The object to center.
   */
  /*******  4b5d4954-d193-47a9-8ccf-88e38ff4b34a  *******/ const center = (
    object: fabric.Object,
  ) => {
    const workspace = getWorkspace();
    const center = workspace?.getCenterPoint();

    if (!center) return;

    // @ts-ignore
    canvas._centerObject(object, center);
  };

  const addToCanvas = (object: fabric.Object) => {
    center(object);
    canvas.add(object);
    canvas.setActiveObject(object);
    // let path: fabric.Path = new fabric.Path("");
    // canvas.add(path);
  };

  return {
    savePreview,
    savePng,
    saveJpg,
    saveSvg,
    saveJson,
    loadJson,
    canUndo,
    canRedo,
    autoZoom,
    getWorkspace,
    zoomIn: () => {
      let zoomRatio = canvas.getZoom();
      zoomRatio += 0.05;
      const center = canvas.getCenter();
      canvas.zoomToPoint(
        new fabric.Point(center.left, center.top),
        zoomRatio > 1 ? 1 : zoomRatio,
      );
    },
    zoomOut: () => {
      let zoomRatio = canvas.getZoom();
      zoomRatio -= 0.05;
      const center = canvas.getCenter();
      canvas.zoomToPoint(
        new fabric.Point(center.left, center.top),
        zoomRatio < 0.2 ? 0.2 : zoomRatio,
      );
    },
    changeSize: (value: { width: number; height: number }) => {
      const workspace = getWorkspace();

      workspace?.set(value);
      autoZoom();
      save();
    },
    changeBackground: (value: string) => {
      const workspace = getWorkspace();
      workspace?.set({ fill: value });
      canvas.renderAll();
      save();
    },
    enableDrawingMode: () => {
      canvas.discardActiveObject();
      canvas.renderAll();
      canvas.isDrawingMode = true;
      canvas.freeDrawingBrush.width = strokeWidth;
      canvas.freeDrawingBrush.color = strokeColor;
    },
    disableDrawingMode: () => {
      canvas.isDrawingMode = false;
    },
    onUndo: () => undo(),
    onRedo: () => redo(),
    onCopy: () => copy(),
    onPaste: () => paste(),
    changeImageFilter: (value: string) => {
      const objects = canvas.getActiveObjects();
      objects.forEach((object) => {
        if (object.type === "image") {
          const imageObject = object as fabric.Image;

          const effect = createFilter(value);

          imageObject.filters = effect ? [effect] : [];
          imageObject.applyFilters();
          canvas.renderAll();
        }
      });
    },
    addImage: (value: string) => {
      fabric.Image.fromURL(
        value,
        (image) => {
          const workspace = getWorkspace();

          image.scaleToWidth(workspace?.width || 0);
          image.scaleToHeight(workspace?.height || 0);

          addToCanvas(image);
        },
        {
          crossOrigin: "anonymous",
        },
      );
    },
    delete: () => {
      canvas.getActiveObjects().forEach((object) => canvas.remove(object));
      canvas.discardActiveObject();
      canvas.renderAll();
    },
    addText: (value, options) => {
      const object = new fabric.Textbox(value, {
        ...TEXT_OPTIONS,
        fill: fillColor,
        ...options,
      });

      addToCanvas(object);
    },
    getActiveOpacity: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return 1;
      }

      const value = selectedObject.get("opacity") || 1;

      return value;
    },
    changeFontSize: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontSize exists.
          object.set({ fontSize: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontSize: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return FONT_SIZE;
      }

      // @ts-ignore
      // Faulty TS library, fontSize exists.
      const value = selectedObject.get("fontSize") || FONT_SIZE;

      return value;
    },
    changeTextAlign: (value: string) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, textAlign exists.
          object.set({ textAlign: value });
        }
      });
      canvas.renderAll();
    },
    getActiveTextAlign: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return "left";
      }

      // @ts-ignore
      // Faulty TS library, textAlign exists.
      const value = selectedObject.get("textAlign") || "left";

      return value;
    },
    changeFontUnderline: (value: boolean) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, underline exists.
          object.set({ underline: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontUnderline: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return false;
      }

      // @ts-ignore
      // Faulty TS library, underline exists.
      const value = selectedObject.get("underline") || false;

      return value;
    },
    changeCurveText: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          const clampedValue = Math.max(-360, Math.min(360, value)); // Allow negative for upward curve

          let curvePath: fabric.Path | null = null;

          const textWidth = object.width ?? 300;
          const halfWidth = textWidth / 2;

          if (clampedValue === 0) {
            object.set({
              path: null,
              pathStartOffset: 0, // Straight line, no curve
            } as any);
          } else {
            // Quadratic Bézier curve: M start Q control end
            // Control point at (0, clampedValue) bends the curve
            const pathString = `M ${-halfWidth} 0 Q 0 ${clampedValue} ${halfWidth} 0`;
            curvePath = new fabric.Path(pathString, {
              fill: "black",
              stroke: "",
              selectable: false,
              evented: false,
              visible: false, // Completely hide the path
            });
          }

          object.set({
            path: curvePath,
            pathStartOffset: 0.5, // Center the text along the path
          } as any);

          // Ensure text stays centered without vertical shift
          object.setCoords();
        }
      });

      canvas.renderAll();
    },

    getActiveCurveText: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return false;
      }

      // @ts-ignore
      // Faulty TS library, underline exists.
      const value = selectedObject.get("text") || false;

      return value;
    },
    changeFontLinethrough: (value: boolean) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, linethrough exists.
          object.set({ linethrough: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontLinethrough: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return false;
      }

      // @ts-ignore
      // Faulty TS library, linethrough exists.
      const value = selectedObject.get("linethrough") || false;

      return value;
    },
    changeFontStyle: (value: string) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontStyle exists.
          object.set({ fontStyle: value });
        }
      });
      canvas.renderAll();
    },
    getActiveFontStyle: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return "normal";
      }

      // @ts-ignore
      // Faulty TS library, fontStyle exists.
      const value = selectedObject.get("fontStyle") || "normal";

      return value;
    },
    changeFontWeight: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontWeight exists.
          object.set({ fontWeight: value });
        }
      });
      canvas.renderAll();
    },
    changeOpacity: (value: number) => {
      canvas.getActiveObjects().forEach((object) => {
        object.set({ opacity: value });
      });
      canvas.renderAll();
    },
    bringForward: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.bringForward(object);
      });

      canvas.renderAll();

      const workspace = getWorkspace();
      workspace?.sendToBack();
    },
    sendBackwards: () => {
      canvas.getActiveObjects().forEach((object) => {
        canvas.sendBackwards(object);
      });

      canvas.renderAll();

      const workspace = getWorkspace();
      workspace?.sendToBack();
    },
    changeFontFamily: (value: string) => {
      setFontFamily(value);
      canvas.getActiveObjects().forEach((object) => {
        if (isTextType(object.type)) {
          // @ts-ignore
          // Faulty TS library, fontFamily exists.
          object.set({ fontFamily: value });
        }
      });
      canvas.renderAll();
    },
    changeFillColor: (value: string) => {
      setFillColor(value);
      canvas.getActiveObjects().forEach((object) => {
        applyFillRecursively(object, value);
      });
      canvas.renderAll();
    },
    changeStrokeColor: (value: string) => {
      setStrokeColor(value);
      canvas.getActiveObjects().forEach((object) => {
        // Text types don't have stroke
        if (isTextType(object.type)) {
          object.set({ fill: value });
          return;
        }

        object.set({ stroke: value });
      });
      canvas.freeDrawingBrush.color = value;
      canvas.renderAll();
    },
    changeStrokeWidth: (value: number) => {
      setStrokeWidth(value);
      canvas.getActiveObjects().forEach((object) => {
        object.set({ strokeWidth: value });
      });
      canvas.freeDrawingBrush.width = value;
      canvas.renderAll();
    },
    changeStrokeDashArray: (value: number[]) => {
      setStrokeDashArray(value);
      canvas.getActiveObjects().forEach((object) => {
        object.set({ strokeDashArray: value });
      });
      canvas.renderAll();
    },
    addCircle: () => {
      const object = new fabric.Circle({
        ...CIRCLE_OPTIONS,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: strokeWidth,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addSoftRectangle: () => {
      const object = new fabric.Rect({
        ...RECTANGLE_OPTIONS,
        rx: 50,
        ry: 50,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: strokeWidth,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addRectangle: () => {
      const object = new fabric.Rect({
        ...RECTANGLE_OPTIONS,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: strokeWidth,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addTriangle: () => {
      const object = new fabric.Triangle({
        ...TRIANGLE_OPTIONS,
        fill: fillColor,
        stroke: strokeColor,
        strokeWidth: strokeWidth,
        strokeDashArray: strokeDashArray,
      });

      addToCanvas(object);
    },
    addInverseTriangle: () => {
      const HEIGHT = TRIANGLE_OPTIONS.height;
      const WIDTH = TRIANGLE_OPTIONS.width;

      const object = new fabric.Polygon(
        [
          { x: 0, y: 0 },
          { x: WIDTH, y: 0 },
          { x: WIDTH / 2, y: HEIGHT },
        ],
        {
          ...TRIANGLE_OPTIONS,
          fill: fillColor,
          stroke: strokeColor,
          strokeWidth: strokeWidth,
          strokeDashArray: strokeDashArray,
        },
      );

      addToCanvas(object);
    },
    addDiamond: () => {
      const HEIGHT = DIAMOND_OPTIONS.height;
      const WIDTH = DIAMOND_OPTIONS.width;

      const object = new fabric.Polygon(
        [
          { x: WIDTH / 2, y: 0 },
          { x: WIDTH, y: HEIGHT / 2 },
          { x: WIDTH / 2, y: HEIGHT },
          { x: 0, y: HEIGHT / 2 },
        ],
        {
          ...DIAMOND_OPTIONS,
          fill: fillColor,
          stroke: strokeColor,
          strokeWidth: strokeWidth,
          strokeDashArray: strokeDashArray,
        },
      );
      addToCanvas(object);
    },
    canvas,
    getActiveFontWeight: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return FONT_WEIGHT;
      }

      // @ts-ignore
      // Faulty TS library, fontWeight exists.
      const value = selectedObject.get("fontWeight") || FONT_WEIGHT;

      return value;
    },
    getActiveFontFamily: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return fontFamily;
      }

      // @ts-ignore
      // Faulty TS library, fontFamily exists.
      const value = selectedObject.get("fontFamily") || fontFamily;

      return value;
    },
    getActiveFillColor: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return fillColor;
      }

      const value = selectedObject.get("fill") || fillColor;

      // Currently, gradients & patterns are not supported
      return value as string;
    },
    getActiveStrokeColor: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeColor;
      }

      const value = selectedObject.get("stroke") || strokeColor;

      return value;
    },
    getActiveStrokeWidth: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeWidth;
      }

      const value = selectedObject.get("strokeWidth") || strokeWidth;

      return value;
    },
    getActiveStrokeDashArray: () => {
      const selectedObject = selectedObjects[0];

      if (!selectedObject) {
        return strokeDashArray;
      }

      const value = selectedObject.get("strokeDashArray") || strokeDashArray;

      return value;
    },
    changeCanvasShape: (shape: "circle" | "square" | "triangle") => {
      const workspace = getWorkspace();

      if (!workspace || workspace.type === shape) return;

      // Remove the old clip shape
      canvas.remove(workspace);

      // Create a new clip shape using existing canvas size
      const width = canvas.getWidth();
      const height = canvas.getHeight();
      const newClipShape = createClipShape(shape, width, height);

      (newClipShape as any).isSystemObject = true;
      // Add and center the new clip shape
      canvas.add(newClipShape);
      canvas.centerObject(newClipShape);

      // Apply the new clip path
      canvas.clipPath = newClipShape;
      canvas.sendToBack(newClipShape);

      // Save state and re-render
      canvas.renderAll();
      save();
    },
    getActiveCanvasShape: () => {
      const clipPath = canvas.clipPath!;

      if (clipPath.type === "circle") return "circle";
      if (clipPath.type === "square") return "square";
      if (clipPath.type === "triangle") return "triangle";

      return "unknown";
    },
    clearCanvas: () => {
      const workspace = getWorkspace();

      // Remove everything except the workspace
      canvas.getObjects().forEach((object) => {
        if (object !== workspace) {
          canvas.remove(object);
        }
      });

      canvas.discardActiveObject();
      canvas.renderAll();
      save(); // keep history consistent
    },
    selectedObjects,
    currentlyEditingPathIndex,
    setCurrentlyEditingPathIndex,
  };
};

export const useEditor = ({
  defaultState,
  defaultHeight,
  defaultWidth,
  clearSelectionCallback,
  saveCallback,
}: EditorHookProps) => {
  const initialStateReference = useRef(defaultState);
  const loadingRef = useRef(true);
  // const initialWidth = useRef(defaultWidth);
  // const initialHeight = useRef(defaultHeight);

  const [canvas, setCanvas] = useState<fabric.Canvas | null>(null);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [selectedObjects, setSelectedObjects] = useState<fabric.Object[]>([]);
  const [currentlyEditingPathIndex, setCurrentlyEditingPathIndex] = useState<
    string | null
  >(null);

  const [fontFamily, setFontFamily] = useState(FONT_FAMILY);
  const [fillColor, setFillColor] = useState(FILL_COLOR);
  const [strokeColor, setStrokeColor] = useState(STROKE_COLOR);
  const [strokeWidth, setStrokeWidth] = useState(STROKE_WIDTH);
  const [canvasSelectorPopUp, setCanvasSelectorPopUp] = useState<boolean>(false);
  const [showReloadHelp, setShowReloadHelp] = useState<boolean>(true);
  const [strokeDashArray, setStrokeDashArray] = useState<number[]>(STROKE_DASH_ARRAY);

  const { selectedShapeScaleFactor, isTemplateReferID } = useCanvasShape();
  const isTourGuideTriggerable = !showReloadHelp && !canvasSelectorPopUp && !isTemplateReferID;

  useEditorTourGuide(isTourGuideTriggerable);
  useWindowEvents();

  const { copy, paste } = useClipboard({ canvas });

  const { autoZoom } = useAutoResize({
    canvas,
    container,
  });

  const {
    save,
    canRedo,
    canUndo,
    undo,
    redo,
    group,
    unGroup,
    canvasHistoryRef,
    setHistoryIndex,
  } = useHistory({
    saveCallback,
    canvas,
    autoZoom,
    loadingRef,
  });

  useCanvasEvents({
    save,
    canvas,
    setSelectedObjects,
    clearSelectionCallback,
  });

  useHotkeys({
    canvas,
    undo,
    redo,
    save,
    copy,
    paste,
    group,
    unGroup,
  });

  useLoadState({
    canvas,
    autoZoom,
    initialStateReference,
    canvasHistoryRef,
    setHistoryIndex,
  });

  const editor = useMemo(() => {
    if (canvas) {
      return buildEditor({
        selectedShapeScaleFactor,
        initialStateReference,
        canvasHistoryRef,
        setHistoryIndex,
        loadingRef,
        save,
        undo,
        redo,
        canUndo,
        canRedo,
        autoZoom,
        copy,
        paste,
        canvas,
        fillColor,
        strokeWidth,
        strokeColor,
        setFillColor,
        setStrokeColor,
        setStrokeWidth,
        strokeDashArray,
        selectedObjects,
        setStrokeDashArray,
        fontFamily,
        setFontFamily,
        currentlyEditingPathIndex,
        setCurrentlyEditingPathIndex,
      });
    }

    return undefined;
  }, [
    selectedShapeScaleFactor,
    initialStateReference,
    canvasHistoryRef,
    setHistoryIndex,
    loadingRef,
    canRedo,
    canUndo,
    undo,
    redo,
    save,
    autoZoom,
    copy,
    paste,
    canvas,
    fillColor,
    strokeWidth,
    strokeColor,
    selectedObjects,
    strokeDashArray,
    fontFamily,
    currentlyEditingPathIndex,
  ]);

  const init = useCallback(
    ({
      initialCanvas,
      initialContainer,
      canvasShape = "circle",
      scaleFactor = {
        outerScaleFactorInches: 0,
        innerScaleFactorInches: 0,
      },
    }: {
      initialCanvas: fabric.Canvas;
      initialContainer: HTMLDivElement;
      canvasShape?: "circle" | "square" | "triangle";
      scaleFactor?: {
        outerScaleFactorInches: number;
        innerScaleFactorInches: number;
      };
    }) => {
      fabric.Object.prototype.set({
        cornerColor: "#FFF",
        cornerStyle: "circle",
        borderColor: "#3b82f6",
        borderScaleFactor: 1.5,
        transparentCorners: false,
        borderOpacityWhenMoving: 1,
        cornerStrokeColor: "#3b82f6",
      });

      initialCanvas.setWidth(initialContainer.offsetWidth);
      initialCanvas.setHeight(initialContainer.offsetHeight);

      const initialWorkspace = createClipShape(
        canvasShape,
        initialContainer.offsetWidth,
        initialContainer.offsetHeight,
      );
      (initialWorkspace as any).isSystemObject = true;

      initialCanvas.add(initialWorkspace);
      initialCanvas.centerObject(initialWorkspace);
      initialCanvas.clipPath = initialWorkspace;

      // 🔹 Convert inches → scale factors relative to canvas size
      const DPI = 96; // Typical screen pixel density (96 px per inch)
      const CALIBRATION_FACTOR = 1.15; // Adjustment factor for screen calibration

      const outerInsetPx =
        scaleFactor.outerScaleFactorInches * DPI * CALIBRATION_FACTOR;
      const innerInsetPx =
        scaleFactor.innerScaleFactorInches * DPI * CALIBRATION_FACTOR;

      const size = Math.min(
        initialContainer.offsetWidth,
        initialContainer.offsetHeight,
      );

      const outerScaleFactor = Math.max(0, 1 - (2 * outerInsetPx) / size);
      const innerScaleFactor = Math.max(0, 1 - (2 * innerInsetPx) / size);

      // 👉 Create a dotted border shape (non-selectable visual guide)
      const drawingBoundaryGuide = createDottedBorderShape(
        canvasShape,
        initialContainer.offsetWidth ?? 0,
        initialContainer.offsetHeight ?? 0,
      );
      (drawingBoundaryGuide as any).isSystemObject = true;

      // const drawingContentGuide = createDottedBorderShape(
      //   canvasShape,
      //   initialContainer.offsetWidth ?? 0,
      //   initialContainer.offsetHeight ?? 0
      // );

      // Match position and alignment with clip shape
      drawingBoundaryGuide.set({
        left:
          initialWorkspace.left! +
          (initialWorkspace.width! * (1 - outerScaleFactor)) / 2,
        top:
          initialWorkspace.top! +
          (initialWorkspace.height! * (1 - outerScaleFactor)) / 2,
        originX: initialWorkspace.originX!,
        originY: initialWorkspace.originY!,
        scaleX: outerScaleFactor,
        scaleY: outerScaleFactor,
      });

      // drawingContentGuide.set({
      //   left:
      //     drawingBoundaryGuide.left! +
      //     (drawingBoundaryGuide.width! * (1 - innerScaleFactor)) / 2,
      //   top:
      //     drawingBoundaryGuide.top! +
      //     (drawingBoundaryGuide.height! * (1 - innerScaleFactor)) / 2,
      //   originX: drawingBoundaryGuide.originX!,
      //   originY: drawingBoundaryGuide.originY!,
      //   scaleX: innerScaleFactor,
      //   scaleY: innerScaleFactor,
      // });

      // initialCanvas.add(drawingBoundaryGuide);
      // initialCanvas.centerObject(drawingBoundaryGuide);

      // initialCanvas.add(drawingContentGuide);
      // initialCanvas.centerObject(drawingContentGuide);

      setCanvas(initialCanvas);
      setContainer(initialContainer);

      initialStateReference.current = JSON.stringify(
        initialCanvas.toJSON(JSON_KEYS),
      );
      canvasHistoryRef.current = [initialStateReference.current];
      loadingRef.current = false;
      setHistoryIndex(0);
    },
    [
      canvasHistoryRef, // No need, this is from useRef
      setHistoryIndex, // No need, this is from useState
    ],
  );

  return {
    init,
    editor,
    setCanvasSelectorPopUp,
    setShowReloadHelp,
    showReloadHelp,
    canvasSelectorPopUp,
  };
};
