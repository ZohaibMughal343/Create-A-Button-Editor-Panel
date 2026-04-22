"use client";
import React, { useEffect, useState } from "react";
import { Square, Circle, Triangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Editor } from "../types";
import { useCanvasShape } from "@/context/CanvasShapeContext";

type CanvasShape = "circle" | "square" | "triangle";
interface IShapeOption {
  id: CanvasShape;
  name: string;
  icon: React.ElementType; // Component, not element
  description: string;
}

type SelectCanvasShapePopUpModelProps = {
  editor: Editor | undefined;
  canvasSelectorPopUp: boolean;
  initialPromptRef: React.MutableRefObject<boolean>
  setCanvasSelectorPopUp: React.Dispatch<React.SetStateAction<boolean>>;
};

// const shapes = [
//   {
//     id: "circle" as CanvasShape,
//     name: "Circle",
//     icon: Circle,
//     description: "Great for buttons and avatars",
//   },
//   {
//     id: "square" as CanvasShape,
//     name: "Square",
//     icon: Square,
//     description: "Perfect for boxes and frames",
//   },
//   {
//     id: "triangle" as CanvasShape,
//     name: "Triangle",
//     icon: Triangle,
//     description: "Ideal for arrows and pointers",
//   },
// ];

export const SelectCanvasShapePopUpModel = ({
  editor,
  canvasSelectorPopUp,
  setCanvasSelectorPopUp,
  initialPromptRef
}: SelectCanvasShapePopUpModelProps) => {
  const { availableShapes, selectedShape, setSelectedShape } = useCanvasShape();
  const [canvasShapeList, setCanvasShapeList] = useState<IShapeOption[]>([]);


  const handleShapeSelect = (canvasShape: CanvasShape) => {
    editor?.changeCanvasShape(canvasShape);
    setSelectedShape(canvasShape);
    initialPromptRef.current = false;
    setCanvasSelectorPopUp(false);
  };

  // Get product data
  useEffect(() => {
    setCanvasShapeList(
      [
        {
          id: "circle" as CanvasShape,
          name: "Circle",
          icon: Circle,
          description: "Great for buttons and avatars",
        },
        {
          id: "square" as CanvasShape,
          name: "Square",
          icon: Square,
          description: "Perfect for boxes and frames",
        },
        {
          id: "triangle" as CanvasShape,
          name: "Triangle",
          icon: Triangle,
          description: "Ideal for arrows and pointers",
        },
      ].filter((shape) => availableShapes.some((s) => s.id === shape.id))
    );
  }, [availableShapes]);

  return (
    <Dialog open={canvasSelectorPopUp} onOpenChange={setCanvasSelectorPopUp}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="sm:max-w-[500px] bg-popover border-border">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-primary">
            Select Canvas Shape
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Choose a shape to add to your canvas
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-6">
          {canvasShapeList.map((shape) => {
            const Icon = shape.icon;
            const isSelected = selectedShape === shape.id;

            return (
              <button
                key={shape.id}
                onClick={() => handleShapeSelect(shape.id)}
                className={`group relative flex flex-col items-center justify-center p-6 rounded-xl
                  border-2 transition-all duration-300 cursor-pointer
                  ${isSelected
                    ? "border-primary bg-primary/10 shadow-[var(--shadow-hover)]"
                    : "border-border hover:bg-secondary/80 hover:border-gray-400 hover:shadow-[var(--shadow-card)] hover:-translate-y-1"
                  }`}
              >
                <div
                  className={`mb-3 p-4 rounded-lg transition-all duration-300
                    ${isSelected
                      ? "bg-primary/80 text-primary-foreground"
                      : "bg-secondary text-primary/80 group-hover:bg-gray-400 group-hover:text-primary-foreground"
                    }`}
                >
                  <Icon className="h-8 w-8" />
                </div>
                <span
                  className={`font-semibold text-sm transition-colors group-hover:text-primary
                    ${isSelected ? "text-primary" : "text-foreground"}`}
                >
                  {shape.name}
                </span>
                <span className="text-xs text-muted-foreground text-center mt-1">
                  {shape.description}
                </span>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
};
