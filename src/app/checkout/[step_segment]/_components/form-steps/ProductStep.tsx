"use client";

import { useOrder } from "@/context/OrderContext";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Layers,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  AlertCircle,
} from "lucide-react";
import { useEffect, useState, useCallback, useRef } from "react";
// @ts-ignore
import Skeleton, { SkeletonTheme } from "react-loading-skeleton";
import { cn } from "@/lib/utils";
import "react-loading-skeleton/dist/skeleton.css";

// ─── Types ────────────────────────────────────────────────────────────────────

interface IProductSize {
  _id?: string;
  name: string;
  size: number;
  price: number;
  productWidth: number;
  productHeight: number;
}

interface IBackType {
  _id?: string;
  name: string;
  price: number;
}

interface IProductType {
  _id: string;
  title: string;
  description?: string;
  price: number;
  stock?: number;
  sizes?: IProductSize[];
  backType?: IBackType[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

const RETRY_DELAYS_MS = [5_000, 15_000, 30_000];
const MAX_QUANTITY = 10_000;
const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

const renderSkeleton = (rows = 1) => (
  <SkeletonTheme baseColor="#f0f0f0" highlightColor="#e0e0e0">
    <Skeleton className="h-10 w-full" count={rows} />
  </SkeletonTheme>
);

// ─── Component ────────────────────────────────────────────────────────────────

export interface ProductStepProps {
  onNext: () => void;
}

const ProductStep = ({ onNext }: ProductStepProps) => {
  const { updateOrder, persistCheckoutData } = useOrder();

  // ── Product data ────────────────────────────────────────────────────────────
  const [product, setProduct] = useState<IProductType | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // ── Local selection state (IDs only — full objects derived below) ───────────
  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(null);
  const [selectedBackTypeId, setSelectedBackTypeId] = useState<string | null>(null);
  const [backTypeError, setBackTypeError] = useState<string | null>(null);
  const [buttonAppearance, setButtonAppearance] = useState<"circle" | "square">(() => {
    return localStorage.getItem("buttonAppearance") as "circle" | "square" || "circle";
  });

  // ── Quantity (local — synced to context via effect) ──────────────────────────
  const [quantity, setQuantity] = useState<number>(1);

  // ── Local pricing display state (mirrors context after API response) ─────────
  const [basicUnitPrice, setBasicUnitPrice] = useState<number>(0);
  const [finalUnitPrice, setFinalUnitPrice] = useState<number>(0);
  const [finalTotal, setFinalTotal] = useState<number>(0);
  const [totalDiscountPercent, setTotalDiscountPercent] = useState<number>(0);
  const [totalDiscountAmount, setTotalDiscountAmount] = useState<number>(0);

  // ── Pricing lock / retry ────────────────────────────────────────────────────
  const [isPricingDisabled, setIsPricingDisabled] = useState(false);
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [retryCountdown, setRetryCountdown] = useState<number | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // ── Refs ────────────────────────────────────────────────────────────────────
  const retryAttemptRef = useRef<number>(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastPriceArgsRef = useRef<{
    quantity: number;
    sizeId: string | null;
    backTypeId: string | null;
  } | null>(null);
  const calculatePriceRef = useRef<(
    qty: number,
    sizeId?: string | null,
    backTypeId?: string | null,
    isRetry?: boolean
  ) => Promise<void>>();

  // ── Derived objects from local IDs ──────────────────────────────────────────
  const selectedSizeObj =
    product?.sizes?.find((s) => String(s._id ?? s.name) === selectedSizeId) ?? null;
  const selectedBackObj =
    product?.backType?.find((b) => String(b._id ?? b.name) === selectedBackTypeId) ?? null;

  // ── Size Selection Handler ───────────────────────────────────────────────────────────
  const onSelectSize = (id: string) => setSelectedSizeId(id);

  // ── Type Selection Handler ───────────────────────────────────────────────────────────
  const onSelectBacktype = (id: string) => {
    setSelectedBackTypeId(id);
    setBackTypeError(null);
    // Full back type object is synced to context via effect (section 6)
  };

  // ─── 1. Fetch product ────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setFetchError(null);
        const res = await fetch(`${API_BASE}/api/v1/products?canvasElement=${buttonAppearance}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json?.message || "Failed to fetch product.");
        const p: IProductType = json.data;
        setProduct(p);

        // Sync product identity into context immediately
        updateOrder({ productId: p._id, productName: p.title });

        // Pre-select first size (or restore from canvas_size in localStorage)
        if (p.sizes?.length) {
          setSelectedSizeId((prev) => {
            if (prev) return prev;
            const stored = localStorage.getItem("canvas_size");
            const def = stored ? p.sizes![0] : JSON.parse(stored);
            return String(def._id ?? def.name);
          });
        }
      } catch (err: any) {
        setFetchError(err.message || "Something went wrong loading the product.");
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [buttonAppearance]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── 2. Session restore from localStorage ────────────────────────────────────
  useEffect(() => {
    const encoded = localStorage.getItem("checkoutData");
    if (!encoded) return;
    try {
      const data = JSON.parse(atob(encoded));
      if (data.orderQuantity) setQuantity(Number(data.orderQuantity));
      if (data.selectedSizeId) setSelectedSizeId(String(data.selectedSizeId));
      if (data.selectedBackTypeId) setSelectedBackTypeId(String(data.selectedBackTypeId));
    } catch { /* ignore corrupt data */ }
  }, []);

  // ─── 3. Stock guard — clamp quantity to available stock ──────────────────────
  useEffect(() => {
    if (product?.stock !== undefined && quantity > product.stock) {
      setQuantity(Math.max(1, Math.min(quantity, product.stock)));
    }
  }, [product?.stock, quantity]);

  // ─── 4. Sync local quantity into context ─────────────────────────────────────
  useEffect(() => {
    updateOrder({ quantity });
  }, [quantity]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── 5. Sync selected size object into context whenever selection changes ─────
  useEffect(() => {
    if (!selectedSizeObj) return;
    updateOrder({
      selectedSizeId: String(selectedSizeObj._id ?? selectedSizeObj.name),
      sizeName: selectedSizeObj.name,
      sizeValue: selectedSizeObj.size,
      sizeAddonPrice: selectedSizeObj.price,
      productWidth: selectedSizeObj.productWidth,
      productHeight: selectedSizeObj.productHeight,
    });
  }, [selectedSizeObj]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── 6. Sync selected back type object into context whenever selection changes ─
  useEffect(() => {
    if (!selectedBackObj) return;
    updateOrder({
      selectedBackTypeId: String(selectedBackObj._id ?? selectedBackObj.name),
      backTypeName: selectedBackObj.name,
      backTypeAddonPrice: selectedBackObj.price,
    });
  }, [selectedBackObj]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── 7. Pricing helpers ───────────────────────────────────────────────────────

  /**
   * Applies the API pricing response to both local display state and
   * the shared OrderContext so downstream steps can read it.
   */
  const applyDiscounts = useCallback(
    (res: any) => {
      if (!res) return;
      const baseUnit = Number(res.baseUnitPrice);
      const finalUnit = Number(res.lastUnitPrice);
      const total = Number(res.totalAmount);
      const discPct = Number(res.totalDiscountPercent);
      const discAmt = Number(res.totalDiscountAmount);

      // Local UI state — drives the summary card in this component
      setBasicUnitPrice(baseUnit);
      setFinalUnitPrice(finalUnit);
      setFinalTotal(total);
      setTotalDiscountPercent(discPct);
      setTotalDiscountAmount(discAmt);

      // Context — drives DesignStep sidebar + ShippingStep order summary
      updateOrder({
        baseUnitPrice: baseUnit,
        finalUnitPrice: finalUnit,
        totalAmount: total,
        discountPercent: discPct,
        discountAmount: discAmt,
      });
    },
    [updateOrder]
  );

  const clearRetryTimers = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    setRetryCountdown(null);
  }, []);

  const lockPricingUI = useCallback(
    (message: string) => {
      setIsPricingDisabled(true);
      setPricingError(message);
      setBasicUnitPrice(0);
      setFinalUnitPrice(0);
      setFinalTotal(0);
      setTotalDiscountPercent(0);
      setTotalDiscountAmount(0);
      // Also zero out context pricing so ShippingStep doesn't show stale values
      updateOrder({
        baseUnitPrice: 0,
        finalUnitPrice: 0,
        totalAmount: 0,
        discountPercent: 0,
        discountAmount: 0,
      });
    },
    [updateOrder]
  );

  const fetchCalculatePrice = useCallback(
    async (qty: number, sizeId?: string | null, backTypeId?: string | null) => {
      if (!product) return;
      const res = await fetch(`${API_BASE}/api/v1/products/calculate-pricing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product._id,
          quantity: qty,
          sizeId: sizeId ?? null,
          backTypeId: backTypeId ?? null,
          templatePrice: 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Failed to fetch pricing.");
      return json;
    },
    [product]
  );

  const scheduleRetry = useCallback(
    (qty: number, sizeId: string | null, backTypeId: string | null) => {
      const attempt = retryAttemptRef.current;
      if (attempt >= RETRY_DELAYS_MS.length) {
        lockPricingUI("Pricing service is unreachable. Please refresh the page.");
        setRetryCountdown(null);
        return;
      }
      const delayMs = RETRY_DELAYS_MS[attempt];
      const delaySec = Math.round(delayMs / 1000);
      setPricingError(
        `Pricing unavailable — retrying in ${delaySec}s (${attempt + 1}/${RETRY_DELAYS_MS.length}).`
      );
      setRetryCountdown(delaySec);
      countdownIntervalRef.current = setInterval(() => {
        setRetryCountdown((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(countdownIntervalRef.current!);
            countdownIntervalRef.current = null;
            return null;
          }
          return prev - 1;
        });
      }, 1_000);
      retryTimerRef.current = setTimeout(async () => {
        retryAttemptRef.current += 1;
        await calculatePriceRef.current?.(qty, sizeId, backTypeId, true);
      }, delayMs);
    },
    [lockPricingUI]
  );

  const calculatePrice = useCallback(
    async (
      qty: number,
      sizeId?: string | null,
      backTypeId?: string | null,
      isRetry = false
    ) => {
      if (!product) return;
      if (!isRetry) {
        clearRetryTimers();
        retryAttemptRef.current = 0;
      }
      lastPriceArgsRef.current = {
        quantity: qty,
        sizeId: sizeId ?? null,
        backTypeId: backTypeId ?? null,
      };
      setPreviewLoading(true);
      try {
        const json = await fetchCalculatePrice(qty, sizeId, backTypeId);
        if (!json || json.lastUnitPrice == null || json.totalAmount == null)
          throw new Error("Incomplete pricing response.");
        applyDiscounts(json);
        setIsPricingDisabled(false);
        setPricingError(null);
        clearRetryTimers();
        retryAttemptRef.current = 0;
      } catch {
        lockPricingUI("");
        scheduleRetry(qty, sizeId ?? null, backTypeId ?? null);
      } finally {
        setPreviewLoading(false);
      }
    },
    [fetchCalculatePrice, applyDiscounts, lockPricingUI, scheduleRetry, clearRetryTimers, product]
  );

  // Keep forward-ref in sync with latest closure
  useEffect(() => { calculatePriceRef.current = calculatePrice; }, [calculatePrice]);

  // Cleanup all timers on unmount
  useEffect(() => () => clearRetryTimers(), [clearRetryTimers]);

  // Debounced recalculation whenever quantity / size / backType / product changes
  useEffect(() => {
    if (!product) return;
    const t = setTimeout(
      () => calculatePrice(quantity, selectedSizeId, selectedBackTypeId),
      220
    );
    return () => clearTimeout(t);
  }, [quantity, selectedSizeId, selectedBackTypeId, product]);

  // ─── 8. Quantity handler ──────────────────────────────────────────────────────
  const handleQuantityChange = (value: number) => {
    const max = product?.stock ?? MAX_QUANTITY;
    setQuantity(Math.max(1, Math.min(Math.floor(value), max)));
  };

  // ─── 9. Manual retry (skips countdown) ──────────────────────────────────────
  const onRetryNow = () => {
    if (!lastPriceArgsRef.current || previewLoading) return;
    clearRetryTimers();
    retryAttemptRef.current = Math.max(0, retryAttemptRef.current - 1);
    const { quantity: q, sizeId, backTypeId } = lastPriceArgsRef.current;
    calculatePrice(q, sizeId, backTypeId, true);
  };

  // ─── 10. Continue — validate → persist to localStorage → advance step ─────────
  const onContinue = () => {
    if (isPricingDisabled) {
      setPricingError(
        "Cannot proceed — pricing unavailable. Please wait for retry or refresh."
      );
      return;
    }
    if (!selectedBackTypeId) {
      setBackTypeError("Please select a Back Type to continue.");
      document
        .querySelector(".backtype-error-anchor")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!product) return;

    // persistCheckoutData builds the typed CheckoutData shape and writes it
    // to localStorage as base64 — ShippingStep reads it back on mount.
    persistCheckoutData({
      productId: product._id,
      name: product.title,
      templateId: null,
    });

    onNext();
  };

  const isMaxReached = quantity >= (product?.stock ?? MAX_QUANTITY);
  const canProceed =
    !!selectedBackTypeId &&
    !!selectedSizeId &&
    quantity > 0 &&
    !isPricingDisabled &&
    !loading;

  const handleShapeChange = (shape: "circle" | "square") => {
    setSelectedSizeId(null);
    setSelectedBackTypeId(null);
    setBackTypeError(null);
    setButtonAppearance(shape);
    localStorage.setItem("buttonAppearance", shape);
  };

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Product fetch error */}
      {fetchError && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          {fetchError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left column: config options ─────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-4">
          {/* Shape tabs */}
          <div className="flex border-b">
            <button
              type="button"
              onClick={() => handleShapeChange("circle")}
              className={cn(
                "flex-1 py-3 px-4 text-sm font-medium transition-colors",
                buttonAppearance === "circle"
                  ? "border-b-2 border-primary text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Circle Button
            </button>
            <button
              type="button"
              onClick={() => handleShapeChange("square")}
              className={cn(
                "flex-1 py-3 px-4 text-sm font-medium transition-colors",
                buttonAppearance === "square"
                  ? "border-b-2 border-primary text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Square Button
            </button>
          </div>
          {/* Quantity */}
          <Card className="border/60">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <ShoppingBag className="w-4 h-4 text-primary" />
                </div>
                <Label className="text-sm font-semibold text-foreground">Quantity</Label>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleQuantityChange(quantity - 1)}
                  disabled={isPricingDisabled || quantity <= 1}
                  className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition-all disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  value={quantity}
                  min={1}
                  max={product?.stock ?? MAX_QUANTITY}
                  disabled={isPricingDisabled}
                  onChange={(e) =>
                    handleQuantityChange(
                      e.target.value === "" ? 1 : Number(e.target.value)
                    )
                  }
                  className="w-20 h-10 text-center text-lg font-bold bg-muted/50 border border rounded-lg outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-40 tabular-nums"
                />
                <button
                  onClick={() => handleQuantityChange(quantity + 1)}
                  disabled={isPricingDisabled || isMaxReached}
                  className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition-all disabled:opacity-40 disabled:pointer-events-none"
                >
                  <Plus className="w-4 h-4" />
                </button>
                {isMaxReached && (
                  <span className="text-xs text-amber-600 font-medium">
                    Max: {product?.stock ?? MAX_QUANTITY}
                  </span>
                )}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                💡 Order more to unlock volume discounts
              </p>
            </CardContent>
          </Card>

          {/* Size */}
          <Card className="border/60">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Ruler className="w-4 h-4 text-primary" />
                </div>
                <Label className="text-sm font-semibold text-foreground">Button Size {" "}
                  <span className="text-red-500 font-bold" aria-label="required">
                    *
                  </span>
                </Label>
              </div>
              {loading ? (
                renderSkeleton()
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {product?.sizes?.map((s) => {
                      const id = String(s._id ?? s.name);
                      const isSelected = selectedSizeId === id;
                      return (
                        <button
                          key={id}
                          onClick={() => onSelectSize(id)}
                          // Full size object is synced to context via effect (section 5)
                          className={`relative h-11 px-5 rounded-xl text-sm font-semibold transition-all duration-200 ${isSelected
                            ? "bg-primary text-primary-foreground shadow-md shadow-primary/25 scale-105"
                            : "bg-muted text-muted-foreground hover:bg-secondary hover:text-foreground"
                            }`}
                        >
                          {s.name}
                          {s.price > 0 && (
                            <span className="ml-1.5 text-xs opacity-75">
                              +${s.price.toFixed(2)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Back Type */}
          <Card className="border/60">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Layers className="w-4 h-4 text-primary" />
                  </div>
                  <Label className="text-sm font-semibold text-foreground">
                    Back Type{" "}
                    <span className="text-red-500 font-bold" aria-label="required">
                      *
                    </span>
                  </Label>
                </div>
              </div>
              {loading ? (
                renderSkeleton()
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {product?.backType?.map((bt) => {
                      const id = String(bt._id ?? bt.name);
                      const isSelected = selectedBackTypeId === id;
                      return (
                        <button
                          key={id}
                          onClick={() => onSelectBacktype(id)}
                          className={`relative p-4 rounded-xl border-2 text-sm font-medium transition-all duration-200 text-left ${isSelected
                            ? "border-primary bg-primary/5 text-foreground shadow-sm"
                            : "border/60 bg-muted/30 text-muted-foreground hover:border-primary/40 hover:bg-muted"
                            }`}
                        >
                          {isSelected && (
                            <div className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-primary" />
                          )}
                          <span className="font-semibold">{bt.name}</span>
                          {bt.price > 0 && (
                            <span className="block text-xs mt-0.5 opacity-70">
                              +${bt.price.toFixed(2)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {backTypeError && (
                    <p className="backtype-error-anchor mt-3 flex items-center gap-1.5 text-sm font-medium text-red-500">
                      <AlertCircle className="h-3.5 w-3.5" /> {backTypeError}
                    </p>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Right column: order summary ──────────────────────────────────── */}
        <div className="lg:col-span-1">
          <Card className="border/60 sticky top-4">
            <CardHeader className="pb-3 pt-5 px-5">
              <h3 className="font-semibold text-foreground text-base">Order Summary</h3>
            </CardHeader>
            <CardContent className="px-5 pb-5 space-y-3">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Size</span>
                  <span className="font-medium">{selectedSizeObj?.name ?? "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Back Type</span>
                  <span className="font-medium">{selectedBackObj?.name ?? "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantity</span>
                  <span className="font-medium">{quantity}</span>
                </div>
                {!isPricingDisabled && finalUnitPrice > 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Unit Price</span>
                    <span className="flex items-baseline gap-1.5 font-medium">
                      ${finalUnitPrice.toFixed(2)}
                      {totalDiscountPercent > 0 && (
                        <span className="text-muted-foreground line-through text-xs">
                          ${basicUnitPrice.toFixed(2)}
                        </span>
                      )}
                    </span>
                  </div>
                )}
                {!isPricingDisabled && totalDiscountPercent > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span className="flex items-center gap-1">
                      Discount{" "}
                      <Badge className="text-[10px] h-4 bg-green-100 text-green-700 border-none">
                        {totalDiscountPercent}% off
                      </Badge>
                    </span>
                    <span className="font-medium">
                      −${totalDiscountAmount.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>

              <Separator />

              {/* Total */}
              <div className="flex justify-between items-center">
                <span className="font-semibold text-foreground">Total</span>
                {loading || previewLoading ? (
                  <div className="h-7 w-20 bg-muted animate-pulse rounded" />
                ) : isPricingDisabled ? (
                  <span className="text-sm font-semibold text-red-500">Unavailable</span>
                ) : (
                  <span className="text-xl font-bold text-foreground">
                    ${finalTotal.toFixed(2)}
                  </span>
                )}
              </div>

              {/* Pricing error / retry banner */}
              {isPricingDisabled && pricingError && (
                <div className="mt-2 flex flex-col gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" />
                    <span>{pricingError}</span>
                  </div>
                  {retryCountdown !== null && (
                    <button
                      onClick={onRetryNow}
                      disabled={previewLoading}
                      className="self-start ml-5 font-semibold underline underline-offset-2 disabled:opacity-50"
                    >
                      {previewLoading ? "Retrying…" : "Retry now"}
                    </button>
                  )}
                </div>
              )}
            </CardContent>

            <CardFooter className="px-5 pb-5">
              <Button
                onClick={onContinue}
                disabled={!canProceed}
                className="w-full h-11 font-semibold rounded-xl"
              >
                {isPricingDisabled ? "Pricing Unavailable" : "Continue to Design →"}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ProductStep;