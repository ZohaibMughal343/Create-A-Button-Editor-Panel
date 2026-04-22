"use client";

import TemplateButton from "@/app/(dashboard)/templateButton";
import { useRouter, useSearchParams } from "next/navigation";
import { HiMinusSmall, HiMiniPlus } from "react-icons/hi2";
import { useEffect, useState, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";
import { SmallNavbar } from "./smallNavbar";
import { useInfiniteTemplates } from "@/features/projects/api/use-get-templates";
import { TemplateButtonSq } from "@/app/(dashboard)/(panel)/templateButtoncSq";
import { useCanvasShape } from "@/context/CanvasShapeContext";
import { CheckoutStepper } from "@/components/ui/Stepper";
import { Loader } from "@/components/ui/Loader";
// @ts-ignore
import "react-loading-skeleton/dist/skeleton.css";
import Skeleton, { SkeletonTheme } from "react-loading-skeleton";
import { ReactNode } from "react";

type SizeType = 1.00 | 1.25 | 2.25 | 2.50 | 3.00;

interface ITemplateType {
  _id: string;
  templateName?: string;
  templateType?: string;
  templatePrice?: number;
}

interface IProductSize {
  _id?: string;
  name: string;
  size: SizeType;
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

const SummaryRow = ({
  label,
  value,
  loading,
  isBold = false,
}: {
  label: string;
  value: ReactNode;
  loading?: boolean;
  isBold?: boolean;
}) => (
  <div className="flex items-center justify-between py-3 group">
    <p className={`text-[15px] ${isBold ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
      {label}
    </p>
    {loading ? (
      <div className="h-5 w-8">
        <SkeletonTheme baseColor="#eef" highlightColor="#C0C0C0">
          <Skeleton className="h-5 w-8" count={1} />
        </SkeletonTheme>
      </div>
    ) : (
      <p className={`${isBold ? "text-base font-bold" : "text-sm font-semibold"} text-foreground transition-colors`}>
        {value}
      </p>
    )}
  </div>
);

// ─── Retry schedule: 5s → 15s → 30s, then give up ───────────────────────────
const RETRY_DELAYS_MS = [5_000, 15_000, 30_000];
// ─────────────────────────────────────────────────────────────────────────────

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

const DesignPreview = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const templateId = searchParams.get("templateId") ?? "";
  const [navigationLoading, setNavigationLoading] = useState<boolean>(false);

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [products, setProducts] = useState<IProductType | null>(null);
  const [template, setTemplate] = useState<ITemplateType | null>(null);

  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(null);
  const [selectedBackTypeId, setSelectedBackTypeId] = useState<string | null>(null);
  const [backTypeError, setBackTypeError] = useState<string | null>(null);

  const { selectedShape } = useCanvasShape();

  const [quantity, setQuantity] = useState<number>(1);
  const [basicUnitPrice, setBasicUnitPrice] = useState<number>(0);
  const [finalUnitPrice, setFinalUnitPrice] = useState<number>(0);
  const [finalTotal, setFinalTotal] = useState<number>(0);
  const [totalDiscountPercent, setTotalDiscountPercent] = useState<number>(0);
  const [totalDiscountAmount, setTotalDiscountAmount] = useState<number>(0);

  const [isPricingDisabled, setIsPricingDisabled] = useState<boolean>(false);
  const [pricingError, setPricingError] = useState<string | null>(null);
  // Countdown in seconds shown while waiting for auto-retry ("Retrying in 14s…")
  const [retryCountdown, setRetryCountdown] = useState<number | null>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);

  // ── Refs ─────────────────────────────────────────────────────────────────
  // Tracks which index into RETRY_DELAYS_MS we're currently at.
  const retryAttemptRef = useRef<number>(0);
  // Holds the pending setTimeout for the next retry.
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Holds the live countdown setInterval.
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Snapshot of the last args so a retry can repeat the exact same call.
  const lastPriceArgsRef = useRef<{
    quantity: number;
    sizeId: string | null;
    backTypeId: string | null;
  } | null>(null);
  // Forward-ref so scheduleRetry can call calculatePrice without a stale closure.
  const calculatePriceRef = useRef<(
    quantity: number,
    sizeId?: string | null,
    backTypeId?: string | null,
    isRetry?: boolean,
  ) => Promise<void>>();
  // ─────────────────────────────────────────────────────────────────────────

  const { template: templatesData } = useInfiniteTemplates({ templateId });

  useEffect(() => {
    const imgData = localStorage.getItem("previewImage");
    if (imgData) setImageSrc(imgData);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (templatesData) setTemplate(templatesData);
  }, [templatesData, searchParams]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        // setLoading(true);
        const response = await fetch(`${API_BASE}/api/v1/products?canvasElement=${selectedShape}`);
        const apiResponse = await response.json();
        if (!response.ok) throw new Error(apiResponse?.message || "Failed to fetch products");
        const firstProduct: IProductType = apiResponse.data;
        setProducts(firstProduct);

        if (firstProduct.sizes && firstProduct.sizes.length > 0) {
          setSelectedSizeId((prev) => {
            if (prev) return prev;
            const selectedSize = localStorage.getItem("canvas_size");
            const defaultSize = selectedSize ? JSON.parse(selectedSize) : firstProduct.sizes![0];
            return String(defaultSize._id ?? defaultSize.name);
          });
        }
      } catch (err) {
        console.error(err);
      }
      // finally {
      //   setLoading(false);
      // }
    };
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template, selectedShape]);

  const selectedSizeObj = products?.sizes?.find((s) => String(s._id) === String(selectedSizeId)) ?? null;
  const selectedBackObj = products?.backType?.find((b) => String(b._id) === String(selectedBackTypeId)) ?? null;

  const applyingDiscounts = useCallback((apiResponse: any) => {
    if (!apiResponse) return;
    setBasicUnitPrice(Number(apiResponse.baseUnitPrice));
    setFinalUnitPrice(Number(apiResponse.lastUnitPrice));
    setFinalTotal(Number(apiResponse.totalAmount));
    setTotalDiscountPercent(Number(apiResponse.totalDiscountPercent));
    setTotalDiscountAmount(Number(apiResponse.totalDiscountAmount));
  }, []);

  // ── Clears all pending retry timers ──────────────────────────────────────
  const clearRetryTimers = useCallback(() => {
    if (retryTimerRef.current) { clearTimeout(retryTimerRef.current); retryTimerRef.current = null; }
    if (countdownIntervalRef.current) { clearInterval(countdownIntervalRef.current); countdownIntervalRef.current = null; }
    setRetryCountdown(null);
  }, []);

  // ── Zeros prices and engages the checkout lock ────────────────────────────
  const lockPricingUI = useCallback((message: string) => {
    setIsPricingDisabled(true);
    setPricingError(message);
    setBasicUnitPrice(0);
    setFinalUnitPrice(0);
    setFinalTotal(0);
    setTotalDiscountPercent(0);
    setTotalDiscountAmount(0);
  }, []);

  const fetchCalculatePrice = useCallback(
    async (quantity: number, sizeId?: string | null, backTypeId?: string | null) => {
      if (!products) return;
      const body = {
        productId: products._id,
        quantity,
        sizeId: sizeId ?? null,
        backTypeId: backTypeId ?? null,
        templatePrice: template?.templatePrice ?? 0,
      };
      const response = await fetch(`${API_BASE}/api/v1/products/calculate-pricing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const apiResponse = await response.json();
      if (!response.ok) throw new Error(apiResponse?.message || "Failed To Fetch Price Preview.");
      return apiResponse;
    },
    [products, template?.templatePrice],
  );

  // ── Schedules the next auto-retry with a live countdown ──────────────────
  const scheduleRetry = useCallback(
    (quantity: number, sizeId: string | null, backTypeId: string | null) => {
      const attempt = retryAttemptRef.current;

      if (attempt >= RETRY_DELAYS_MS.length) {
        // All attempts exhausted — tell the user to refresh manually.
        lockPricingUI("Pricing service is unreachable. Please refresh the page to continue.");
        setRetryCountdown(null);
        return;
      }

      const delayMs = RETRY_DELAYS_MS[attempt];
      const delaySec = Math.round(delayMs / 1000);

      setPricingError(
        `Pricing unavailable — auto-retrying in ${delaySec}s (attempt ${attempt + 1} of ${RETRY_DELAYS_MS.length}).`,
      );
      setRetryCountdown(delaySec);

      // Live 1-second ticker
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

      // Fire the actual retry after the delay
      retryTimerRef.current = setTimeout(async () => {
        retryAttemptRef.current += 1;
        await calculatePriceRef.current?.(quantity, sizeId, backTypeId, true);
      }, delayMs);
    },
    [lockPricingUI],
  );

  const calculatePrice = useCallback(
    async (
      quantity: number,
      sizeId?: string | null,
      backTypeId?: string | null,
      isRetry = false,
    ) => {
      if (!products) return;

      // A fresh (non-retry) call resets the counter and cancels any pending retry.
      if (!isRetry) {
        clearRetryTimers();
        retryAttemptRef.current = 0;
      }

      // Always snapshot args so retries can repeat this exact call.
      lastPriceArgsRef.current = { quantity, sizeId: sizeId ?? null, backTypeId: backTypeId ?? null };

      setPreviewLoading(true);
      try {
        const apiResponse = await fetchCalculatePrice(quantity, sizeId, backTypeId);

        if (apiResponse == null || apiResponse.lastUnitPrice == null || apiResponse.totalAmount == null) {
          throw new Error("Incomplete pricing response from server.");
        }

        applyingDiscounts(apiResponse);

        // ✅ Success — lift the lock and cancel any scheduled retry.
        setIsPricingDisabled(false);
        setPricingError(null);
        clearRetryTimers();
        retryAttemptRef.current = 0;
      } catch (err) {
        console.warn("Pricing API failure:", err);
        // 🔒 Lock checkout and schedule the next automatic retry.
        lockPricingUI(""); // scheduleRetry will overwrite with the countdown message
        scheduleRetry(quantity, sizeId ?? null, backTypeId ?? null);
      } finally {
        setPreviewLoading(false);
      }
    },
    [fetchCalculatePrice, applyingDiscounts, lockPricingUI, scheduleRetry, clearRetryTimers, products],
  );

  // Keep the ref in sync with the latest calculatePrice closure.
  useEffect(() => { calculatePriceRef.current = calculatePrice; }, [calculatePrice]);

  // Cleanup all timers when component unmounts.
  useEffect(() => () => clearRetryTimers(), [clearRetryTimers]);

  useEffect(() => {
    if (products?.stock !== undefined && quantity > products.stock) {
      setQuantity(Math.max(1, Math.min(quantity, products.stock)));
    }
  }, [products?.stock, quantity]);

  // Debounced recalculation on relevant state changes.
  useEffect(() => {
    if (!products) return;
    const timer = setTimeout(() => {
      calculatePrice(quantity, selectedSizeId, selectedBackTypeId);
    }, 220);
    return () => clearTimeout(timer);
  }, [quantity, selectedSizeId, selectedBackTypeId, products, calculatePrice]);

  // Handlers
  const onSelectSize = (e: React.ChangeEvent<HTMLInputElement>) => setSelectedSizeId(e.target.value);

  const onSelectBacktype = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedBackTypeId(e.target.value);
    setBackTypeError(null);
  };

  const maxQuantity = 10000;
  const isMaxQuantityReached = maxQuantity === quantity;

  const handleQuantityChange = (value: number) => {
    const floor = Math.floor(value);
    const newQty = Math.max(1, Math.min(floor, maxQuantity === Infinity ? floor : maxQuantity));
    setQuantity(newQty);
  };

  const onReduceQuantity = () => handleQuantityChange(quantity - 1);
  const onIncreaseQuantity = () => handleQuantityChange(quantity + 1);

  // Skips the countdown and retries immediately.
  const onRetryNow = () => {
    if (!lastPriceArgsRef.current || previewLoading) return;
    clearRetryTimers();
    // Don't burn an extra attempt on a manual retry.
    retryAttemptRef.current = Math.max(0, retryAttemptRef.current - 1);
    const { quantity, sizeId, backTypeId } = lastPriceArgsRef.current;
    calculatePrice(quantity, sizeId, backTypeId, true);
  };

  const onCheckout = () => {
    if (isPricingDisabled) {
      setPricingError("Cannot proceed — pricing could not be verified. Please wait for the retry or refresh.");
      return;
    }
    if (isMaxQuantityReached) return;
    if (!selectedBackTypeId) {
      setBackTypeError("Please select a Back type to proceed.");
      const el = document.querySelector(".select_backtype_error_anchor");
      if (el) (el as HTMLElement).scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!products) { alert("No product selected"); return; }

    const checkoutData = {
      name: template?.templateType ?? products.title,
      size: selectedSizeObj?.size ?? "1.00",
      unitPrice: finalUnitPrice.toFixed(2),
      typePrice: (selectedBackObj?.price ?? 0).toFixed(2),
      totalAmount: finalTotal.toFixed(2),
      backType: selectedBackObj?.name ?? null,
      productWidth: selectedSizeObj?.productWidth ?? 0,
      discountPrice: totalDiscountAmount.toFixed(2),
      productHeight: selectedSizeObj?.productHeight ?? 0,
      productWeight: 0.25,
      orderQuantity: quantity,
      productId: products._id,
      selectedSizeId,
      selectedBackTypeId,
      templateId: template?._id ?? null,
    };

    const encoded = btoa(JSON.stringify(checkoutData));
    localStorage.setItem("checkoutData", encoded);
    setNavigationLoading(true);
    router.push("/checkout");
  };

  // Restore session — prices deliberately NOT restored; server re-verifies on mount.
  useEffect(() => {
    const encoded = localStorage.getItem("checkoutData");
    if (!encoded) return;
    try {
      const data = JSON.parse(atob(encoded));
      if (data.orderQuantity) setQuantity(Number(data.orderQuantity));
      if (data.selectedSizeId) setSelectedSizeId(String(data.selectedSizeId));
      if (data.selectedBackTypeId) setSelectedBackTypeId(String(data.selectedBackTypeId));
    } catch (err) {
      console.warn("Invalid checkoutData in localStorage", err);
    }
  }, []);

  // Render
  if (imageSrc && !loading) {
    return (
      <div>
        <SmallNavbar />
        <div className="p-4 lg:px-[34px] bg-muted min-h-[calc(100vh-68px)]">
          <div className="-mt-2 mb-2">
            <CheckoutStepper currentStep={1} wrapperStyle={{ margin: "0 -6.5rem", maxWidth: "65rem" }} />
          </div>
          <div className="grid md:grid-cols-12 grid-cols-1 gap-12">
            <div className="md:col-span-8">
              <div className="cart-box bg-white rounded-lg px-7 py-4 border">
                <div className="grid md:grid-cols-12 grid-cols-1 gap-12">
                  <div
                    className={cn(
                      "md:col-span-5 m-auto", /* p-3 bg-[#DEDDD9] */
                      selectedShape === "circle" ? "rounded-full" : "rounded-none",
                    )}
                  >
                    {(() => {
                      const name = (template?.templateType || products?.title)?.toLowerCase();
                      if (name === "circle") return <TemplateButton className="max-w-[600px]" imgSrc={imageSrc} />;
                      if (name === "square") return <TemplateButtonSq className="max-w-[600px]" imgSrc={imageSrc} />;
                      return null;
                    })()}
                  </div>

                  <div className="md:col-span-7">
                    <div className="px-0">
                      <h3 className="text-2xl text-gray-900 font-bold">Select Options</h3>
                      <h5 className="text-base font-bold mt-3">
                        {template ? template?.templateName : products?.title}
                      </h5>
                      <p className="text-slate-500 mb-3 text-sm break-all line-clamp-3">
                        {template ? "Custom template that user can modify the design" : products?.description}
                      </p>

                      <div className="flex-col gap-3 items-center flex-wrap">
                        {loading ? (
                          <div className="block h-10 mt-3">
                            <SkeletonTheme baseColor="#eef" highlightColor="#C0C0C0">
                              <Skeleton className="h-10" count={1} />
                            </SkeletonTheme>
                          </div>
                        ) : (
                          <>
                            <div className="border-t pt-3 pb-3">
                              <h5 className="text-base text-gray-900 font-bold">Button Size:</h5>
                              <p className="font-medium text-lg">
                                {selectedSizeObj?.name ?? "—"}
                                {(selectedSizeObj?.price ?? 0) > 0 ? ` +$${selectedSizeObj?.price.toFixed(2)}` : ""}
                              </p>
                              <div className="flex flex-wrap gap-4 items-center mt-1 select_size">
                                {products?.sizes?.map((size) => {
                                  const id = `size-${size._id ?? size.name}`;
                                  const isChecked = String(selectedSizeId) === String(size._id ?? size.name);
                                  return (
                                    <label key={size._id ?? size.name} htmlFor={id} className="cursor-pointer">
                                      <input
                                        type="radio"
                                        id={id}
                                        name="size"
                                        value={String(size._id ?? size.name)}
                                        checked={isChecked}
                                        onChange={onSelectSize}
                                      />
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          </>
                        )}

                        {loading ? (
                          <div className="block h-10 mt-3">
                            <SkeletonTheme baseColor="#eef" highlightColor="#C0C0C0">
                              <Skeleton className="h-10" count={1} />
                            </SkeletonTheme>
                          </div>
                        ) : (
                          <div className="border-t pt-3 pb-3">
                            <h5 className="text-base text-gray-900 font-bold">
                              BackTip Type: &nbsp;
                              <span className="text-red-600 text-xl font-bold" aria-label="required">*</span>
                            </h5>
                            <div className="flex flex-wrap gap-4 items-center mt-3">
                              {products?.backType?.map((backType) => {
                                const id = `backType-${backType._id ?? backType.name}`;
                                const isChecked = String(selectedBackTypeId) === String(backType._id ?? backType.name);
                                return (
                                  <label
                                    key={backType._id ?? backType.name}
                                    htmlFor={id}
                                    className={`flex items-center gap-2 cursor-pointer px-2 py-2 rounded-lg border ${isChecked ? "border-primary bg-primary/10" : "border-gray-300"}`}
                                  >
                                    <input
                                      type="radio"
                                      id={id}
                                      name="backType"
                                      value={String(backType._id ?? backType.name)}
                                      checked={isChecked}
                                      onChange={onSelectBacktype}
                                      className="sr-only"
                                    />
                                    <span
                                      className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${isChecked ? "border-green-600" : "border-gray-400"} flex items-center justify-center`}
                                    >
                                      {isChecked && <span className="w-2 h-2 rounded-full bg-primary" />}
                                    </span>
                                    <span className="font-medium">
                                      {backType.name}
                                      {backType.price ? (
                                        <span className="text-sm text-gray-600"> ${backType.price.toFixed(2)}</span>
                                      ) : null}
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                            {backTypeError && (
                              <p className="mt-3 select_backtype_error_anchor text-sm font-medium text-red-500">
                                {backTypeError}
                              </p>
                            )}
                          </div>
                        )}

                        <div className="flex items-end justify-between border-t pt-3 pb-3">
                          <div>
                            <h5 className="text-base text-gray-900 font-bold">Quantity:</h5>
                            <div className={cn("w-min flex items-center border border-gray-300 rounded-lg mt-3")}>
                              <button
                                type="button"
                                onClick={onReduceQuantity}
                                disabled={isPricingDisabled}
                                className="px-3.5 bg-transparent py-1.5 border rounded-l-lg text-xl disabled:opacity-50"
                              >
                                <HiMinusSmall className="block h-7 w-5" />
                              </button>
                              <input
                                type="number"
                                value={quantity}
                                onChange={(e) => {
                                  const val = e.target.value === "" ? 1 : Number(e.target.value);
                                  handleQuantityChange(val);
                                }}
                                disabled={isPricingDisabled}
                                className="w-16 outline-none text-center border-none rounded-lg disabled:opacity-50"
                                min="1"
                                max={maxQuantity < Infinity ? maxQuantity : undefined}
                              />
                              <button
                                type="button"
                                onClick={onIncreaseQuantity}
                                disabled={quantity >= maxQuantity || isPricingDisabled}
                                className="px-3.5 bg-transparent py-1.5 border rounded-r-lg text-xl disabled:opacity-50"
                              >
                                <HiMiniPlus className="block h-7 w-5" />
                              </button>
                            </div>
                          </div>
                          {/* <p className="text-right text-3xl font-bold text-red">
                            {isPricingDisabled ? "—" : finalTotal.toFixed(2)}
                          </p> */}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="md:col-span-4">
              <div className="bg-white border border-gray-200 p-6 rounded-xl shadow-sm">
                <h3 className="text-2xl text-gray-900 font-bold flex items-center gap-2 mb-4">
                  Order Summary
                </h3>
                <div className="flow-root text-sm">
                  <div className="space-y-1">
                    <SummaryRow
                      label="Button Size"
                      value={<span className="text-success font-medium">{selectedSizeObj?.name ?? "—"}</span>}
                      loading={loading}
                    />
                    <SummaryRow
                      label="Unit Price"
                      value={
                        isPricingDisabled ? (
                          <span className="text-red-400 font-medium">Unavailable</span>
                        ) : (
                          <span className="flex items-baseline gap-3">
                            <span className="text-xl font-bold text-gray-900">
                              ${finalUnitPrice.toFixed(2)}
                            </span>
                            {totalDiscountPercent ? (
                              <span className="text-lg text-gray-500 line-through opacity-80">
                                ${basicUnitPrice.toFixed(2)}
                              </span>
                            ) : null}
                          </span>
                        )
                      }
                      loading={loading}
                    />
                    {template && (
                      <SummaryRow
                        label="Template Price"
                        value={
                          <span className="text-success font-medium text-gray-900">
                            ${(template.templatePrice ?? 0).toFixed(2)}
                          </span>
                        }
                        loading={loading}
                      />
                    )}
                    <SummaryRow
                      label="Quantity"
                      value={<span className="text-success font-medium text-gray-900">{quantity}</span>}
                      loading={loading}
                    />
                    {!isPricingDisabled && totalDiscountPercent > 0 && (
                      <SummaryRow
                        label={`Discount (${totalDiscountPercent}%)`}
                        value={
                          <span className="text-success font-medium text-gray-900">
                            ${totalDiscountAmount.toFixed(2)}
                          </span>
                        }
                        loading={loading}
                      />
                    )}
                  </div>
                  <div className="my-4 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
                  <div className="flex items-center justify-between py-3.5 px-4 bg-secondary rounded-xl">
                    <p className="text-base font-bold text-foreground">Order Total</p>
                    {loading ? (
                      <div className="h-6 w-20 bg-muted animate-pulse rounded" />
                    ) : (
                      <div className="text-right">
                        {isPricingDisabled ? (
                          <p className="text-sm font-semibold text-red-500">Pricing unavailable</p>
                        ) : (
                          <p className="text-xl font-bold text-foreground">${finalTotal.toFixed(2)}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Pricing error / retry banner ───────────────────────────── */}
              {isPricingDisabled && pricingError && (
                <div className="mt-5 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50/70 px-5 py-3.5 text-sm text-red-800">
                  <svg
                    className="h-5 w-5 text-red-600 flex-shrink-0"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  <span>Pricing isn &apso; t available right now. Please try again soon.</span>
                </div>
              )}
              {/* ─────────────────────────────────────────────────────────── */}

              <div className="mt-4 flex flex-col gap-3 pb-12">
                <Button
                  onClick={onCheckout}
                  variant={"default"}
                  disabled={isPricingDisabled}
                  className="w-full h-12 text-base font-semibold bg-primary hover:bg-primary/85 text-primary-foreground rounded-xl shadow-md hover:shadow-lg transition-all duration-200 group disabled:opacity-60 disabled:pointer-events-none"
                >
                  <Loader loading={navigationLoading}>
                    <span>{isPricingDisabled ? "Pricing Unavailable" : "Proceed to Checkout"}</span>
                  </Loader>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  } else if (!imageSrc && !loading) {
    return (
      <>
        <SmallNavbar />
        <div className="p-4 lg:px-[34px] bg-muted min-h-[calc(100vh-68px)]">
          <div className="text-center">
            <h2 className="text-4xl font-bold mb-8 mt-8">You have no product in your cart</h2>
            <Button onClick={() => router.push("/")} className="px-4 sm:px-6 lg:px-8">
              Design Now <ArrowRight className="h-4 w-4 ml-1.5 inline" />
            </Button>
          </div>
        </div>
      </>
    );
  } 
  else {
    return <div></div>;
  }
};

export default DesignPreview;
