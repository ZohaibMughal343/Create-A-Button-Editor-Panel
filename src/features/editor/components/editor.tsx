"use client";

import { fabric } from "fabric";
import React, { useCallback, useEffect, useRef, useState } from "react";

import { ResponseType } from "@/features/projects/api/use-get-project";
// import { useUpdateProject } from "@/features/projects/api/use-update-project";

import { ActiveTool, FONT_SIZE, selectionDependentTools, selectionInDependentTools } from "@/features/editor/types";
import { Navbar } from "@/features/editor/components/navbar";
import { Footer } from "@/features/editor/components/footer";
import { useEditor } from "@/features/editor/hooks/use-editor";
import { Sidebar } from "@/features/editor/components/sidebar";
import { Toolbar } from "@/features/editor/components/toolbar";
import { ShapeSidebar } from "@/features/editor/components/shape-sidebar";
import { FillColorSidebar } from "@/features/editor/components/fill-color-sidebar";
import { StrokeColorSidebar } from "@/features/editor/components/stroke-color-sidebar";
import { StrokeWidthSidebar } from "@/features/editor/components/stroke-width-sidebar";
import { OpacitySidebar } from "@/features/editor/components/opacity-sidebar";
import { TextSidebar } from "@/features/editor/components/text-sidebar";
import { FontSidebar } from "@/features/editor/components/font-sidebar";
import { FontSizeSidebar } from "@/features/editor/components/font-size-sidebar";
import { ImageSidebar } from "@/features/editor/components/image-sidebar";
import { FilterSidebar } from "@/features/editor/components/filter-sidebar";
import { DrawSidebar } from "@/features/editor/components/draw-sidebar";
import { AiSidebar } from "@/features/editor/components/ai-sidebar";
import { TemplateSidebar } from "@/features/editor/components/template-sidebar";
import { RemoveBgSidebar } from "@/features/editor/components/remove-bg-sidebar";
import { SettingsSidebar } from "@/features/editor/components/settings-sidebar";
import { CurveTextSidebar } from "./curve-sidebar";
import { SelectCanvasShapePopUpModel } from "./SelectCanvasShapePopUpModel";
import { useCanvasShape } from "@/context/CanvasShapeContext";
import { withFontLoader } from "@/components/HOC/FontLoaderHOC";
import { FeedbackButton } from "./FeedbackButton";
import { FeedBackWidget } from "./FeedBackWidget";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface EditorProps {
  // @ts-ignore
  initialData: ResponseType["data"];
  confirmReplaceFreeProject: () => Promise<unknown>;
  confirmReplacePaidProject: () => Promise<unknown>;
  shapeChangeConfirm: () => Promise<unknown>;
  tSizeChangeConfirm: () => Promise<unknown>;
}

// ─────────────────────────────────────────────────────────────────────────────
// HELP POPUP (shows only on hard reload)
// ─────────────────────────────────────────────────────────────────────────────
const EditorHelpPopup = ({ onClose }: { onClose: () => void }) => (
  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm">
    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-6 py-4">
        <h2 className="text-2xl font-bold text-gray-900">Welcome to the CAB Editor Panel</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X className="size-6" />
        </button>
      </div>

      {/* Content */}
      <div className="p-6 text-sm text-gray-700">
        <p className="mb-4 font-medium">Here&apos;s how to get the most out of this panel:</p>
        <ul className="space-y-3 text-[15px]">
          <li className="flex gap-3">
            <span className="text-emerald-600 mt-1">•</span>
            <span><strong>Choose your shape</strong> (Circle / Square) from the top toolbar</span>
          </li>
          <li className="flex gap-3">
            <span className="text-emerald-600 mt-1">•</span>
            <span>Adjust <strong>button size</strong> - live pricing updates instantly in the Buy Now button</span>
          </li>
          <li className="flex gap-3">
            <span className="text-emerald-600 mt-1">•</span>
            <span>Use the left sidebar tools to add text, images, shapes &amp; effects</span>
          </li>
          <li className="flex gap-3">
            <span className="text-emerald-600 mt-1">•</span>
            <span>Real-time pricing + discount is shown in the navbar</span>
          </li>
          <li className="flex gap-3">
            <span className="text-emerald-600 mt-1">•</span>
            <span>Click <strong>Buy Now</strong> to save preview and go to checkout</span>
          </li>
          <li className="flex gap-3">
            <span className="text-emerald-600 mt-1">•</span>
            <span>Undo / Redo and Export options are always available</span>
          </li>
        </ul>
      </div>

      {/* Footer */}
      <div className="border-t px-6 py-4 flex justify-end gap-3">
        <Button onClick={onClose} className="px-8">
          Got it, thanks!
        </Button>
      </div>
    </div>
  </div>
);

