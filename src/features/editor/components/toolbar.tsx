import { useEffect, useMemo, useRef, useState } from "react";

import { FaBold, FaItalic, FaStrikethrough, FaUnderline } from "react-icons/fa";
import { TbColorFilter } from "react-icons/tb";
import { CgDropOpacity } from "react-icons/cg";
import {
  ArrowUp,
  ArrowDown,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Trash,
  ALargeSmall,
  Spline,
  Copy,
  Layers,
  Layers2,
  SquaresExclude,
} from "lucide-react";

import { downloadFile, isTextType, isGroupedType } from "@/features/editor/utils";
import {
  ActiveTool,
  Editor,
  FONT_SIZE,
  FONT_WEIGHT,
  VECTOR_OBJECT_TYPES,
} from "@/features/editor/types";

import { isEqual } from 'lodash';
import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { useCanvasShape } from "@/context/CanvasShapeContext";

type CanvasShape = "circle" | "square" | "triangle";
interface IShapeOption {
  shape: string;
  shape_name: CanvasShape;
}

interface ToolbarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
  triggerCanvasShapeConfirmation: () => Promise<unknown>;
  triggerCanvasTSizeConfirmation: () => Promise<unknown>;
}

export const Toolbar = ({
  editor,
  activeTool,
  onChangeActiveTool,
  triggerCanvasShapeConfirmation,
  triggerCanvasTSizeConfirmation,
}: ToolbarProps) => {
  const initialFillColor = editor?.getActiveFillColor();
  const initialStrokeColor = editor?.getActiveStrokeColor();
  const initialFontFamily = editor?.getActiveFontFamily();
  const initialFontWeight = editor?.getActiveFontWeight() || FONT_WEIGHT;
  const initialFontStyle = editor?.getActiveFontStyle();
  const initialFontLinethrough = editor?.getActiveFontLinethrough();
  const initialFontUnderline = editor?.getActiveFontUnderline();
  const initialTextAlign = editor?.getActiveTextAlign();
  const initialFontSize = editor?.getActiveFontSize() || FONT_SIZE;
  const initialCurve = editor?.getActiveCurveText();

  const hasTriggeredSizeChange = useRef<boolean>(false);

  const {
    availableShapes,
    selectedShape,
    setSelectedShape,
    selectableShapeScaleFactorList,
    setSelectedShapeScaleFactor,
    selectedShapeScaleFactor,
  } = useCanvasShape();

  function Group() {
    if (!editor?.canvas) return;

    const active = editor?.canvas?.getActiveObject();
    if (!active || active.type !== 'activeSelection') return;

    // Proper type assertion — this is the correct & safe way
    const group = (active as fabric.ActiveSelection).toGroup();

    // @ts-ignore Fabric.js types are outdated for ActiveSelection
    editor?.canvas?.setActiveObject(group);
    editor?.canvas?.requestRenderAll();
  }

  function unGroup() {
    if (!editor?.canvas) return;

    const active = editor?.canvas?.getActiveObject();
    if (!active || active.type !== 'group') return;

    // @ts-ignore Fabric.js types are outdated for ActiveSelection
    active?.toActiveSelection();
    editor?.canvas?.requestRenderAll();
  }

  const onChangeGroup = (action: "grouped" | "ungrouped") => {
    action === "grouped" ? Group() : unGroup();
  }

  const [canvasShapeList, setCanvasShapeList] = useState<IShapeOption[]>([]);

  const [properties, setProperties] = useState({
    fillColor: initialFillColor,
    strokeColor: initialStrokeColor,
    fontFamily: initialFontFamily,
    fontWeight: initialFontWeight,
    fontStyle: initialFontStyle,
    fontLinethrough: initialFontLinethrough,
    fontUnderline: initialFontUnderline,
    textAlign: initialTextAlign,
    fontSize: initialFontSize,
    curve: initialCurve,
  });

  const selectedObject = editor?.selectedObjects[0];
  const selectedObjectType = editor?.selectedObjects[0]?.type;
  const isVectorShape = (object: fabric.Object) => VECTOR_OBJECT_TYPES.includes(object.type!);

  const isSvgGroup = selectedObject?.type === "group" &&
    (selectedObject as fabric.Group)._objects?.every(isVectorShape);

  const pathFills = useMemo(() => {
    if (!isSvgGroup || !selectedObject) return [];

    const vectorChildren = (selectedObject as fabric.Group)._objects.filter(isVectorShape);

    // return vectorChildren.length <= 12 ? vectorChildren : []
    return vectorChildren ?? [];
  }, [selectedObject, isSvgGroup]);

  const svgColorMapper = useMemo(() => {
    const colorGroups: Record<string, fabric.Object[]> = {};

    pathFills.forEach((pathFill) => {
      const color = pathFill.get("fill") || "none";
      if (typeof color === "string") {
        if (!colorGroups[color]) colorGroups[color] = [];
        colorGroups[color].push(pathFill);
      }
    })

    // return colorGroups ?? {};
    return Object.entries(colorGroups).length <= 12 ? colorGroups : {};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathFills]);

  useEffect(() => {
    if (!editor?.canvas) return;
    const canvas = editor.canvas;

    const handleSelectionUpdated = (e: any) => {
      const pathFills = e.selected?.[0]?._objects?.filter(isVectorShape);
      if (!pathFills) return;

      const colorGroups: Record<string, fabric.Object[]> = {};

      pathFills.forEach((pathFill: any) => {
        const color = pathFill.get("fill") || "none";
        if (typeof color === "string") {
          if (!colorGroups[color]) colorGroups[color] = [];
          colorGroups[color].push(pathFill);
        }
      })

      const pathFill: string = Object.keys(colorGroups)?.[0];
      editor?.setCurrentlyEditingPathIndex(pathFill)
    };
    canvas.on("selection:updated", handleSelectionUpdated);

    return () => {
      canvas.off("selection:updated", handleSelectionUpdated);
    };
  }, [editor, svgColorMapper]);

  const isText = isTextType(selectedObjectType);
  const isGrouped = isGroupedType(editor?.selectedObjects.every(object => object.type === "group") ? "grouped" : undefined);
  const isSingled = Array.isArray(editor?.selectedObjects) && editor.selectedObjects.length === 1 && !isGrouped;
  const isImage = selectedObjectType === "image";

  const onChangeTextAlign = (value: string) => {
    if (!selectedObject) {
      return;
    }

    editor?.changeTextAlign(value);
    setProperties((current) => ({
      ...current,
      textAlign: value,
    }));
  };

  const toggleBold = () => {
    if (!selectedObject) {
      return;
    }

    const newValue = properties.fontWeight > 500 ? 500 : 700;

    editor?.changeFontWeight(newValue);
    setProperties((current) => ({
      ...current,
      fontWeight: newValue,
    }));
  };

  const toggleItalic = () => {
    if (!selectedObject) {
      return;
    }

    const isItalic = properties.fontStyle === "italic";
    const newValue = isItalic ? "normal" : "italic";

    editor?.changeFontStyle(newValue);
    setProperties((current) => ({
      ...current,
      fontStyle: newValue,
    }));
  };

  const toggleLinethrough = () => {
    if (!selectedObject) {
      return;
    }

    const newValue = properties.fontLinethrough ? false : true;

    editor?.changeFontLinethrough(newValue);
    setProperties((current) => ({
      ...current,
      fontLinethrough: newValue,
    }));
  };

  const toggleUnderline = () => {
    if (!selectedObject) {
      return;
    }

    const newValue = properties.fontUnderline ? false : true;

    editor?.changeFontUnderline(newValue);
    setProperties((current) => ({
      ...current,
      fontUnderline: newValue,
    }));
  };

  // 🧩 Setup available shape list
  useEffect(() => {
    const shapes: IShapeOption[] = [
      { shape: "/circle-svgrepo-com.svg", shape_name: "circle" },
      { shape: "/rectangle-svgrepo-com.svg", shape_name: "square" },
      { shape: "/triangle-filled-svgrepo-com.svg", shape_name: "triangle" },
    ];

    const filteredShapes = shapes.filter((shape) =>
      availableShapes.some((s) => s.id === shape.shape_name)
    );

    setCanvasShapeList(filteredShapes);
  }, [availableShapes]);

  // // Local images - static or local cache
  // const shapes = [
  //   {
  //     shape: "/circle-svgrepo-com.svg",
  //     shape_name: "circle",
  //     shape_tags: [],
  //   },
  //   {
  //     shape: "/rectangle-svgrepo-com.svg",
  //     shape_name: "square",
  //     shape_tags: [],
  //   },
  //   {
  //     shape: "/triangle-filled-svgrepo-com.svg",
  //     shape_name: "triangle",
  //     shape_tags: [],
  //   },
  // ].filter((shape) => canvasShapeList.has(shape.shape_name));

  const onButtonIncheChange = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const scale: any = e.currentTarget.getAttribute("data-scale");
    if (!scale) return;

    if (!hasTriggeredSizeChange.current) {
      const ok = await triggerCanvasTSizeConfirmation();
      if (!ok) return;
    };
    hasTriggeredSizeChange.current = true;

    localStorage.setItem("canvas_size", scale);
    setSelectedShapeScaleFactor(JSON.parse(scale) || "null");
  };

  if (editor?.selectedObjects.length === 0) {
    return (
      <>
        <div className="shrink-0 min-h-[56px] border-b bg-white w-full flex items-center overflow-x-auto lg:static absolute bottom-0 left-0 z-[39] gap-x-2 flex-wrap">
          <div
            id="toolbar-button-shape"
            className="flex items-center justify-center gap-x-2 px-4 py-2">
            {canvasShapeList.map((shape) => (
              <div
                key={shape.shape_name}
              >
                <Hint label={shape.shape_name} side="bottom" sideOffset={5}>
                  <div className="flex flex-col items-center">
                    <Button
                      onClick={async () => {
                        if (selectedShape === shape.shape_name) return;

                        const ok = await triggerCanvasShapeConfirmation();
                        if (!ok) return;

                        editor?.clearCanvas();
                        editor?.changeCanvasShape(
                          shape.shape_name as CanvasShape
                        );
                        setSelectedShape(shape.shape_name);
                      }}
                      size="icon"
                      variant="ghost"
                      className={cn(
                        activeTool === "fill" && "bg-gray-100 border-none"
                      )}
                    >
                      <div className="relative rounded-sm lg:size-8 size-6">
                        <Image
                          fill
                          src={shape.shape}
                          alt={shape.shape_name}
                          className={cn(
                            "h-full w-full object-contain",
                            selectedShape === shape.shape_name && "border-2 border-primary",
                            selectedShape === shape.shape_name
                              ? shape.shape_name === "circle"
                                ? "rounded-full p-[2px]"
                                : "rounded-sm p-[1px]"
                              : "rounded-none border border-transparent"
                          )}
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        />
                      </div>
                    </Button>
                    <small className="hidden">{shape.shape_name}</small>
                  </div>
                </Hint>
              </div>
            ))}
          </div>
          <div className="flex items-center   justify-center">
            <div
              id="toolbar-button-sizes"
              className="flex lg:gap-3 overflow-x-auto gap-1 bg-[#F1F5F9] px-2 rounded-md py-1.5 flex-nowrap justify-center edit-size_button w-full">
              {selectableShapeScaleFactorList.map((sf, i) => (
                <Button
                  key={i}
                  variant={
                    isEqual(selectedShapeScaleFactor, sf) ? "default" : "outline"
                  }
                  size="sm"
                  data-scale={JSON.stringify(sf)}
                  onClick={onButtonIncheChange}
                  className="bottom-0 bg-n h-fit py-1 px-2 rounded-md transition-colors"
                >
                  {/* {sf.outerScaleFactorInches}″ / {sf.innerScaleFactorInches}″ */}
                  {sf.name}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="shrink-0 min-h-[56px] border-b bg-white w-full lg:flex lg:items-center lg:justify-center lg:overflow-x-auto grid grid-cols-4 lg:static absolute bottom-0 left-0 z-[39] p-2 gap-3">
      {/* Multi-color SVG Support – Show individual path colors */}
      {isSvgGroup && Object.keys(svgColorMapper).length >= 1 ? (
        <div className="flex items-center justify-center">
          <Hint
            label="SVG Colors - Click to edit each"
            side="bottom"
            sideOffset={5}
          >
            <div className="flex flex-row items-center">
              {Object.keys(svgColorMapper).map((pathFill, index) => (
                <Button
                  key={index}
                  onClick={() => {
                    activeTool !== "fill" ? onChangeActiveTool("fill") : null
                    editor?.setCurrentlyEditingPathIndex(pathFill);
                  }}
                  size="icon"
                  variant="ghost"
                  className={cn(
                    "hover:scale-110 transition-transform border-none shadow-lg shadow-slate-300 mx-[2px]",
                    activeTool === "fill" &&
                    editor?.currentlyEditingPathIndex === pathFill &&
                    "ring-2 ring-blue-500"
                  )}
                >
                  <div
                    className="size-6 rounded border-2 border-[#1A1A1A] border-opacity-65 hover:scale-110 transition-transform"
                    style={{
                      backgroundColor: pathFill || "#000000",
                    }}
                  />
                </Button>
              ))}
            </div>
          </Hint>
        </div>
      ) : isSvgGroup && Object.keys(svgColorMapper).length === 0 ? <></> : !isImage && (
        <div className="flex items-center justify-center">
          <Hint label="Color" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={() => onChangeActiveTool("fill")}
                size="icon"
                variant="ghost"
                className={cn(
                  "hover:scale-110 transition-transform border-none shadow-lg shadow-slate-300 mx-[2px]",
                  activeTool === "fill" && "bg-gray-100"
                )}
              >
                <div
                  className="size-6 rounded border-2 border-[#1A1A1A] border-opacity-65 shadow-md hover:scale-110 transition-transform"
                  style={{ backgroundColor: properties.fillColor }}
                />
              </Button>
              <small className="lg:hidden">Color</small>
            </div>
          </Hint>
        </div>
      )}
      {/* {!isText && (
        <div className="flex items-center  justify-center">
          <Hint label="Stroke color" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={() => onChangeActiveTool("stroke-color")}
                size="icon"
                variant="ghost"
                className={cn(
                  activeTool === "stroke-color" && "bg-gray-100"
                )}
              >
                <div
                  className="rounded-sm lg:size-4 size-6 border-2 bg-white"
                  style={{ borderColor: properties.strokeColor }}
                />
              </Button>
              <small className="lg:hidden">Stroke Color</small>
            </div>
          </Hint>
        </div>
      )} */}
      {/* {!isText && (
        <div className="flex items-center  justify-center">
          <Hint label="Stroke width" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={() => onChangeActiveTool("stroke-width")}
                size="icon"
                variant="ghost"
                className={cn(
                  activeTool === "stroke-width" && "bg-gray-100"
                )}
              >
                <BsBorderWidth className="lg:size-4 size-6" />
              </Button>
              <small className="lg:hidden text-center">Stroke Width</small>
            </div>
          </Hint>
        </div>
      )} */}
      {isText && (
        <div className="flex items-center  justify-center">
          <Hint label="Font" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={() => onChangeActiveTool("font")}
                size="icon"
                variant="ghost"
                className={cn(
                  "w-auto px-2 lg:text-sm text-lg",
                  activeTool === "font" && "bg-gray-100"
                )}
              >
                <div className="max-w-[100px] truncate">
                  {properties.fontFamily}
                </div>
                {/* <ChevronDown className="size-4 ml-2 shrink-0" /> */}
              </Button>
              <small className="lg:hidden">Font</small>
            </div>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center  justify-center">
          <Hint label="Bold" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={toggleBold}
                size="icon"
                variant="ghost"
                className={cn(properties.fontWeight > 500 && "bg-gray-100")}
              >
                <FaBold className="lg:size-4 size-6" />
              </Button>
              <small className="lg:hidden">Bold</small>
            </div>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center  justify-center">
          <Hint label="Italic" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={toggleItalic}
                size="icon"
                variant="ghost"
                className={cn(
                  properties.fontStyle === "italic" && "bg-gray-100"
                )}
              >
                <FaItalic className="lg:size-4 size-6" />
              </Button>
              <small className="lg:hidden">Italic</small>
            </div>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center  justify-center">
          <Hint label="Underline" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={toggleUnderline}
                size="icon"
                variant="ghost"
                className={cn(properties.fontUnderline && "bg-gray-100")}
              >
                <FaUnderline className="lg:size-4 size-6" />
              </Button>
              <small className="lg:hidden">Underline</small>
            </div>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center  justify-center">
          <Hint label="Strike" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={toggleLinethrough}
                size="icon"
                variant="ghost"
                className={cn(properties.fontLinethrough && "bg-gray-100")}
              >
                <FaStrikethrough className="lg:size-4 size-6" />
              </Button>
              <small className="lg:hidden">Linethrough</small>
            </div>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center  justify-center">
          <Hint label="Align left" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={() => onChangeTextAlign("left")}
                size="icon"
                variant="ghost"
                className={cn(properties.textAlign === "left" && "bg-gray-100")}
              >
                <AlignLeft className="lg:size-4 size-6" />
              </Button>
              <small className="lg:hidden">Left Align</small>
            </div>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center  justify-center">
          <Hint label="Align center" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={() => onChangeTextAlign("center")}
                size="icon"
                variant="ghost"
                className={cn(
                  properties.textAlign === "center" && "bg-gray-100"
                )}
              >
                <AlignCenter className="lg:size-4 size-6" />
              </Button>
              <small className="lg:hidden">Center Align</small>
            </div>
          </Hint>
        </div>
      )}
      {isText && (
        <div className="flex items-center  justify-center">
          <Hint label="Align right" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={() => onChangeTextAlign("right")}
                size="icon"
                variant="ghost"
                className={cn(
                  properties.textAlign === "right" && "bg-gray-100"
                )}
              >
                <AlignRight className="lg:size-4 size-6" />
              </Button>
              <small className="lg:hidden">Right Align</small>
            </div>
          </Hint>
        </div>
      )}
      {isText && (
        <>
          <div className="flex items-center  justify-center">
            <Hint label="Font Size" side="bottom" sideOffset={5}>
              <div className="flex flex-col items-center">
                <Button
                  onClick={() => onChangeActiveTool("fontSize")}
                  size="icon"
                  variant="ghost"
                  className={cn(
                    "w-auto px-2 text-lg",
                    activeTool === "fontSize" && "bg-gray-100"
                  )}
                >
                  <ALargeSmall className="lg:size-4 size-6" />
                </Button>
                <small className="lg:hidden">Font Size</small>
              </div>
            </Hint>
          </div>
          <div className="flex items-center  justify-center">
            <Hint label="Curve Text" side="bottom" sideOffset={5}>
              <div className="flex flex-col items-center">
                <Button
                  onClick={() => onChangeActiveTool("curveText")}
                  size="icon"
                  variant="ghost"
                  className={cn(
                    "w-auto px-2 text-lg",
                    activeTool === "curveText" && "bg-gray-100"
                  )}
                >
                  <Spline className="lg:size-4 size-6" />
                </Button>
                <small className="lg:hidden">Curve Text</small>
              </div>
            </Hint>
          </div>
        </>
      )}
      {isImage && (
        <div className="flex items-center  justify-center">
          <Hint label="Filters" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={() => onChangeActiveTool("filter")}
                size="icon"
                variant="ghost"
                className={cn(activeTool === "filter" && "bg-gray-100")}
              >
                <TbColorFilter className="lg:size-4 size-6" />
              </Button>
              <small className="lg:hidden">Filter</small>
            </div>
          </Hint>
        </div>
      )}
      {isImage && (
        <div className="flex items-center  justify-center">
          <Hint label="Remove background" side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={() => onChangeActiveTool("remove-bg")}
                size="icon"
                variant="ghost"
                className={cn(activeTool === "remove-bg" && "bg-gray-100")}
              >
                <SquaresExclude className="lg:size-4 size-6" />
              </Button>
              <small className="lg:hidden">Remove BG</small>
            </div>
          </Hint>
        </div>
      )}

      <div className="flex items-center  justify-center">
        <Hint label="Bring forward" side="bottom" sideOffset={5}>
          <div className="flex flex-col items-center">
            <Button
              onClick={() => editor?.bringForward()}
              size="icon"
              variant="ghost"
            >
              <ArrowUp className="lg:size-4 size-6" />
            </Button>
            <small className="lg:hidden">Forward</small>
          </div>
        </Hint>
      </div>

      <div className="flex items-center  justify-center">
        <Hint label="Send backwards" side="bottom" sideOffset={5}>
          <div className="flex flex-col items-center">
            <Button
              onClick={() => editor?.sendBackwards()}
              size="icon"
              variant="ghost"
            >
              <ArrowDown className="lg:size-4 size-6" />
            </Button>
            <small className="lg:hidden">Backward</small>
          </div>
        </Hint>
      </div>

      <div className="flex items-center justify-center">
        <Hint label="Opacity" side="bottom" sideOffset={5}>
          <div className="flex flex-col items-center">
            <Button
              onClick={() => onChangeActiveTool("opacity")}
              size="icon"
              variant="ghost"
              className={cn(activeTool === "opacity" && "bg-gray-100")}
            >
              <CgDropOpacity className="lg:size-4 size-6" opacity={0.75} />
            </Button>
            <small className="lg:hidden">Opacity</small>
          </div>
        </Hint>
      </div>

      <div className="flex items-center  justify-center">
        <Hint label="Duplicate" side="bottom" sideOffset={5}>
          <div className="flex flex-col items-center">
            <Button
              onClick={() => {
                editor?.onCopy();
                editor?.onPaste();
              }}
              size="icon"
              variant="ghost"
            >
              <Copy className="lg:size-4 size-6" />
            </Button>
            <small className="lg:hidden">Dublicate</small>
          </div>
        </Hint>
      </div>

      <div className="flex items-center  justify-center">
        <Hint label="Delete" side="bottom" sideOffset={5}>
          <div className="flex flex-col items-center">
            <Button
              onClick={() => editor?.delete()}
              size="icon"
              variant="ghost"
            >
              <Trash className="lg:size-4 size-6" />
            </Button>
            <small className="lg:hidden">Delete</small>
          </div>
        </Hint>
      </div>

      {!isSingled &&
        <div className="flex items-center justify-center">
          <Hint label={isGrouped ? "UnGroup" : "Group"} side="bottom" sideOffset={5}>
            <div className="flex flex-col items-center">
              <Button
                onClick={() => {
                  onChangeActiveTool("select");
                  onChangeGroup(isGrouped ? "ungrouped" : "grouped");
                }}
                size="icon"
                variant="ghost"
                className={cn(activeTool === "select" && "bg-gray-100")}
              >
                {isGrouped ? (
                  <Layers2 className="lg:size-4 size-6" />
                ) : (
                  <Layers className="lg:size-4 size-6" />
                )}
              </Button>
              <small className="lg:hidden">{isGrouped ? "UnGroup" : "Group"}</small>
            </div>
          </Hint>
        </div>
      }

      {/* <Button
        variant={"default"}
        className="ml-auto"
        onClick={() => {
          document.getElementById("file-upload")?.click();
        }}
      >
        Upload
        <input
          id="file-upload"
          type="file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file && file.type === "application/json") {
              const render = new FileReader();
              render.onload = (e) => {
                try {
                  const json = JSON.parse(render?.result as string);
                  editor?.canvas?.clear();
                  editor?.canvas?.loadFromJSON(json, () => {
                    editor?.canvas?.renderAll();
                  });
                } catch (error) {
                  console.error("Invalid JSON File: ", error);
                }
              };
              render.readAsText(file);
            } else {
              alert("Please upload a valid JSON file.");
            }
          }}
          accept=".json"
          multiple
          hidden
        />
      </Button> */}
    </div>
  );
};
