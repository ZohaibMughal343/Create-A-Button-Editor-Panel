"use client";

import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  Dispatch,
  SetStateAction,
} from "react";
import { LoadingScreen } from "@/components/ui/LoadingScreen";

// 🔹 Define supported shape types
export type CanvasShape = "circle" | "square" | "triangle";

export interface CanvasShapeItem {
  id: CanvasShape;
}

interface ScaleFactor {
  outerScaleFactorInches: number;
  innerScaleFactorInches: number;
  name: string;
  productWidth: number;
  productHeight: number;
  price: number;
}

// 🔹 Context value type
interface CanvasShapeContextType {
  initialPromptRef: React.MutableRefObject<boolean>;
  availableShapes: CanvasShapeItem[];
  setAvailableShapes: Dispatch<SetStateAction<CanvasShapeItem[]>>;
  selectedShape: CanvasShape | null;
  setSelectedShape: Dispatch<SetStateAction<CanvasShape | null>>;
  selectableShapeScaleFactorList: ScaleFactor[];
  setSelectedShapeScaleFactor: Dispatch<SetStateAction<ScaleFactor>>;
  selectedShapeScaleFactor: ScaleFactor;
  loading: boolean;
  error: string | null;
}

// 🔹 Create context
const CanvasShapeContext = createContext<CanvasShapeContextType | undefined>(
  undefined
);

// 🔹 Provider component
export const CanvasShapeProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const initialPromptRef = React.useRef<boolean>(true);
  const [availableShapes, setAvailableShapes] = useState<CanvasShapeItem[]>([]);
  const [selectedShape, setSelectedShape] = useState<CanvasShape | null>(null);
  const [selectableShapeScaleFactorList, setSelectableShapeScaleFactorList] =
    useState<ScaleFactor[]>([]);
  const [selectedShapeScaleFactor, setSelectedShapeScaleFactor] =
    useState<ScaleFactor>({
      outerScaleFactorInches: 0,
      innerScaleFactorInches: 0,
      name: "",
      productWidth: 0,
      productHeight: 0,
      price: 0,
    });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // 🔹 Fetch products and extract shapes + size data
  useEffect(() => {
    const fetchAvailableShapes = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}api/v1/products/all`
        );
        const json = await response.json();

        if (!response.ok)
          throw new Error(json.message || "Failed to fetch products");

        const validProducts = json.data.filter((p: any) =>
          ["circle", "square", "triangle"].includes(p.canvas_shape)
        );

        // 🔹 Unique shape list
        const shapeList: CanvasShapeItem[] = Array.from(
          new Set(validProducts.map((p: any) => p.canvas_shape))
        ).map((shape) => ({ id: shape }));

        setAvailableShapes(shapeList);
        if (shapeList.length > 0) setSelectedShape(shapeList[0].id);

        // 🔹 Build shape → size list map
        const scaleFactorMap: Record<CanvasShape, ScaleFactor[]> = {
          circle: [],
          square: [],
          triangle: [],
        };

        validProducts.forEach((p: any) => {
          if (Array.isArray(p.sizes)) {
            p.sizes.forEach((s: any) => {
              scaleFactorMap[p.canvas_shape as CanvasShape].push({
                outerScaleFactorInches: s.outerScaleFactorInches,
                innerScaleFactorInches: s.innerScaleFactorInches,
                name: s.name,
                productWidth: s.productWidth,
                productHeight: s.productHeight,
                price: s.price,
              });
            });
          }
        });

        if (selectedShape && scaleFactorMap[selectedShape]) {
          setSelectableShapeScaleFactorList(scaleFactorMap[selectedShape]);
        } else if (shapeList.length > 0) {
          setSelectableShapeScaleFactorList(scaleFactorMap[shapeList[0].id]);
        }
      } catch (err: any) {
        console.error(err);
        setError(err.message || "Error fetching product shapes");
      } finally {
        setLoading(false);
      }
    };

    fetchAvailableShapes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 🔹 Update scale factor list when shape changes
  useEffect(() => {
    const fetchScaleForSelected = async () => {
      if (!selectedShape) return;
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}api/v1/products/all`
        );
        const json = await response.json();
        if (!response.ok)
          throw new Error(json.message || "Failed to fetch products");

        const matchingProducts = json.data.filter(
          (p: any) => p.canvas_shape === selectedShape
        );

        const newScaleFactors = matchingProducts.flatMap((p: any) =>
          (p.sizes || []).map((s: any) => ({
            outerScaleFactorInches: s.outerScaleFactorInches,
            innerScaleFactorInches: s.innerScaleFactorInches,
            productWidth: s.productWidth,
            productHeight: s.productHeight,
            price: s.price,
            name: s.name,
          }))
        );

        setSelectedShapeScaleFactor(newScaleFactors[0]);
        localStorage.setItem(
          "product-size-scale-factor",
          JSON.stringify(newScaleFactors[0])
        );
        setSelectableShapeScaleFactorList(newScaleFactors);
      } catch (err: any) {
        console.error(err);
      }
    };

    fetchScaleForSelected();
  }, [selectedShape]);

  // 🔹 Memoize context value
  const contextValue = useMemo(
    () => ({
      initialPromptRef,
      availableShapes,
      setAvailableShapes,
      selectedShape,
      setSelectedShape,
      selectableShapeScaleFactorList,
      setSelectedShapeScaleFactor,
      selectedShapeScaleFactor,
      loading,
      error,
    }),
    [
      availableShapes,
      selectedShape,
      selectableShapeScaleFactorList,
      selectedShapeScaleFactor,
      loading,
      error,
    ]
  );

  useEffect(() => {
    console.log("Selected shape scale factor:", selectedShapeScaleFactor);
  }, [selectedShapeScaleFactor]);

  return (
    <CanvasShapeContext.Provider value={contextValue}>
      {loading ? (
        <LoadingScreen />
      ) : !selectedShape ? (
        <div className="h-screen w-full flex items-center justify-center">
          <p className="text-sm text-gray-600">
            No shapes available — please check back later.
          </p>
        </div>
      ) : (
        children
      )}
    </CanvasShapeContext.Provider>
  );
};

// 🔹 Custom hook for using the context
export const useCanvasShape = () => {
  const context = useContext(CanvasShapeContext);
  if (!context) {
    throw new Error("useCanvasShape must be used within a CanvasShapeProvider");
  }
  return context;
};