const EditorBoundaryComponent = ({
  canvas,
}: {
  canvas: fabric.Canvas | undefined;
}) => {
  const boundaryRef = useRef<HTMLDivElement | null>(null);
  const { selectedShape, selectedShapeScaleFactor } = useCanvasShape();

  const [canvasShapeScaleFactorInPx, setCanvasShapeScaleFactorInPx] = useState<{
    width: number;
    height: number;
  }>({ width: 0, height: 0 });

  useEffect(() => {
    if (!canvas) return;

    const updateShapeBounds = () => {
      if (!boundaryRef.current) return;

      const visualBounds = boundaryRef.current?.getBoundingClientRect();
      const canvasEl = canvas.getElement();
      const canvasRect = canvasEl.getBoundingClientRect();
      const vpt = canvas.viewportTransform!;

      const scaleX = vpt[0];
      const scaleY = vpt[3];

      const htmlDivBoundaryElement = {
        left: 0,
        top: 0,
        width: 0,
        height: 0,
      };

      htmlDivBoundaryElement.left = (visualBounds.left - canvasRect.left - vpt[4]) / scaleX;
      htmlDivBoundaryElement.top = (visualBounds.top - canvasRect.top - vpt[5]) / scaleY;
      htmlDivBoundaryElement.width = visualBounds.width / scaleX;
      htmlDivBoundaryElement.height = visualBounds.height / scaleY;

      localStorage.setItem("visualBounds", JSON.stringify(htmlDivBoundaryElement));

      const shape = canvas
        .getObjects()
        .find((obj) => obj.type === selectedShape);

      if (shape) {
        setCanvasShapeScaleFactorInPx({
          width: shape.getBoundingRect().width,
          height: shape.getBoundingRect().height,
        });
      }
    };

    canvas.on("after:render", updateShapeBounds);

    return () => {
      canvas.off("after:render", updateShapeBounds);
    };
  }, [canvas, selectedShape]);

  // Convert inches to pixels with calibration factor
  const DPI = 96;
  const CALIBRATION_FACTOR = 0.85; // Adjustment factor for screen calibration

  // Safely handle undefined or zero inputs
  const outerInsetPx =
    (selectedShapeScaleFactor?.outerScaleFactorInches || 0) *
    DPI *
    CALIBRATION_FACTOR;
  const innerInsetPx =
    (selectedShapeScaleFactor?.innerScaleFactorInches || 0) *
    DPI *
    CALIBRATION_FACTOR;

  const size = Math.min(
    canvasShapeScaleFactorInPx?.width || 0,
    canvasShapeScaleFactorInPx?.height || 0
  );

  const outerScaleFactor = Math.max(0, 1 - (2 * outerInsetPx) / size);
  const innerScaleFactor = Math.max(0, 1 - (2 * innerInsetPx) / size);

  return (
    <div className="absolute lg:top-[56px] top-0 left-0 w-full lg:h-[calc(100%-108px)] h-[calc(100%-300px)] flex items-center justify-center pointer-events-none z-50">
      <div
        id="boundary-face-line"
        ref={boundaryRef}
        className="border-2 border-[#1A1A1A]/45 border-dashed pointer-events-none flex items-center justify-center"
        style={{
          width: canvasShapeScaleFactorInPx.width,
          height: canvasShapeScaleFactorInPx.height,
          borderRadius: selectedShape === "circle" ? "50%" : "0%",
          transform: `scale(${selectedShapeScaleFactor?.outerScaleFactorInches})`,
        }}
      >
        {/* <div
          className="border-2 border-[#1A1A1A]/45 border-dashed pointer-events-none flex items-center justify-center"
          style={{
            width: canvasShapeScaleFactorInPx.width,
            height: canvasShapeScaleFactorInPx.height,
            borderRadius: selectedShape === "circle" ? "50%" : "0%",
            transform: `scale(${selectedShapeScaleFactor?.innerScaleFactorInches})`,
          }}
        /> */}
      </div>
    </div>
  );
};

