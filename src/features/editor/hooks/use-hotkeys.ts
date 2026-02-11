import { fabric } from "fabric";
import { useEvent } from "react-use";

interface UseHotkeysProps {
  canvas: fabric.Canvas | null;
  undo: () => void;
  redo: () => void;
  save: (skip?: boolean) => void;
  copy: () => void;
  paste: () => void;
  group: () => void;
  unGroup: () => void;
}

export const useHotkeys = ({
  canvas,
  undo,
  redo,
  save,
  copy,
  paste,
  group,
  unGroup
}: UseHotkeysProps) => {
  enum Direction {
    ABOVE = "above",
    DOWN = "down",
    LEFT = "left",
    RIGHT = "right"
  }
  const nudgeSelectedObjects = (direction: Direction, step = 1) => {
    if (!canvas) return;

    const activeObjects = canvas.getActiveObjects();
    if (!activeObjects.length) return;

    activeObjects.forEach((obj) => {
      switch (direction) {
        case Direction.ABOVE:
          obj.top! -= step;
          break;
        case Direction.DOWN:
          obj.top! += step;
          break;
        case Direction.LEFT:
          obj.left! -= step;
          break;
        case Direction.RIGHT:
          obj.left! += step;
          break;
      }

      obj.setCoords();
      canvas.renderAll();
    });
  }

  useEvent("keydown", (event) => {
    const isCtrlKey = event.ctrlKey || event.metaKey;
    const isBackspace = event.key === "Backspace";
    const isShiftKey = event.shiftKey;
    const isDelete = event.key === "Delete";
    const isInput = ["INPUT", "TEXTAREA"].includes(
      (event.target as HTMLElement).tagName,
    );

    if (isInput) return;

    const step = isShiftKey ? 100 : 1;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();

      switch (event.key) {
        case "ArrowUp":
          nudgeSelectedObjects(Direction.ABOVE, step);
          break;
        case "ArrowDown":
          nudgeSelectedObjects(Direction.DOWN, step);
          break;
        case "ArrowLeft":
          nudgeSelectedObjects(Direction.LEFT, step);
          break;
        case "ArrowRight":
          nudgeSelectedObjects(Direction.RIGHT, step);
          break;
      }
    }

    if (isBackspace || isDelete) {
      canvas?.remove(...canvas.getActiveObjects());
      canvas?.discardActiveObject();
    }

    if (isCtrlKey && event.key === "z") {
      event.preventDefault();
      undo();
    }

    if (isCtrlKey && event.key === "y") {
      event.preventDefault();
      redo();
    }

    if (isCtrlKey && event.key === "c") {
      event.preventDefault();
      copy();
    }

    if (isCtrlKey && event.key === "v") {
      event.preventDefault();
      paste();
    }

    if (isCtrlKey && event.key === "s") {
      event.preventDefault();
      save(true);
    }

    if (isCtrlKey && isShiftKey && event.key.toLowerCase() === "g") {
      event.preventDefault();
      group();
    }

    if (isCtrlKey && isShiftKey && event.key.toLowerCase() === 'u') {
      event.preventDefault();
      unGroup();
    }

    if (isCtrlKey && event.key === "a") {
      event.preventDefault();
      canvas?.discardActiveObject();

      const allObjects = canvas?.getObjects()
        .filter((object) => object.selectable);

      canvas?.setActiveObject(
        new fabric.ActiveSelection(allObjects, { canvas })
      );
      canvas?.renderAll();
    }
  });
};
