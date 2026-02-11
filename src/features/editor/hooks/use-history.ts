import { fabric } from "fabric";
import { useCallback, useEffect, useRef, useState } from "react";
import { JSON_KEYS } from "@/features/editor/types";

interface UseHistoryProps {
  canvas: fabric.Canvas | null;
  saveCallback?: (values: {
    json: string;
    height: number;
    width: number;
  }) => void;
  autoZoom: () => void;
  loadingRef: React.MutableRefObject<boolean>;
}

// utils inside your hook file
function hasValidContext(c?: fabric.Canvas | null) {
  if (!c) return false;
  // Fabric stores a context in contextContainer (internal), and the DOM canvas element is lowerCanvasEl
  const ctx = (c as any).contextContainer ?? c.lowerCanvasEl?.getContext?.('2d');
  if (!ctx) return false;
  // ensure canvas element is still in DOM
  const el = (c as any).lowerCanvasEl as HTMLCanvasElement | undefined;
  if (!el) return !!ctx; // If no element, still allow if context exists
  return document.contains(el);
}

function safeRender(c?: fabric.Canvas | null) {
  if (!hasValidContext(c)) return;
  c!.renderAll();
}

/**
 * 🧹 Ensures all text.path are valid fabric.Path instances
 * to prevent .toObject() / .isNotVisible() errors.
 */
function sanitizeCanvasPaths(canvas: fabric.Canvas) {
  if (!canvas) return;

  canvas.getObjects().forEach((object: any) => {
    if (object.type === "textbox" && object.path) {
      const p = object.path;

      // ✅ Already valid
      if (p instanceof fabric.Path) return;

      try {
        const pathData = p?.path ?? p;

        if (
          Array.isArray(pathData) &&
          pathData.length >= 2 &&
          pathData[0][0] === "M" &&
          pathData[1][0] === "Q"
        ) {
          const startX = pathData[0][1] ?? -150;
          const controlY = pathData[1][2] ?? 100;
          const endX = pathData[1][3] ?? 150;
          const pathString = `M ${startX} 0 Q 0 ${controlY} ${endX} 0`;

          const curvePath = new fabric.Path(pathString, {
            fill: "black",
            stroke: "",
            selectable: false,
            evented: false,
            visible: false,
          });

          object.set({
            path: curvePath,
            pathStartOffset: 0.5,
          });
        } else {
          object.set({
            path: null,
            pathStartOffset: 0,
          });
        }
      } catch (err) {
        console.warn("⚠️ Path sanitize failed for", object.text, err);
        object.set({
          path: null,
          pathStartOffset: 0,
        });
      }
    }
  });

  // canvas.renderAll();
  safeRender(canvas);
}

export const useHistory = ({
  canvas,
  saveCallback,
  autoZoom,
  loadingRef,
}: UseHistoryProps) => {
  const [historyIndex, setHistoryIndex] = useState(0);
  const canvasHistoryRef = useRef<string[]>([]);
  const skipSave = useRef(false);

  const canUndo = useCallback(() => {
    autoZoom();
    return historyIndex > 0;
  }, [autoZoom, historyIndex]);

  const canRedo = useCallback(() => {
    autoZoom();
    return historyIndex < canvasHistoryRef.current.length - 1;
  }, [autoZoom, historyIndex]);

  const removeGuidelines = () => {
    if (!canvas) return;
    canvas.getObjects().forEach((object) => {
      if (object.stroke === "#0365d7" && object.selectable === false) {
        canvas.remove(object);
      }
    });
    canvas.renderAll();
  };

  const removeDegree = () => {
    if (!canvas) return;
    canvas.getObjects().forEach((object) => {
      if (object.fill === "#000" && object.selectable === false) {
        object.set({ opacity: 0 });
      }
    });
    canvas.renderAll();
  };

  // ✅ Save current canvas state (with sanitization)
  const save = useCallback(
    (skip = false) => {
      if (!canvas) return;

      sanitizeCanvasPaths(canvas!); // <-- 🧩 FIX: ensure valid paths

      const currentState = canvas.toJSON(JSON_KEYS);
      const json = JSON.stringify(currentState);

      if (!skip && !skipSave.current && !loadingRef.current) {
        // remove all "future" history
        if (historyIndex < canvasHistoryRef.current.length - 1) {
          canvasHistoryRef.current = canvasHistoryRef.current.slice(
            0,
            historyIndex + 1
          );
        }
        // Prevent duplicate consecutive states
        const lastState =
          canvasHistoryRef.current[canvasHistoryRef.current.length - 1];
        if (lastState === json) return;

        console.log(canvasHistoryRef.current);
        canvasHistoryRef.current.push(json);
        setHistoryIndex(canvasHistoryRef.current.length - 1);
      }

      const workspace = canvas
        .getObjects()
        .find((object) => object.name === "clip");
      const height = workspace?.height || 0;
      const width = workspace?.width || 0;

      saveCallback?.({ json, height, width });
    },
    [canvas, historyIndex, loadingRef, saveCallback]
  );

  const renderRef = useRef<typeof save | null>(save);

  useEffect(() => {
    renderRef.current = save;
  }, [save]);

  // ✅ Undo
  const undo = useCallback(() => {
    if (canUndo()) {
      skipSave.current = true;
      canvas?.clear().renderAll();

      const previousIndex = historyIndex - 1;
      const previousState = JSON.parse(canvasHistoryRef.current[previousIndex]);

      canvas?.loadFromJSON(previousState, () => {
        sanitizeCanvasPaths(canvas!); // 🧩 FIX paths after load
        removeGuidelines();
        removeDegree();
        canvas.renderAll();
        setHistoryIndex(previousIndex);
        skipSave.current = false;
      });
    }
  }, [canUndo, canvas, historyIndex]);

  // ✅ Redo
  const redo = useCallback(() => {
    if (canRedo()) {
      skipSave.current = true;
      canvas?.clear().renderAll();

      const nextIndex = historyIndex + 1;
      const nextState = JSON.parse(canvasHistoryRef.current[nextIndex]);

      canvas?.loadFromJSON(nextState, () => {
        sanitizeCanvasPaths(canvas!); // 🧩 FIX paths after load
        removeGuidelines();
        canvas.renderAll();
        setHistoryIndex(nextIndex);
        skipSave.current = false;
      });
    }
  }, [canvas, historyIndex, canRedo]);

  useEffect(() => {
    console.log("historyIndex", historyIndex);
    console.log("canvasHistoryRef", canvasHistoryRef);
  }, [historyIndex]);

  // ✅ Groups
  const group = useCallback(() => {
    if (!canvas) return;

    const active = canvas?.getActiveObject();
    if (!active || active.type !== "activeSelection") return;

    // Proper type assertion — this is the correct & safe way
    const group = (active as fabric.ActiveSelection).toGroup();

    // @ts-ignore Fabric.js types are outdated for ActiveSelection
    canvas?.setActiveObject(group);
    canvas?.requestRenderAll();
  }, [canvas]);

  // ✅ UnGroups
  const unGroup = useCallback(() => {
    if (!canvas) return;

    const active = canvas?.getActiveObject();
    if (!active || active.type !== "group") return;

    // @ts-ignore Fabric.js types are outdated for ActiveSelection
    active?.toActiveSelection();
    canvas?.requestRenderAll();
  }, [canvas]);

  return {
    save: renderRef.current!,
    canUndo,
    canRedo,
    undo,
    redo,
    group,
    unGroup,
    setHistoryIndex,
    canvasHistoryRef,
  };
};
