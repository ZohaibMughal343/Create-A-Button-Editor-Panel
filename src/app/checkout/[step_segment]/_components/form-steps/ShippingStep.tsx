"use client";

import { useOrder } from "@/context/OrderContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Check,
  Truck,
  Zap,
  Clock,
  LockKeyhole,
  AlertCircle,
  User,
  Mail,
  MapPin,
  Phone,
  Hash,
} from "lucide-react";
import { useEffect, useState, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import { Country, State, City } from "country-state-city";
import type { ICountry, IState, ICity } from "country-state-city";
import { cn } from "@/lib/utils";
// @ts-ignore
import Skeleton, { SkeletonTheme } from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ShippingRate {
  carrier?: string;
  service?: string;
  delivery_days?: number;
  rate: number;
  currency?: string;
}

interface FormErrors {
  guestEmail?: string;
  firstName?: string;
  lastName?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  phone?: string;
  zipCode?: string;
}

interface ICheckoutData {
  name: string;
  size: string;
  unitPrice: string;
  totalAmount: string;
  backType: string | null;
  productWidth: number;
  discountPrice: number;
  productId: string;
  productHeight: number;
  productWeight?: number;
  orderQuantity: number;
}

export interface ShippingStepProps {
  onBack: () => void;
}

// ─── Constants & helpers ──────────────────────────────────────────────────────

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

const PACKAGE_RULES = [
  {
    name: 'Padded 9x6 (1.00")',
    sizeSet: [1.0],
    minQty: 1,
    maxQty: 100,
    dimensions: { length: 9, width: 6, height: 1, weight: null },
  },
  {
    name: 'Padded 9x6 (1.25")',
    sizeSet: [1.25],
    minQty: 1,
    maxQty: 100,
    dimensions: { length: 9, width: 6, height: 1, weight: null },
  },
  {
    name: 'Padded 9x6 (2.25")',
    sizeSet: [2.25],
    minQty: 1,
    maxQty: 50,
    dimensions: { length: 9, width: 6, height: 1, weight: null },
  },
  {
    name: 'Padded 9x6 (2.50")',
    sizeSet: [2.5],
    minQty: 1,
    maxQty: 40,
    dimensions: { length: 9, width: 6, height: 1, weight: null },
  },
  {
    name: 'Padded 9x6 (3.00")',
    sizeSet: [3.0],
    minQty: 1,
    maxQty: 40,
    dimensions: { length: 9, width: 6, height: 1, weight: null },
  },
  {
    name: 'Padded 12x8 (1.00")',
    sizeSet: [1.0],
    minQty: 1,
    maxQty: 400,
    dimensions: { length: 12, width: 8, height: 2, weight: null },
  },
  {
    name: 'Padded 12x8 (1.25")',
    sizeSet: [1.25],
    minQty: 1,
    maxQty: 400,
    dimensions: { length: 12, width: 8, height: 2, weight: null },
  },
  {
    name: 'Padded 12x8 (2.25")',
    sizeSet: [2.25],
    minQty: 1,
    maxQty: 100,
    dimensions: { length: 12, width: 8, height: 2, weight: null },
  },
  {
    name: 'Padded 12x8 (2.50")',
    sizeSet: [2.5],
    minQty: 1,
    maxQty: 100,
    dimensions: { length: 12, width: 8, height: 2, weight: null },
  },
  {
    name: 'Padded 12x8 (3.00")',
    sizeSet: [3.0],
    minQty: 1,
    maxQty: 100,
    dimensions: { length: 12, width: 8, height: 2, weight: null },
  },
  {
    name: 'Box 6x6x6 (1.00")',
    sizeSet: [1.0],
    minQty: 1,
    maxQty: 1000,
    dimensions: { length: 6, width: 6, height: 6, weight: null },
  },
  {
    name: 'Box 6x6x6 (1.25")',
    sizeSet: [1.25],
    minQty: 1,
    maxQty: 1000,
    dimensions: { length: 6, width: 6, height: 6, weight: null },
  },
  {
    name: 'Box 6x6x6 (2.25")',
    sizeSet: [2.25],
    minQty: 1,
    maxQty: 150,
    dimensions: { length: 6, width: 6, height: 6, weight: null },
  },
  {
    name: 'Box 6x6x6 (2.50")',
    sizeSet: [2.5],
    minQty: 1,
    maxQty: 150,
    dimensions: { length: 6, width: 6, height: 6, weight: null },
  },
  {
    name: 'Box 6x6x6 (3.00")',
    sizeSet: [3.0],
    minQty: 1,
    maxQty: 150,
    dimensions: { length: 6, width: 6, height: 6, weight: null },
  },
  {
    name: 'Box 12x6x8 (1.00")',
    sizeSet: [1.0],
    minQty: 1,
    maxQty: 5000,
    dimensions: { length: 12, width: 6, height: 8, weight: null },
  },
  {
    name: 'Box 12x6x8 (1.25")',
    sizeSet: [1.25],
    minQty: 1,
    maxQty: 5000,
    dimensions: { length: 12, width: 6, height: 8, weight: null },
  },
  {
    name: 'Box 12x6x8 (2.25")',
    sizeSet: [2.25],
    minQty: 1,
    maxQty: 1500,
    dimensions: { length: 12, width: 6, height: 8, weight: null },
  },
  {
    name: 'Box 12x6x8 (2.50")',
    sizeSet: [2.5],
    minQty: 1,
    maxQty: 1000,
    dimensions: { length: 12, width: 6, height: 8, weight: null },
  },
  {
    name: 'Box 12x6x8 (3.00")',
    sizeSet: [3.0],
    minQty: 1,
    maxQty: 400,
    dimensions: { length: 12, width: 6, height: 8, weight: null },
  },
  {
    name: 'Box 12x12x7 (1.00")',
    sizeSet: [1.0],
    minQty: 1,
    maxQty: 10000,
    dimensions: { length: 12, width: 12, height: 7, weight: null },
  },
  {
    name: 'Box 12x12x7 (1.25")',
    sizeSet: [1.25],
    minQty: 1,
    maxQty: 10000,
    dimensions: { length: 12, width: 12, height: 7, weight: null },
  },
  {
    name: 'Box 12x12x7 (2.25")',
    sizeSet: [2.25],
    minQty: 1,
    maxQty: 2500,
    dimensions: { length: 12, width: 12, height: 7, weight: null },
  },
  {
    name: 'Box 12x12x7 (2.50")',
    sizeSet: [2.5],
    minQty: 1,
    maxQty: 2500,
    dimensions: { length: 12, width: 12, height: 7, weight: null },
  },
  {
    name: 'Box 12x12x7 (3.00")',
    sizeSet: [3.0],
    minQty: 1,
    maxQty: 1500,
    dimensions: { length: 12, width: 12, height: 7, weight: null },
  },
];

const findPackageRule = (size?: string) => {
  if (!size) return null;
  const num = parseFloat(size);
  if (isNaN(num)) return null;
  const exact = PACKAGE_RULES.filter((r) => r.sizeSet.includes(num));
  if (exact.length)
    return exact.sort((a, b) => a.sizeSet.length - b.sizeSet.length)[0];
  const range = PACKAGE_RULES.filter((r) => {
    if (r.sizeSet.length < 2) return false;
    return num >= Math.min(...r.sizeSet) && num <= Math.max(...r.sizeSet);
  });
  if (range.length)
    return range.sort((a, b) => {
      const ar = Math.max(...a.sizeSet) - Math.min(...a.sizeSet);
      const br = Math.max(...b.sizeSet) - Math.min(...b.sizeSet);
      return ar - br;
    })[0];
  return PACKAGE_RULES[PACKAGE_RULES.length - 1];
};

const getDeliveryIcon = (days?: number) => {
  if (!days) return Truck;
  if (days <= 2) return Zap;
  if (days <= 5) return Truck;
  return Clock;
};

const getDeliveryLabel = (days?: number) => {
  if (!days) return "Estimated delivery unavailable";
  if (days === 1) return "Arrives tomorrow";
  if (days <= 2) return `Express delivery (${days} days)`;
  if (days <= 5) return `Standard delivery (${days} days)`;
  return `${days} business days`;
};

// ─── Input component ─────────────────────────────────────────────────────────

const FormField = ({
  label,
  id,
  type = "text",
  placeholder,
  value,
  onChange,
  error,
  icon: Icon,
  disabled,
}: {
  label: string;
  id: string;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => void;
  error?: string;
  icon?: React.ElementType;
  disabled?: boolean;
}) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="text-sm font-medium text-foreground">
      {label}
    </label>
    <div className="relative">
      {Icon && (
        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
      )}
      <input
        id={id}
        name={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={cn(
          "w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors",
          "focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary",
          "disabled:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60",
          Icon ? "pl-9" : "",
          error ? "border-red-400 focus:ring-red-300" : "border"
        )}
      />
    </div>
    {error && (
      <p className="text-xs text-red-500 flex items-center gap-1">
        <AlertCircle className="w-3 h-3" />
        {error}
      </p>
    )}
  </div>
);

// ─── Skeleton ────────────────────────────────────────────────────────────────

const RateSkeleton = () => (
  <div className="space-y-3">
    {[0, 1, 2].map((i) => (
      <div
        key={i}
        className="flex items-center justify-between rounded-xl border border p-4 animate-pulse"
      >
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 rounded-full bg-muted" />
          <div className="w-10 h-10 rounded-lg bg-muted" />
          <div className="space-y-2">
            <div className="h-4 w-28 rounded bg-muted" />
            <div className="h-3 w-20 rounded bg-muted" />
          </div>
        </div>
        <div className="space-y-1 text-right">
          <div className="h-5 w-14 rounded bg-muted" />
          <div className="h-3 w-8 rounded bg-muted" />
        </div>
      </div>
    ))}
    <div className="flex justify-center gap-1 pt-1">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="w-2 h-2 rounded-full bg-primary animate-bounce"
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </div>
  </div>
);

// ─── Component ────────────────────────────────────────────────────────────────

const ShippingStep = ({ onBack }: ShippingStepProps) => {
  const { order, readCheckoutData } = useOrder();
  const session = useSession();

  const [formData, setFormData] = useState({
    guestEmail: "",
    firstName: "",
    lastName: "",
    address: "",
    city: "",
    state: "",
    country: "US",
    phone: "",
    zipCode: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [checkoutData, setCheckoutData] = useState<ICheckoutData | null>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);

  const [countries, setCountries] = useState<ICountry[]>([]);
  const [states, setStates] = useState<IState[]>([]);
  const [cities, setCities] = useState<ICity[]>([]);

  const [shipmentId, setShipmentId] = useState<string | null>(null);
  const [shipmentRates, setShipmentRates] = useState<ShippingRate[]>([]);
  const [selectedRate, setSelectedRate] = useState<ShippingRate | null>(null);
  const [selectedRateIndex, setSelectedRateIndex] = useState<number>(0);
  const [ratesLoading, setRatesLoading] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);

  // New: shape selection with tabs
  const [buttonAppearance, setButtonAppearance] = useState<"circle" | "square">(() => {
    return ((localStorage.getItem("buttonAppearance") as "circle" | "square") || "circle");
  });

  const controllerRef = useRef<AbortController | null>(null);

  const isCityDisable = !formData.state;
  const hasCityOptions = cities.length > 0;

  // ─── Init ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    // Restore design image
    const img = localStorage.getItem("designImage");
    if (img) setImageSrc(img);
    // Restore shipping form
    const form = localStorage.getItem("checkoutForm");
    if (form) {
      try {
        setFormData((prev) => ({ ...prev, ...JSON.parse(form) }));
      } catch {
        /* ignore */
      }
    }
    // Restore shipmentId
    const sid = localStorage.getItem("shipmentId");
    if (sid) setShipmentId(sid);
  }, []);

  useEffect(() => {
    // Restore checkout data from localStorage
    const decoded = readCheckoutData();
    if (decoded) setCheckoutData(decoded);
  }, [readCheckoutData]);

  useEffect(() => {
    setCountries(Country.getAllCountries());
  }, []);

  useEffect(() => {
    if (formData.country) {
      setStates(State.getStatesOfCountry(formData.country));
      setCities([]);
    }
  }, [formData.country]);

  useEffect(() => {
    if (formData.state) {
      setCities(City.getCitiesOfState(formData.country, formData.state));
      setFormData((prev) => ({ ...prev, city: "" }));
    }
  }, [formData.state, formData.country]);

  // ─── Shipping rates ────────────────────────────────────────────────────────

  const fetchShipmentRate = async (signal?: AbortSignal) => {
    setRatesLoading(true);
    try {
      const packageRule = findPackageRule(checkoutData?.size);
      const maxQty = packageRule?.maxQty ?? 400;
      const orderedItems = [
        {
          name: checkoutData?.name || "Button",
          size: checkoutData?.size || "",
          quantity: checkoutData?.orderQuantity ?? 1,
        },
      ];

      const res = await fetch(`${API_BASE}/api/v1/shipments/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({
          to_address: {
            name: `${formData.firstName} ${formData.lastName}`,
            street1: formData.address,
            city: formData.city,
            state: formData.state,
            zip: formData.zipCode,
            country: formData.country,
            email: formData.guestEmail,
            phone: formData.phone,
          },
          from_address: {
            street1: process.env.NEXT_PUBLIC_SHIPPING_FROM_STREET1,
            street2: process.env.NEXT_PUBLIC_SHIPPING_FROM_STREET2,
            city: process.env.NEXT_PUBLIC_SHIPPING_FROM_CITY,
            state: process.env.NEXT_PUBLIC_SHIPPING_FROM_STATE,
            zip: process.env.NEXT_PUBLIC_SHIPPING_FROM_ZIP,
            country: process.env.NEXT_PUBLIC_SHIPPING_FROM_COUNTRY,
            company: process.env.NEXT_PUBLIC_SHIPPING_FROM_COMPANY,
            phone: process.env.NEXT_PUBLIC_SHIPPING_FROM_PHONE,
          },
          orderedItems,
          easypost_shipment_id: shipmentId,
        }),
      });
      const json = await res.json();
      if (!json.success)
        throw new Error(json.message || "Failed to fetch shipping rates.");
      setShipmentId(json.data.shipment_id);
      localStorage.setItem("shipmentId", json.data.shipment_id);
      const filtered: ShippingRate[] = json.data.rates.filter(
        (r: any) =>
          r.carrier === "FedExDefault" ||
          r.carrier === "UPSDAP" ||
          r.carrier === "USPS"
      );
      setShipmentRates(filtered);
      setSelectedRate(filtered[0] ?? null);
      setSelectedRateIndex(0);
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        console.error(err);
        setShipmentRates([]);
        setSelectedRate(null);
      }
    } finally {
      setRatesLoading(false);
    }
  };

  // Debounced rate fetch when address fields change
  useEffect(() => {
    if (controllerRef.current) controllerRef.current.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const allFilled = Object.values(formData).every((v) => v !== "");
    const timer = setTimeout(() => {
      if (allFilled) fetchShipmentRate(controller.signal);
      else {
        setShipmentRates([]);
        setSelectedRate(null);
      }
    }, 1000);
    return () => {
      if (controllerRef.current) controllerRef.current.abort();
      clearTimeout(timer)
    };
  }, [formData]);

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const onInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
    if (errors[id as keyof FormErrors])
      setErrors((prev) => ({ ...prev, [id]: undefined }));
  };

  const validateForm = () => {
    const newErrors: FormErrors = {};
    const required: (keyof typeof formData)[] = [
      "guestEmail",
      "firstName",
      "lastName",
      "address",
      "city",
      "state",
      "country",
      "phone",
      "zipCode",
    ];
    required.forEach((key) => {
      if (!formData[key]) newErrors[key] = "This field is required";
    });
    if (
      formData.guestEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.guestEmail)
    ) {
      newErrors.guestEmail = "Please enter a valid email address";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateForm() || !checkoutData) return;
    setIsSubmitting(true);
    setOrderError(null);

    try {
      // Save form to localStorage for session restore
      localStorage.setItem("checkoutForm", JSON.stringify(formData));

      // Get design image
      const imageData = localStorage.getItem("designImage");
      if (!imageData)
        throw new Error(
          "No design image found. Please go back and upload your design."
        );

      // Convert base64 to File
      const byteString = atob(imageData.split(",")[1]);
      const mimeString = imageData.split(",")[0].split(":")[1].split(";")[0];
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++)
        ia[i] = byteString.charCodeAt(i);
      const file = new File(
        [new Blob([ab], { type: mimeString })],
        "design.png",
        { type: mimeString }
      );

      const packageRule = findPackageRule(checkoutData.size);
      const maxQty = packageRule?.maxQty ?? 400;
      const orderedItems = [
        {
          name: checkoutData.name || "Button",
          size: checkoutData.size || "",
          quantity: checkoutData.orderQuantity ?? 1,
        },
      ];

      const cart = [
        {
          productId: checkoutData.productId,
          title: "Button",
          orderQuantity: checkoutData.orderQuantity,
          price: Number(checkoutData.unitPrice),
          originalPrice: Number(checkoutData.unitPrice),
          backType: checkoutData.backType,
          size: checkoutData.size,
          status: "active",
          productWidth: checkoutData.productWidth,
          productHeight: checkoutData.productHeight,
        },
      ];

      const uniqueId = `${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      const fd = new FormData();
      fd.append("orderId", uniqueId);
      if (session.data?.user?.id) fd.append("user", session.data.user.id);
      fd.append("email", formData.guestEmail);
      fd.append("name", `${formData.firstName} ${formData.lastName}`);
      fd.append("address", formData.address);
      fd.append("city", formData.city);
      fd.append("country", formData.country);
      fd.append("contact", formData.phone);
      fd.append("zipCode", formData.zipCode);
      fd.append("totalAmount", checkoutData.totalAmount.toString());
      fd.append("shippingCost", "0");
      fd.append("subTotal", checkoutData.totalAmount.toString());
      fd.append("size", checkoutData.size);
      fd.append("cart", JSON.stringify(cart));
      fd.append("image", file);
      fd.append("paymentMethod", "credit-card");
      fd.append("shipment_id", shipmentId ?? "");
      fd.append("shipment_rate", JSON.stringify(selectedRate));
      fd.append("orderedItems", JSON.stringify(orderedItems));

      const controller = new AbortController();
      controllerRef.current = controller;

      const orderRes = await fetch(`${API_BASE}/api/v1/orders/create`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.data?.accessToken}` },
        body: fd,
        signal: controller.signal
      });
      const orderJson = await orderRes.json();

      if (!orderRes.ok) {
        const errCode = orderJson?.error;
        if (errCode === "INSUFFICIENT_STOCK") {
          const avail = orderJson?.available;
          setOrderError(
            avail != null
              ? `Not enough stock. Only ${avail} units available. Please go back and reduce your quantity.`
              : orderJson?.message || "Insufficient stock."
          );
          return;
        }
        throw new Error(orderJson?.message || "Failed to create order.");
      }

      localStorage.removeItem("shipmentId");

      // Create Stripe session and redirect
      const stripeRes = await fetch(
        `${API_BASE}/api/v1/orders/create-checkout-session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.data?.accessToken}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            formData,
            orderId: orderJson.order.orderId,
            items: [
              {
                name: checkoutData.name,
                totalPrice:
                  (Number(checkoutData.totalAmount) +
                    Number(selectedRate?.rate ?? 0)) *
                  100,
              },
            ],
          }),
        }
      );
      const stripeJson = await stripeRes.json();
      if (!stripeJson.url) throw new Error("Stripe session URL not returned.");
      // window.location.href = stripeJson.url;
      window.open(stripeJson.url, "_parent");
    } catch (err: any) {
      console.error(err);
      setOrderError(err.message || "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ─── Derived ───────────────────────────────────────────────────────────────

  const subtotal = Number(checkoutData?.totalAmount ?? 0);
  const discount = Number(checkoutData?.discountPrice ?? 0);
  const shipping = selectedRate?.rate ?? 0;
  const grandTotal = subtotal + shipping;

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Order error */}
      {orderError && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Unable to complete order</p>
            <p className="mt-0.5">{orderError}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left: form ────────────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">
          {/* Delivery details */}
          <Card className="border/60">
            <CardHeader className="pb-3 pt-5 px-5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-4 h-4 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground">
                  Delivery Details
                </h3>
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  label="First Name"
                  id="firstName"
                  placeholder="John"
                  value={formData.firstName}
                  onChange={onInputChange}
                  error={errors.firstName}
                  icon={User}
                />
                <FormField
                  label="Last Name"
                  id="lastName"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChange={onInputChange}
                  error={errors.lastName}
                  icon={User}
                />
                <FormField
                  label="Email Address"
                  id="guestEmail"
                  type="email"
                  placeholder="john@example.com"
                  value={formData.guestEmail}
                  onChange={onInputChange}
                  error={errors.guestEmail}
                  icon={Mail}
                />
                <FormField
                  label="Phone Number"
                  id="phone"
                  type="tel"
                  placeholder="+1 555-000-0000"
                  value={formData.phone}
                  onChange={onInputChange}
                  error={errors.phone}
                  icon={Phone}
                />
                <div className="sm:col-span-2">
                  <FormField
                    label="Street Address"
                    id="address"
                    placeholder="123 Main Street, Apt 4B"
                    value={formData.address}
                    onChange={onInputChange}
                    error={errors.address}
                    icon={MapPin}
                  />
                </div>

                {/* Country */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="country"
                    className="text-sm font-medium text-foreground"
                  >
                    Country
                  </label>
                  <select
                    id="country"
                    name="country"
                    value={formData.country}
                    onChange={onInputChange}
                    disabled
                    className="w-full rounded-lg border border bg-muted/50 px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {countries.map((c) => (
                      <option key={c.isoCode} value={c.isoCode}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {errors.country && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.country}
                    </p>
                  )}
                </div>

                {/* State */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="state"
                    className="text-sm font-medium text-foreground"
                  >
                    State
                  </label>
                  <select
                    id="state"
                    name="state"
                    value={formData.state}
                    onChange={onInputChange}
                    className={cn(
                      "w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary",
                      errors.state ? "border-red-400" : "border"
                    )}
                  >
                    <option value="" disabled>
                      Select State
                    </option>
                    {states.map((s) => (
                      <option key={s.isoCode} value={s.isoCode}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  {errors.state && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.state}
                    </p>
                  )}
                </div>

                {/* City */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="city"
                    className="text-sm font-medium text-foreground"
                  >
                    City
                  </label>
                  {hasCityOptions ? (
                    <select
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={onInputChange}
                      className={cn(
                        "w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary",
                        errors.city ? "border-red-400" : "border"
                      )}
                    >
                      <option value="" disabled>
                        Select City
                      </option>
                      {cities.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id="city"
                      name="city"
                      type="text"
                      placeholder="Enter your city"
                      value={formData.city}
                      onChange={onInputChange}
                      disabled={isCityDisable}
                      className={cn(
                        "w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:bg-muted/50 disabled:cursor-not-allowed",
                        errors.city ? "border-red-400" : "border"
                      )}
                    />
                  )}
                  {errors.city && (
                    <p className="text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.city}
                    </p>
                  )}
                </div>

                <FormField
                  label="ZIP / Postal Code"
                  id="zipCode"
                  placeholder="90210"
                  value={formData.zipCode}
                  onChange={onInputChange}
                  error={errors.zipCode}
                  icon={Hash}
                />
              </div>
            </CardContent>
          </Card>

          {/* Shipping rates */}
          <Card className="border-primary/30 border-2">
            <CardHeader className="pb-3 pt-5 px-5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Truck className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">
                    Shipping Method
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Rates calculated from your delivery address
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-5">
              {ratesLoading ? (
                <RateSkeleton />
              ) : shipmentRates.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center">
                    <Truck className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    No shipping rates yet
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Fill in your complete delivery address above to see
                    available rates.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {shipmentRates.map((rate, idx) => {
                    const isSelected = selectedRateIndex === idx;
                    const Icon = getDeliveryIcon(rate.delivery_days);
                    return (
                      <label
                        key={idx}
                        className={cn(
                          "group relative flex cursor-pointer items-center justify-between rounded-xl border-2 p-4 transition-all duration-200",
                          isSelected
                            ? "border-primary bg-primary/5 shadow-sm"
                            : "border/60 bg-card hover:border-primary/40 hover:bg-accent/20"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "flex h-5 w-5 items-center justify-center rounded-full border-2 flex-shrink-0 transition-all",
                              isSelected
                                ? "border-primary bg-primary"
                                : "border group-hover:border-primary/50"
                            )}
                          >
                            {isSelected && (
                              <Check className="h-3 w-3 text-primary-foreground" />
                            )}
                          </div>
                          <div
                            className={cn(
                              "flex h-10 w-10 items-center justify-center rounded-lg flex-shrink-0 transition-colors",
                              isSelected
                                ? "bg-primary/10 text-primary"
                                : "bg-muted text-muted-foreground"
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-sm text-foreground">
                                {rate.carrier ?? "Standard"}
                              </span>
                              <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                                {rate.service ?? "Shipping"}
                              </span>
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {getDeliveryLabel(rate.delivery_days)}
                            </span>
                          </div>
                        </div>
                        <div className="text-right ml-3">
                          <div className="text-base font-bold text-foreground">
                            ${Number(rate.rate).toFixed(2)}
                          </div>
                          <div className="text-xs text-muted-foreground uppercase tracking-wide">
                            {rate.currency ?? "USD"}
                          </div>
                        </div>
                        <input
                          type="radio"
                          name="shipping-rate"
                          checked={isSelected}
                          onChange={() => {
                            setSelectedRateIndex(idx);
                            setSelectedRate(rate);
                          }}
                          className="sr-only"
                        />
                        {isSelected && (
                          <div className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Right: order summary ────────────────────────────────────────── */}
        <div className="lg:col-span-1">
          <Card className="border/60 sticky top-4">
            <CardHeader className="pb-3 pt-5 px-5">
              <h3 className="font-semibold text-foreground text-base">
                Order Summary
              </h3>
            </CardHeader>
            <CardContent className="px-5 pb-0 space-y-4">
              {/* Product preview */}
              {imageSrc && (
                <div className="flex items-center gap-3 rounded-lg bg-muted/30 p-3">
                  <div
                    className={cn(
                      "w-14 h-14 overflow-hidden border-2 border/70 bg-white shadow-inner flex items-center justify-center",
                      buttonAppearance === "circle"
                        ? "rounded-full"
                        : buttonAppearance === "square"
                          ? "rounded-xl"
                          : "rounded-xl"
                    )}
                  >
                    <img
                      src={imageSrc}
                      alt="Design"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {checkoutData?.name ?? "Button"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      ×{checkoutData?.orderQuantity}
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Size</span>
                  <span className="font-medium">
                    {checkoutData?.size ?? "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Back Type</span>
                  <span className="font-medium">
                    {checkoutData?.backType ?? "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">${subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span className="font-medium">
                      −${Number(discount).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  {ratesLoading ? (
                    <div className="h-4 w-12 bg-muted animate-pulse rounded" />
                  ) : (
                    <span className="font-medium">
                      {shipping > 0 ? `$${shipping.toFixed(2)}` : "—"}
                    </span>
                  )}
                </div>
              </div>

              <Separator />

              <div className="flex justify-between items-center pb-1">
                <span className="font-bold text-foreground">Total</span>
                <span className="text-xl font-bold text-foreground">
                  ${grandTotal.toFixed(2)}
                </span>
              </div>
            </CardContent>

            <div className="px-5 pb-5 space-y-3 mt-4">
              <Button
                type="submit"
                disabled={isSubmitting || ratesLoading || !selectedRate}
                className="w-full h-12 font-semibold rounded-xl text-base shadow-md hover:shadow-lg transition-all"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v8H4z"
                      />
                    </svg>
                    Processing…
                  </span>
                ) : (
                  "Proceed to Payment →"
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={onBack}
                className="w-full h-9 text-sm text-muted-foreground"
              >
                <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back to Design
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
};

export default ShippingStep;
