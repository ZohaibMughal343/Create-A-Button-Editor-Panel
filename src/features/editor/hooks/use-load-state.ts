import { fabric } from "fabric";
import { useEffect, useRef } from "react";

import { JSON_KEYS } from "@/features/editor/types";

interface UseLoadStateProps {
  autoZoom: () => void;
  canvas: fabric.Canvas | null;
  initialStateReference: React.MutableRefObject<string | undefined>;
  canvasHistoryRef: React.MutableRefObject<string[]>;
  setHistoryIndex: React.Dispatch<React.SetStateAction<number>>;
}

export const useLoadState = ({
  canvas,
  autoZoom,
  initialStateReference,
  canvasHistoryRef,
  setHistoryIndex,
}: UseLoadStateProps) => {
  const initialized = useRef(false);

  useEffect(() => {
    if (!canvas) return;

    if (!initialized.current && initialStateReference?.current && canvas) {
      const data = JSON.parse(initialStateReference.current);

      canvas.loadFromJSON(data, () => {
        const currentState = JSON.stringify(canvas.toJSON(JSON_KEYS));

        canvasHistoryRef.current = [currentState];
        setHistoryIndex(canvasHistoryRef.current.length - 1);
        autoZoom();
      });
      initialized.current = true;
    }
  }, [
    canvas,
    autoZoom,
    initialStateReference, // no need, this is a ref
    canvasHistoryRef, // no need, this is a ref
    setHistoryIndex, // no need, this is a dispatch
  ]);
};
