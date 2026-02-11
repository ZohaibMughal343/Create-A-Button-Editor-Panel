"use client";

import TemplateButton from "@/app/(dashboard)/templateButton";
import { useRouter, useSearchParams } from "next/navigation";
import { HiMinusSmall, HiMiniPlus } from "react-icons/hi2";
import { useEffect, useState, useCallback } from "react";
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

interface ITemplateType {
  _id: string;
  templateName?: string;
  templatePrice?: number;
}

interface IProductSize {
  _id?: string;
  name: string;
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
    <p className={`text-[16px] ${isBold ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
      {label}
    </p>
    {
      loading ? (
        <div className="h-5 w-8">
          <SkeletonTheme baseColor="#eef" highlightColor="#C0C0C0">
            <Skeleton className="h-5 w-8" count={1} />
          </SkeletonTheme>
        </div>
      ) : (
        <p className={`${isBold ? "text-base font-bold" : "text-sm font-semibold"} text-foreground transition-colors`}>
          {value}
        </p>
      )
    }
  </div >
);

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
  const [selectedBackTypeId, setSelectedBackTypeId] = useState<string | null>(
    null,
  );
  const [backTypeError, setBackTypeError] = useState<string | null>(null);

  const { selectedShape } = useCanvasShape();

  const [quantity, setQuantity] = useState<number>(1);
  const [finalUnitPrice, setFinalUnitPrice] = useState<number>(0); // dollars per unit
  const [finalTotal, setFinalTotal] = useState<number>(0); // dollars total

  const [totalDiscountPercent, setTotalDiscountPercent] = useState<number>(0);
  const [totalDiscountAmount, setTotalDiscountAmount] = useState<number>(0);

  const [loading, setLoading] = useState<boolean>(true);
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);

  const { template: templatesData } = useInfiniteTemplates({ templateId });

  // get image from local storage
  useEffect(() => {
    const imgData = localStorage.getItem("previewImage");
    if (imgData) setImageSrc(imgData);
    setLoading(false);
  }, []);

  // set template from hook
  useEffect(() => {
    if (templatesData) setTemplate(templatesData);
  }, [templatesData, searchParams]);

  // fetch product filtered by selectedShape (same as original)
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `${API_BASE}/api/v1/products?canvasElement=${selectedShape}`,
        );
        const apiResponse = await response.json();
        if (!response.ok)
          throw new Error(apiResponse?.message || "Failed to fetch products");
        const firstProduct: IProductType = apiResponse.data;
        setProducts(firstProduct);

        // pick default size if available
        if (firstProduct.sizes && firstProduct.sizes.length > 0) {
          setSelectedSizeId((prev) => {
            // If we already have a value (from restore or previous user selection)
            if (prev) return prev;

            const defaultSize = firstProduct.sizes![0];
            return String(defaultSize._id ?? defaultSize.name);
          });
        }

        // pick default back type if available
        if (firstProduct.backType && firstProduct.backType.length > 0) {
          // don't auto-select; user must choose; comment out auto-select to keep previous UX
          // setSelectedBackTypeId(String(firstProduct.backType[0]._id ?? firstProduct.backType[0].name));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template, selectedShape]);

  // helper to get selected size/back objects from product
  const selectedSizeObj =
    products?.sizes?.find((s) => String(s._id) === String(selectedSizeId)) ??
    null;
  const selectedBackObj =
    products?.backType?.find(
      (b) => String(b._id) === String(selectedBackTypeId),
    ) ?? null;

  const applyingDiscounts = useCallback((apiResponse: any) => {
    if (!apiResponse) return;

    // apply returned price data from API
    setFinalUnitPrice(Number(apiResponse.unitPrice));
    setFinalTotal(Number(apiResponse.total));
    setTotalDiscountPercent(Number(apiResponse.discountPercentage));
    setTotalDiscountAmount(Number(apiResponse.discountPercentage) / 100);
  }, []);

  const applyingFallbackDiscounts = useCallback(
    (quantity: any) => {
      if (!products) return;

      // fallback client-side calc:
      const base = products.price ?? products.price ?? 0; // base product price decimal
      const sizeExtra = selectedSizeObj?.price ?? 0;
      const typeExtra = selectedBackObj?.price ?? 0;
      // volume pricing fallback: naive tiers if present on product (if server included them in response earlier)
      // here we simply approximate: if product has no priceTiers, apply base + extras
      let unit = base + sizeExtra + typeExtra + (template?.templatePrice ?? 0);
      setFinalUnitPrice(unit);
      setFinalTotal(unit * quantity);
      setTotalDiscountPercent(0);
      setTotalDiscountAmount(0);
    },
    [
      products,
      selectedBackObj?.price,
      selectedSizeObj?.price,
      template?.templatePrice,
    ],
  );

  const fetchCalculatePrice = useCallback(
    async (
      quantity: number,
      sizeId?: string | null,
      backTypeId?: string | null,
    ) => {
      if (!products) return;

      const body = {
        productId: products._id,
        quantity,
        sizeId: sizeId ?? null,
        backTypeId: backTypeId ?? null,
        templatePrice: template?.templatePrice ?? 0, // pass template price if any
      };
      const response = await fetch(
        `${API_BASE}/api/v1/products/price-preview`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        },
      );
      const apiResponse = await response.json();
      if (!response.ok) {
        throw new Error(
          apiResponse?.message || "Failed To Fetch Price Preview.",
        );
      }
      return apiResponse;
    },
    [products, template?.templatePrice],
  );

  // Price preview: call backend to compute unitPrice & total for given combination
  const calculatePrice = useCallback(
    async (
      quantity: number,
      sizeId?: string | null,
      backTypeId?: string | null,
    ) => {
      if (!products) return;
      setPreviewLoading(true);
      try {
        const apiResponse = await fetchCalculatePrice(
          quantity,
          sizeId,
          backTypeId,
        );
        applyingDiscounts(apiResponse);
      } catch (err) {
        console.warn("Failed to fetch price preview from server:", err);
        applyingFallbackDiscounts(quantity);
      } finally {
        setPreviewLoading(false);
      }
    },
    [
      fetchCalculatePrice,
      applyingDiscounts,
      products,
      applyingFallbackDiscounts,
    ],
  );

  // debounce preview when quantity / selections change
  useEffect(() => {
    if (!products) return;
    const timer = setTimeout(() => {
      calculatePrice(quantity, selectedSizeId, selectedBackTypeId);
    }, 220);
    return () => clearTimeout(timer);
  }, [quantity, selectedSizeId, selectedBackTypeId, products, calculatePrice]);

  // Handlers
  const selectSize = (e: React.ChangeEvent<HTMLInputElement>) => {
    const sizeId = e.target.value;
    setSelectedSizeId(sizeId);
  };

  const selectBacktype = (e: React.ChangeEvent<HTMLInputElement>) => {
    const backId = e.target.value;
    setSelectedBackTypeId(backId);
    setBackTypeError(null);
  };

  const handleQuantityChange = (value: number) => {
    const newQty = Math.max(1, Math.floor(value)); // never go below 1
    setQuantity(newQty);
  };

  const onReduceQuantity = () => handleQuantityChange(quantity - 1);
  const onIncreaseQuantity = () => handleQuantityChange(quantity + 1);

  const onCheckout = () => {
    // Validate back type presence
    if (!selectedBackTypeId) {
      setBackTypeError("Please select a Back type to proceed.");
      const el = document.querySelector(".select_backtype_error_anchor");
      if (el)
        (el as HTMLElement).scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      return;
    }

    if (!products) {
      alert("No product selected");
      return;
    }

    const checkoutData = {
      name: template?.templateName ?? products.title,
      size: selectedSizeObj?.name ?? "",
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

  // Restore from local storage checkout snapshot if present
  useEffect(() => {
    const encoded = localStorage.getItem("checkoutData");
    if (!encoded) return;
    try {
      const data = JSON.parse(atob(encoded));
      if (data.orderQuantity) setQuantity(Number(data.orderQuantity));
      if (data.selectedSizeId) setSelectedSizeId(String(data.selectedSizeId));
      if (data.selectedBackTypeId)
        setSelectedBackTypeId(String(data.selectedBackTypeId));
      if (data.totalAmount) {
        setFinalTotal(Number(data.totalAmount));
        setFinalUnitPrice(
          Number(
            data.unitPrice ??
            Number(data.totalAmount) / (data.orderQuantity || 1),
          ),
        );
      }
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
          <div className="my-4">
            <CheckoutStepper currentStep={1} wrapperStyle={{ margin: "0 -6.5rem", maxWidth: "65rem" }} />
          </div>
          <div className="grid md:grid-cols-12 grid-cols-1 gap-12">
            <div className="md:col-span-8">
              <div className="cart-box bg-white rounded-lg px-7 py-4 border">
                <div className="grid md:grid-cols-12 grid-cols-1 gap-12">
                  <div
                    className={cn(
                      "md:col-span-5 m-auto p-3 bg-[#DEDDD9]",
                      selectedShape === "circle"
                        ? "rounded-full"
                        : "rounded-none",
                    )}
                  >
                    {(() => {
                      const name = (
                        template?.templateName || products?.title
                      )?.toLowerCase();
                      if (name === "circle")
                        return (
                          <TemplateButton
                            className="max-w-[600px]"
                            imgSrc={imageSrc}
                          />
                        );
                      if (name === "button")
                        return (
                          <TemplateButtonSq
                            className="max-w-[600px]"
                            imgSrc={imageSrc}
                          />
                        );
                      return null;
                    })()}
                  </div>

                  <div className="md:col-span-7">
                    <div className="px-0">
                      <h3 className="text-2xl text-gray-900 font-bold">
                        Select Options
                      </h3>
                      <h5 className="text-base font-bold mt-3">
                        {template ? template?.templateName : products?.title}
                      </h5>
                      <p className="text-slate-500 mb-3 text-sm break-all line-clamp-3">
                        {template
                          ? "Custom template that user can modify the design"
                          : products?.description}
                      </p>

                      <div className="flex-col gap-3 items-center flex-wrap">
                        {loading ? (
                          <div className="block h-10 mt-3">
                            <SkeletonTheme
                              baseColor="#eef"
                              highlightColor="#C0C0C0"
                            >
                              <Skeleton className="h-10" count={1} />
                            </SkeletonTheme>
                          </div>
                        ) : (
                          <>
                            <div className="border-t pt-3 pb-3">
                              <h5 className="text-base text-gray-900 font-bold">
                                Button Size:
                              </h5>
                              <p className="font-medium text-lg">
                                {selectedSizeObj?.name ?? "—"}
                                {(selectedSizeObj?.price ?? 0) > 0
                                  ? ` +$${selectedSizeObj?.price.toFixed(2)}`
                                  : ""}
                              </p>

                              <div className="flex flex-wrap gap-4 items-center mt-1 select_size">
                                {products?.sizes?.map((size) => {
                                  const id = `size-${size._id ?? size.name}`;
                                  const isChecked = String(selectedSizeId) === String(size._id ?? size.name);

                                  return (
                                    <label
                                      key={size._id ?? size.name}
                                      htmlFor={id}
                                      className="cursor-pointer"
                                    >
                                      <input
                                        type="radio"
                                        id={id}
                                        name="size"
                                        value={String(size._id ?? size.name)}
                                        checked={isChecked}
                                        onChange={selectSize}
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
                            <SkeletonTheme
                              baseColor="#eef"
                              highlightColor="#C0C0C0"
                            >
                              <Skeleton className="h-10" count={1} />
                            </SkeletonTheme>
                          </div>
                        ) : (
                          <div className="border-t pt-3 pb-3">
                            <h5 className="text-base text-gray-900 font-bold">
                              BackTip Type: &nbsp;
                              <span
                                className="text-red-600 text-xl font-bold"
                                aria-label="required"
                              >
                                *
                              </span>
                            </h5>

                            <div className="flex flex-wrap gap-4 items-center mt-3">
                              {products?.backType?.map((backType) => {
                                const id = `backType-${backType._id ?? backType.name}`;
                                const isChecked =
                                  String(selectedBackTypeId) ===
                                  String(backType._id ?? backType.name);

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
                                      value={String(
                                        backType._id ?? backType.name,
                                      )}
                                      checked={isChecked}
                                      onChange={selectBacktype}
                                      className="sr-only"
                                    />
                                    <span
                                      className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${isChecked ? "border-green-600" : "border-gray-400"} flex items-center justify-center`}
                                    >
                                      {isChecked && (
                                        <span className="w-2 h-2 rounded-full bg-primary" />
                                      )}
                                    </span>
                                    <span className="font-medium">
                                      {backType.name}
                                      {backType.price ? (
                                        <span className="text-sm text-gray-600">
                                          {" "}
                                          ${backType.price.toFixed(2)}
                                        </span>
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
                            <h5 className="text-base text-gray-900 font-bold">
                              Quantity:
                            </h5>
                            <div className="w-min flex items-center border border-gray-300 rounded-lg mt-3">
                              <button
                                onClick={onReduceQuantity}
                                className="px-3.5 bg-transparent py-1.5 border rounded-l-lg text-xl"
                              >
                                <HiMinusSmall className="block h-7 w-5" />
                              </button>
                              <input
                                type="number"
                                value={quantity}
                                onChange={(e) => {
                                  const val =
                                    e.target.value === ""
                                      ? 1
                                      : Number(e.target.value);
                                  handleQuantityChange(val);
                                }}
                                className="w-16 outline-none text-center border-none rounded-lg"
                                min="1"
                              />
                              <button
                                onClick={onIncreaseQuantity}
                                className="px-3.5 bg-transparent py-1.5 border rounded-r-lg text-xl"
                              >
                                <HiMiniPlus className="block h-7 w-5" />
                              </button>
                            </div>
                          </div>
                          <p className="text-right text-3xl font-bold text-red">
                            ${previewLoading ? "..." : finalTotal.toFixed(2)}
                          </p>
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
                  {/* <Receipt className="h-6 w-6 text-primary" /> */}
                  Order Summary
                </h3>
                <div className="flow-root text-sm">
                  <div className="space-y-1">
                    <SummaryRow
                      label="Button Size"
                      loading={loading}
                      isBold={true}
                      value={selectedSizeObj?.name ?? "—"}
                    />
                    <SummaryRow
                      label="Unit Price"
                      loading={loading}
                      isBold={true}
                      value={`$${finalUnitPrice.toFixed(2)}`}
                    />
                    {template && (
                      <SummaryRow
                        label="Template Price"
                        loading={loading}
                        isBold={false}
                        value={`$${(template.templatePrice ?? 0).toFixed(2)}`}
                      />
                    )}
                    <SummaryRow
                      label="Quantity"
                      loading={loading}
                      isBold={true}
                      value={quantity}
                    />
                    {totalDiscountPercent > 0 && (
                      <SummaryRow
                        label="Discount"
                        loading={loading}
                        isBold={false}
                        value={
                          <span className="text-green-600 font-medium">
                            -${totalDiscountAmount.toFixed(2)} (
                            {totalDiscountPercent}%)
                          </span>
                        }
                      />
                    )}
                  </div>
                  <div className="my-4 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
                  <div className="flex items-center justify-between py-3 bg-gray-50 px-3 rounded-lg">
                    <p className="text-lg font-bold text-gray-900">
                      Order Total
                    </p>
                    {loading ? (
                      <div className="h-5 w-12">
                        <SkeletonTheme
                          baseColor="#eef"
                          highlightColor="#C0C0C0"
                        >
                          <Skeleton className="h-5 w-12" count={1} />
                        </SkeletonTheme>
                      </div>
                    ) : (
                      <p className="text-xl font-bold text-gray-900">
                        ${finalTotal.toFixed(2)}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end pb-12">
                <Button
                  onClick={onCheckout}
                  variant={"default"}
                  className="w-full h-12 text-base font-semibold bg-primary hover:bg-primary/85 text-primary-foreground rounded-xl shadow-md hover:shadow-lg transition-all duration-200 group"
                >
                  <Loader loading={navigationLoading}>
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="h-4 w-4 ml-1.5 inline" />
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
            <h2 className="text-4xl font-bold mb-8 mt-8">
              You have no product in your cart
            </h2>
            <Button
              onClick={() => router.push("/")}
              className="px-4 sm:px-6 lg:px-8"
            >
              Design Now <ArrowRight className="h-4 w-4 ml-1.5 inline" />
            </Button>
          </div>
        </div>
      </>
    );
  } else {
    return <h1>Loading...</h1>;
  }
};

export default DesignPreview;
