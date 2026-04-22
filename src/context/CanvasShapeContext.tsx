"use client";

import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
  Dispatch,
  SetStateAction,
} from "react";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import '@/lib/fabric/dispose-guard';

// ─── Types ───────────────────────────────────────────────────────────────────

export type CanvasShape = "circle" | "square" | "triangle";

export interface CanvasShapeItem {
  id: CanvasShape;
}

export interface ScaleFactor {
  _id: string;
  outerScaleFactorInches: number;
  innerScaleFactorInches: number;
  name: string;
  productWidth: number;
  productHeight: number;
  price: number;
}

interface CanvasShapeContextType {
  initialPromptRef: React.MutableRefObject<boolean>;
  availableShapes: CanvasShapeItem[];
  isTemplateReferID: boolean;
  setIsTemplateReferID: Dispatch<SetStateAction<boolean>>;
  selectedShape: CanvasShape | null;
  setSelectedShape: (shape: CanvasShape) => void;
  selectableShapeScaleFactorList: ScaleFactor[];
  selectedShapeScaleFactor: ScaleFactor;
  setSelectedShapeScaleFactor: Dispatch<SetStateAction<ScaleFactor>>;
  loading: boolean;
  error: string | null;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const VALID_SHAPES: CanvasShape[] = ["circle", "square", "triangle"];

const DEFAULT_SCALE_FACTOR: ScaleFactor = {
  _id: "",
  outerScaleFactorInches: 0,
  innerScaleFactorInches: 0,
  name: "",
  productWidth: 0,
  productHeight: 0,
  price: 0,
};

const STORAGE_KEYS = {
  shape: "canvas_shape",
  size: "canvas_size",
} as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getStoredShape(): CanvasShape | null {
  if (typeof window === "undefined") return null;
  return (localStorage.getItem(STORAGE_KEYS.shape) as CanvasShape) || null;
}

function getStoredSize(): ScaleFactor {
  if (typeof window === "undefined") return DEFAULT_SCALE_FACTOR;
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.size);
    return stored ? JSON.parse(stored) : DEFAULT_SCALE_FACTOR;
  } catch {
    return DEFAULT_SCALE_FACTOR;
  }
}

function extractScaleFactors(products: any[]): ScaleFactor[] {
  return products.flatMap((p: any) =>
    (p.sizes || []).map((s: any) => ({
      _id: s._id,
      outerScaleFactorInches: s.outerScaleFactorInches,
      innerScaleFactorInches: s.innerScaleFactorInches,
      name: s.name,
      productWidth: s.productWidth,
      productHeight: s.productHeight,
      price: s.price,
    }))
  );
}

// ─── Context ──────────────────────────────────────────────────────────────────

const CanvasShapeContext = createContext<CanvasShapeContextType | undefined>(undefined);

// ─── Provider ─────────────────────────────────────────────────────────────────

export const CanvasShapeProvider = ({ children }: { children: React.ReactNode }) => {
  const initialPromptRef = useRef<boolean>(true);

  const [isTemplateReferID, setIsTemplateReferID] = useState<boolean>(false);
  const [availableShapes, setAvailableShapes] = useState<CanvasShapeItem[]>([]);
  const [selectedShape, setSelectedShapeState] = useState<CanvasShape | null>(getStoredShape);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [selectableShapeScaleFactorList, setSelectableShapeScaleFactorList] = useState<ScaleFactor[]>([]);
  const [selectedShapeScaleFactor, setSelectedShapeScaleFactor] = useState<ScaleFactor>(getStoredSize);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Persists shape to localStorage and updates state
  const setSelectedShape = useCallback((shape: CanvasShape) => {
    localStorage.setItem(STORAGE_KEYS.shape, shape);
    setSelectedShapeState(shape);
  }, []);

  // Fetch all products once on mount
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}api/v1/products/all`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || "Failed to fetch products");

        const validProducts = json.data.filter((p: any) =>
          VALID_SHAPES.includes(p.canvas_shape)
        );

        const shapeList: CanvasShapeItem[] = Array.from(
          new Set<CanvasShape>(validProducts.map((p: any) => p.canvas_shape))
        ).map((id) => ({ id }));

        setAvailableShapes(shapeList);
        setAllProducts(validProducts);

        // Only set default shape if none is persisted
        if (!getStoredShape() && shapeList.length > 0) {
          setSelectedShape(shapeList[0].id);
        }
      } catch (err: any) {
        setError(err.message || "Error fetching products");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [setSelectedShape]);

  // Derive scale factors from cached products whenever shape changes
  useEffect(() => {
    if (!selectedShape || allProducts.length === 0) return;

    const matching = allProducts.filter((p) => p.canvas_shape === selectedShape);
    const scaleFactors = extractScaleFactors(matching);

    if (scaleFactors.length === 0) return;

    setSelectableShapeScaleFactorList(scaleFactors);

    // Only reset size if the stored size doesn't belong to this shape
    const storedSize = getStoredSize();
    const storedBelongsToShape = scaleFactors.some((s) => s._id === storedSize._id);

    if (!storedBelongsToShape) {
      setSelectedShapeScaleFactor(scaleFactors[0]);
      localStorage.setItem(STORAGE_KEYS.size, JSON.stringify(scaleFactors[0]));
    }
  }, [selectedShape, allProducts]);

  const contextValue = useMemo(
    () => ({
      initialPromptRef,
      availableShapes,
      isTemplateReferID,
      setIsTemplateReferID,
      selectedShape,
      setSelectedShape,
      selectableShapeScaleFactorList,
      selectedShapeScaleFactor,
      setSelectedShapeScaleFactor,
      loading,
      error,
    }),
    [
      availableShapes,
      isTemplateReferID,
      selectedShape,
      setSelectedShape,
      selectableShapeScaleFactorList,
      selectedShapeScaleFactor,
      loading,
      error,
    ]
  );

  if (loading) return <LoadingScreen />;

  if (!selectedShape) {
    return (
      <div className="h-screen w-full flex items-center justify-center">
        <p className="text-sm text-gray-600">No shapes available — please check back later.</p>
      </div>
    );
  }

  return (
    <CanvasShapeContext.Provider value={contextValue}>
      {children}
    </CanvasShapeContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useCanvasShape = () => {
  const context = useContext(CanvasShapeContext);
  if (!context) throw new Error("useCanvasShape must be used within a CanvasShapeProvider");
  return context;
};