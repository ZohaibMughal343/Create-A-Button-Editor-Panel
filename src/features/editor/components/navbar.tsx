"use client";

import { CiFileOn } from "react-icons/ci";
import { useFilePicker } from "use-file-picker";
import { useMutationState } from "@tanstack/react-query";
import {
  ChevronDown,
  Download,
  Redo2,
  Undo2,
  ShoppingBag,
  ImageDown,
  FileImage,
  EllipsisVertical,
} from "lucide-react";

import { UserButton } from "@/features/auth/components/user-button";
import { ActiveTool, Editor } from "@/features/editor/types";
import { Logo } from "@/features/editor/components/logo";

import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useRouter } from "next/navigation";

import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";

// NEW IMPORTS FOR REAL-TIME PRICING
import { useCanvasShape } from "@/context/CanvasShapeContext";
import { useInfiniteTemplates } from "@/features/projects/api/use-get-templates";

interface NavbarProps {
  id: string;
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

export const Navbar = ({
  id,
  editor,
  activeTool,
  onChangeActiveTool,
}: NavbarProps) => {
  // const [newPrice, setNewPrice] = useState<number>();
  // const [sizeIndex, setSizeIndex] = useState<string>();

  const session = useSession();

  const router = useRouter();
  const { selectedShape } = useCanvasShape();

  const templateIdFromStorage = localStorage.getItem("templateId") ?? "";
  const { template: templatesData } = useInfiniteTemplates({ templateId: templateIdFromStorage });

  const data = useMutationState({
    filters: { mutationKey: ["project", { id }], exact: true },
    select: (mutation) => mutation.state.status,
  });

  const currentStatus = data[data.length - 1];

  const isError = currentStatus === "error";
  const isPending = currentStatus === "pending";

  const { openFilePicker } = useFilePicker({
    accept: ".json",
    onFilesSuccessfullySelected: ({ plainFiles }: any) => {
      if (plainFiles?.length) {
        const reader = new FileReader();
        reader.readAsText(plainFiles[0], "UTF-8");
        reader.onload = () => editor?.loadJson(reader.result as string);
      }
    },
  });

  // ── Real-time pricing (exactly like DesignPreview) ─────────────────────
  const [products, setProducts] = useState<any>(null);
  const [pricing, setPricing] = useState<{
    finalTotal: number;
    hasDiscount: boolean;
    discountPercent: number;
  } | null>(null);
  const [pricingLoading, setPricingLoading] = useState(true);
  const [currentSizeId, setCurrentSizeId] = useState<string | null>(null);

  // Sync button size from localStorage (editor updates this when size changes)
  const getCurrentSizeId = useCallback(() => {
    const saved = localStorage.getItem("canvas_size");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return String(parsed._id ?? parsed.name);
      } catch { }
    }
    return null;
  }, []);

  useEffect(() => {
    const updateSize = () => {
      const sizeId = getCurrentSizeId();
      if (sizeId && sizeId !== currentSizeId) setCurrentSizeId(sizeId);
    };

    updateSize();

    const interval = setInterval(updateSize, 800); // real-time feel
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "canvas_size") updateSize();
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", handleStorage);
    };
  }, [currentSizeId, getCurrentSizeId]);

  // Fetch product (same as DesignPreview)
  useEffect(() => {
    const fetchProducts = async () => {
      if (!selectedShape) return;
      try {
        const apiResponse = await fetch(`${API_BASE}/api/v1/products?canvasElement=${selectedShape}`);
        const json = await apiResponse.json();
        if (apiResponse.ok) setProducts(json.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchProducts();
  }, [selectedShape]);

  // Calculate pricing — EXACT same API call & logic as DesignPreview
  const calculatePricing = useCallback(async () => {
    if (!products) return;

    setPricingLoading(true);

    const sizeId = currentSizeId || (products.sizes?.[0]?._id ?? products.sizes?.[0]?.name);
    const backTypeId = products.backType?.[0]?._id ?? null;
    const templatePrice = templatesData?.templatePrice ?? 0;

    try {
      const apiResponse = await fetch(`${API_BASE}/api/v1/products/calculate-pricing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: products._id,
          quantity: 1,
          sizeId,
          backTypeId: null,
          templatePrice,
        }),
      });

      const json = await apiResponse.json();
      if (apiResponse.ok) {
        setPricing({
          finalTotal: Number(json.totalAmount),
          hasDiscount: Number(json.totalDiscountPercent) > 0,
          discountPercent: Number(json.totalDiscountPercent),
        });
      }
    } catch (err) {
      console.warn("Navbar pricing failed:", err);
    } finally {
      setPricingLoading(false);
    }
  }, [products, currentSizeId, templatesData]);

  // Trigger recalculation whenever shape, size, or template changes
  useEffect(() => {
    calculatePricing();
  }, [calculatePricing]);

  const handleAddToCart = () => {
    const templateId = localStorage.getItem("templateId");
    const sendToPreview = () =>
      templateId
        ? router.push(`/editor/preview?templateId=${templateId}`)
        : router.push(`/editor/preview`);

    if (editor) {
      editor?.savePreview();
      sendToPreview();
    }
  };

  const noGuidelineObject =
    editor?.canvas
      ?.getObjects()
      ?.filter((object: any) => !object.isGuideLine && !object.isSystemObject && object.type !== "circle") || [];

  const priceDisplay = pricing ? ` • $${pricing.finalTotal.toFixed(2)}` : "";
  // const discountBadge = pricing?.hasDiscount ? (
  //   <span className="ml-1 text-[10px] bg-white/20 px-1.5 py-px rounded font-medium">-{pricing.discountPercent}%</span>
  // ) : null;

  return (
    <nav className="relative w-full flex items-center p-2 lg:h-[68px] h-[65px] lg:gap-x-7 gap-x-5 border-b lg:pl-[34px]">
      <Logo />
      <div className="lg:w-full flex flex-wrap items-center gap-x-1 ms-auto lg:ms-0 z-[90]">
        {/* File, Undo, Redo, Export — unchanged */}
        <div className="hidden md:block">
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost">
                File <ChevronDown className="size-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-60">
              <DropdownMenuItem onClick={() => openFilePicker()} className="flex items-center gap-x-2">
                <CiFileOn className="size-8" />
                <div>
                  <p>Open</p>
                  <p className="text-xs text-muted-foreground">Open a JSON file</p>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <Separator orientation="vertical" className="mx-1" />

        <Hint label="Undo" side="bottom" sideOffset={10}>
          <Button disabled={!editor?.canUndo()} variant="ghost" size="icon" onClick={() => editor?.onUndo()}>
            <Undo2 className="size-4" />
          </Button>
        </Hint>
        <Hint label="Redo" side="bottom" sideOffset={10}>
          <Button disabled={!editor?.canRedo()} variant="ghost" size="icon" onClick={() => editor?.onRedo()}>
            <Redo2 className="size-4" />
          </Button>
        </Hint>

        <Separator orientation="vertical" className="mx-1" />

        {/* Export dropdown — unchanged */}
        {noGuidelineObject.length !== 0 && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost">
                <span className="lg:block hidden">Export</span>
                <Download className="size-4 lg:ml-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-60">
              <DropdownMenuItem onClick={() => editor?.saveJson()} className="flex items-center gap-x-2">
                <CiFileOn className="size-8" />
                <div><p>JSON</p><p className="text-xs text-muted-foreground">Save for later editing</p></div>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => editor?.savePng()} className="flex items-center gap-x-2">
                <FileImage className="size-8" strokeWidth={0.95} />
                <div><p>PNG</p><p className="text-xs text-muted-foreground">Best for sharing</p></div>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => editor?.saveJpg()} className="flex items-center gap-x-2">
                <ImageDown className="size-8" strokeWidth={0.95} />
                <div><p>JPG</p><p className="text-xs text-muted-foreground">Best for printing</p></div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <div className="hidden md:flex lg:ml-auto items-center gap-x-4">
          {session.status !== "authenticated" && (
            <button
              className="px-6 py-2 rounded-lg border border-primary text-primary font-semibold text-sm md:text-base hover:bg-primary/10 transition-all hover:scale-105"
              onClick={() => router.push("/sign-in")}
            >
              Login
            </button>
          )}

          {noGuidelineObject.length !== 0 && (
            <Button
              className="px-7 py-2.5 rounded-xl bg-primary text-white font-semibold text-sm md:text-base shadow-md hover:bg-primary/90 transition-all hover:scale-105 flex items-center gap-1"
              onClick={handleAddToCart}
              disabled={pricingLoading}
            >
              Buy Now
              {pricing && (
                <>
                  {priceDisplay}
                  {/* {discountBadge} */}
                </>
              )}
            </Button>
          )}

          <UserButton />
        </div>

        {/* Mobile version */}
        <div className="md:hidden flex items-center gap-x-2">
          <Button variant="ghost" size="icon" onClick={handleAddToCart}>
            <ShoppingBag className="size-4" />
          </Button>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost">
                <EllipsisVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-60">
              {/* ... same as before */}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
};