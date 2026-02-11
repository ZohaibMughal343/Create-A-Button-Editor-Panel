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

interface EditorProps {
  initialData: ResponseType["data"];
  confirmReplaceFreeProject: () => Promise<unknown>;
  confirmReplacePaidProject: () => Promise<unknown>;
  shapeChangeConfirm: () => Promise<unknown>;
  tSizeChangeConfirm: () => Promise<unknown>;
}

const EditorBoundaryComponent = ({
  canvas,
}: {
  canvas: fabric.Canvas | undefined;
}) => {
  const { selectedShape, selectedShapeScaleFactor } = useCanvasShape();

  const [canvasShapeScaleFactorInPx, setCanvasShapeScaleFactorInPx] = useState<{
    width: number;
    height: number;
  }>({ width: 0, height: 0 });

  useEffect(() => {
    if (!canvas) return;

    const updateShapeBounds = () => {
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
  const CALIBRATION_FACTOR = 1; // Adjustment factor for screen calibration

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

  console.table({
    size,
    outerInsetPx,
    innerInsetPx,
    outerScaleFactor,
    innerScaleFactor,
  });

  return (
    <div className="absolute inset-0 h-[calc(100%-300px)] lg:h-full flex items-center justify-center pointer-events-none z-50">
      <div
        className="border-2 border-[#1A1A1A]/45 border-dashed pointer-events-none flex items-center justify-center"
        style={{
          width: size * outerScaleFactor,
          height: size * outerScaleFactor,
          borderRadius: selectedShape === "circle" ? "50%" : "0%",
        }}
      >
        <div
          className="border-2 border-[#1A1A1A]/45 border-dashed pointer-events-none flex items-center justify-center"
          style={{
            width: size * innerScaleFactor,
            height: size * innerScaleFactor,
            borderRadius: selectedShape === "circle" ? "50%" : "0%",
          }}
        />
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
    const { initialPromptRef, selectedShape } = useCanvasShape();
    // const { mutate } = useUpdateProject(initialData.id);
    const [selectCanvasShapePopUp, setSelectCanvasShapePopUp] = useState<boolean>(false);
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

    const { init, editor } = useEditor({
      defaultState: initialData.json,
      defaultWidth: 500,
      defaultHeight: 500,
      clearSelectionCallback: onClearSelection,
      saveCallback: debouncedSave,
    });

    const onChangeActiveTool = useCallback((tool: ActiveTool) => {
      if (tool === activeTool) {
        return setActiveTool("select");
      }
      setActiveTool(tool);
    }, [activeTool]);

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
        canvasShape: selectedShape!,
        // scaleFactor: selectedShapeScaleFactor,
      });

      return () => {
        canvas.dispose();
      };
    }, [init, selectedShape]);

    useEffect(() => {
      if (!editor?.canvas) return;

      const canvas = editor.canvas;

      const handleSelectionChange = () => {
        // Only switch to "select" tool automatically if we're in a tool
        // that should NOT persist when something is selected (like templates, draw, etc.)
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
      // localStorage.removeItem("product-size-scale-factor");
    }, []);

    return (
      <div className="h-full flex flex-col">
        <Navbar
          id={initialData.id}
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        {selectCanvasShapePopUp && initialPromptRef.current && (
          <SelectCanvasShapePopUpModel editor={editor} initialPromptRef={initialPromptRef} />
        )}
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
            onChangeActiveTool={onChangeActiveTool}
            setSelectCanvasShapePopUp={setSelectCanvasShapePopUp}
            confirmReplaceFreeProject={confirmReplaceFreeProject}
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
              // setCanvasShape={setCanvasShape}
              onChangeActiveTool={onChangeActiveTool}
              triggerCanvasShapeConfirmation={shapeChangeConfirm}
              triggerCanvasTSizeConfirmation={tSizeChangeConfirm}
            />
            {/* <EditorBoundaryComponent canvas={editor?.canvas} /> */}
            <div
              className="flex lg:h-[calc(100%-114px)] h-[calc(100%-300px)] bg-muted"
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