export const Editor = withFontLoader(
  ({
    initialData,
    confirmReplaceFreeProject,
    confirmReplacePaidProject,
    shapeChangeConfirm,
    tSizeChangeConfirm,
  }: EditorProps) => {
    const { initialPromptRef, selectedShape, setIsTemplateReferID } = useCanvasShape();
    // const { mutate } = useUpdateProject(initialData.id);
    const [isFeedbackEnabled, setIsFeedbackEnabled] = useState<boolean>(false);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const debouncedSave = useCallback(
      // debounce((values: { json: string; height: number; width: number }) => {
      //   mutate(values);
      // }, 500),
      () => { },
      []
      // [mutate]
    );

    const [activeTool, setActiveTool] = useState<ActiveTool>("select");

    const onClearSelection = useCallback(() => {
      if (selectionDependentTools.includes(activeTool)) {
        setActiveTool("select");
      }
    }, [activeTool]);

    const {
      init, editor,
      setCanvasSelectorPopUp,
      setShowReloadHelp,
      showReloadHelp,
      canvasSelectorPopUp,
    } = useEditor({
      defaultState: initialData.json,
      defaultWidth: 500,
      defaultHeight: 500,
      clearSelectionCallback: onClearSelection,
      saveCallback: debouncedSave,
    });

    const onChangeActiveTool = useCallback((tool: ActiveTool) => {
      if (activeTool === "draw") {
        editor?.disableDrawingMode();
        return setActiveTool(tool);
      }

      if (tool === activeTool) {
        return setActiveTool("select");
      }
      setActiveTool(tool);
    }, [editor, activeTool]);

    const onChangeDrawerTool = useCallback((tool: ActiveTool) => {
      editor?.enableDrawingMode();
      onChangeActiveTool(tool);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editor, activeTool]);

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (!canvasRef.current) return; // Uncaught TypeError: Cannot read properties of null (reading 'clearRect')

      const canvas = new fabric.Canvas(canvasRef.current, {
        controlsAboveOverlay: true,
        preserveObjectStacking: true,
      });

      init({
        initialCanvas: canvas,
        initialContainer: containerRef.current!,
        canvasShape: selectedShape ?? "circle",
      });
      canvas.disposed = false; // custom flag to track disposal

      return () => {
        canvas.dispose(); // synchronous cleanup, safe to call even if already disposed
        canvas.disposed = true; // custom flag to prevent future interactions after dispose
      }
    }, [init, selectedShape]);

    useEffect(() => {
      if (!editor?.canvas) return;

      const canvas = editor.canvas;

      const handleSelectionChange = () => {
        if (!selectionDependentTools.includes(activeTool)) {
          setActiveTool("select");
        }
      };

      canvas.on("selection:created", handleSelectionChange);
      canvas.on("selection:updated", handleSelectionChange);
      canvas.on("selection:cleared", handleSelectionChange);

      return () => {
        canvas.off("selection:created", handleSelectionChange);
        canvas.off("selection:updated", handleSelectionChange);
        canvas.off("selection:cleared", handleSelectionChange);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editor]);

    useEffect(() => {
      if (!editor?.canvas) return;

      // This was trying to clear selection when switching tools
      // But your onChangeActiveTool already handles draw mode,
      // and selectionDependentTools should allow selection to stay

      if (selectionInDependentTools.includes(activeTool)) {
        editor.canvas.discardActiveObject().renderAll();
      }
    }, [activeTool, editor]);

    // ── Detect hard reload (F5 / Ctrl+Shift+R / Cmd+Shift+R) ─────────────────
    useEffect(() => {
      const navigationEntry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;

      // TYPE_RELOAD = 1 (covers both soft and hard reload)
      if (navigationEntry?.type === "reload") {
        setShowReloadHelp(true);
      }
    }, [setShowReloadHelp]);

    // Clear templateId from localStorage when canvas has no content objects (user cleared everything)
    useEffect(() => {
      if (!editor?.canvas) return;
      const canvas = editor.canvas;

      const getContentObjectCount = () =>
        canvas.getObjects().filter((object: fabric.Object & { isGuideLine?: boolean; isSystemObject?: boolean }) => {
          return !object.isGuideLine && !object.isSystemObject && object.type !== "circle";
        }).length;

      const syncTemplateIdToCanvas = () => {
        const count = getContentObjectCount();
        if (count === 0) {
          localStorage.removeItem("templateId");
        }
      };

      canvas.on("object:added", syncTemplateIdToCanvas);
      canvas.on("object:removed", syncTemplateIdToCanvas);
      syncTemplateIdToCanvas();

      return () => {
        canvas.off("object:added", syncTemplateIdToCanvas);
        canvas.off("object:removed", syncTemplateIdToCanvas);
      };
    }, [editor]);

    useEffect(() => {
      if (!editor?.canvas) return;
      const canvas = editor.canvas;

      const handleFontSizeChange = (e: fabric.IEvent) => {
        if (!e.target || !e.transform) return;

        const target = e.target;
        if (!target || !(target instanceof fabric.Textbox || target instanceof fabric.IText || target instanceof fabric.Text)) return;

        // Current temporary scale from the just-finished transform
        const appliedScaleX = target.scaleX || 1;
        const appliedScaleY = target.scaleY || 1;

        if (Math.abs(appliedScaleX - 1) < 0.001 && Math.abs(appliedScaleY - 1) < 0.001) return; // no change

        // Use scaleY for text (height-driven) or average
        const appliedScale = (appliedScaleX + appliedScaleY) / 2;

        // @ts-ignore
        const baseFontSize = target.fontSize || FONT_SIZE;
        const newFontSize = Math.round(baseFontSize * appliedScale);

        // Apply new font size
        editor.changeFontSize(newFontSize);

        // Reset scales to 1 so future scalings start fresh and visual size = fontSize
        target.set({ scaleX: 1, scaleY: 1 });

        // Clear text caches (important after fontSize change)
        target.dirty = true;
        target.initDimensions();

        canvas.requestRenderAll();
      };

      canvas.on("object:modified", handleFontSizeChange);

      return () => {
        canvas.off("object:modified", handleFontSizeChange);
      };
    }, [editor]);

    useEffect(() => {
      localStorage.removeItem("checkoutData");
      localStorage.removeItem("checkoutForm");
    }, []);

    return (
      <div className="h-full flex flex-col">
        <Navbar
          id={initialData.id}
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        {canvasSelectorPopUp && initialPromptRef.current && !showReloadHelp && (
          <SelectCanvasShapePopUpModel editor={editor} initialPromptRef={initialPromptRef} canvasSelectorPopUp={canvasSelectorPopUp} setCanvasSelectorPopUp={setCanvasSelectorPopUp} />
        )}
        {showReloadHelp &&
          <EditorHelpPopup onClose={() => setShowReloadHelp(false)} />
        }
        <div className="absolute lg:h-[calc(100%-68px)] h-[calc(100%-65px)] overflow-hidden w-full lg:top-[68px] top-[65px] flex lg:flex-row flex-col-reverse mt-auto">
          <Sidebar
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
            onChangeDrawerTool={onChangeDrawerTool}
          />
          <FeedbackButton onClick={() => setIsFeedbackEnabled(true)} isOpen={isFeedbackEnabled} />
          <FeedBackWidget isOpen={isFeedbackEnabled} onClose={() => setIsFeedbackEnabled(false)} />
          <ShapeSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <FillColorSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <StrokeColorSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <StrokeWidthSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <OpacitySidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <TextSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <FontSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <FontSizeSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <CurveTextSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <ImageSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <TemplateSidebar
            editor={editor}
            activeTool={activeTool}
            confirmReplaceFreeProject={confirmReplaceFreeProject}
            setCanvasSelectorPopUp={setCanvasSelectorPopUp}
            onChangeActiveTool={onChangeActiveTool}
            setIsTemplateReferID={setIsTemplateReferID}
            confirmReplacePaidProject={confirmReplacePaidProject}
          />
          <FilterSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <AiSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <RemoveBgSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <DrawSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <SettingsSidebar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
          />
          <main className="bg-muted flex-1 overflow-auto relative flex flex-col">
            <Toolbar
              key={JSON.stringify(editor?.canvas.getActiveObject())}
              editor={editor}
              activeTool={activeTool}
              onChangeActiveTool={onChangeActiveTool}
              triggerCanvasShapeConfirmation={shapeChangeConfirm}
              triggerCanvasTSizeConfirmation={tSizeChangeConfirm}
            />
            <EditorBoundaryComponent canvas={editor?.canvas} />
            <div
              className="flex lg:h-[calc(100%-108px)] h-[calc(100%-300px)] bg-muted"
              ref={containerRef}
            >
              <canvas ref={canvasRef} />
            </div>
            <Footer editor={editor} />
          </main>
        </div>
      </div>
    );
  }
);
