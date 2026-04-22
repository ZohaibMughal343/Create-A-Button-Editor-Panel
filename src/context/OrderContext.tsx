"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * Mirrors the shape saved to localStorage as "checkoutData" (base64 encoded).
 * ProductStep writes this; ShippingStep reads it.
 */
export interface CheckoutData {
  // Product identity
  productId: string;
  name: string;             // product title e.g. "Circle Button"
  templateId: string | null;

  // Size selection (full object so ShippingStep has width/height for parcels)
  selectedSizeId: string | null;
  size: number;             // numeric e.g. 1.25  — used by PACKAGE_RULES
  sizeName: string;         // display name e.g. "1.25 inch"

  // Back type selection
  selectedBackTypeId: string | null;
  backType: string | null;  // display name e.g. "Magnetic"
  typePrice: string;        // add-on price as fixed string e.g. "0.00"

  // Pricing (all resolved by calculate-pricing API)
  unitPrice: string;        // finalUnitPrice as fixed string
  totalAmount: string;      // grand total as fixed string
  discountPrice: string;    // discount amount as fixed string

  // Order
  orderQuantity: number;

  // Dimensions (needed for shipping parcel calculation)
  productWidth: number;
  productHeight: number;
  productWeight: number;    // always 0.25
}

// ─── Order state ──────────────────────────────────────────────────────────────

export interface OrderData {
  // ── Step 1: Product ────────────────────────────────────────────────────────

  /** MongoDB _id of the product */
  productId: string;
  /** Product title from API e.g. "Circle Button" */
  productName: string;

  /** How many buttons to order */
  quantity: number;

  /** Selected size — display label written by ProductStep for DesignStep sidebar */
  sizeName: string;
  /** Selected size — numeric value used by ShippingStep PACKAGE_RULES */
  sizeValue: number;
  /** MongoDB _id of the selected size */
  selectedSizeId: string | null;
  /** Additional price for this size */
  sizeAddonPrice: number;
  /** Product print width in inches */
  productWidth: number;
  /** Product print height in inches */
  productHeight: number;

  /** Selected back type — display label e.g. "Magnetic" */
  backTypeName: string;
  /** MongoDB _id of the selected back type */
  selectedBackTypeId: string | null;
  /** Additional price for this back type */
  backTypeAddonPrice: number;

  /**
   * Pricing resolved by /api/v1/products/calculate-pricing.
   * These are NOT set client-side — they come from the API response.
   */
  baseUnitPrice: number;    // original unit price before discount
  finalUnitPrice: number;   // unit price after discount applied
  totalAmount: number;      // finalUnitPrice * quantity (+ any add-ons)
  discountPercent: number;  // e.g. 10 means 10%
  discountAmount: number;   // absolute discount value e.g. 5.00

  // ── Step 2: Design ─────────────────────────────────────────────────────────

  /** Always "upload" for now (describe tab is commented out upstream) */
  designMethod: "upload" | null;
  /**
   * Base64 data URL of the uploaded image.
   * Also mirrored to localStorage "designImage" so it survives
   * hard refreshes and step navigation.
   */
  designImage: string | null;
  /** Original filename e.g. "my-badge.png" */
  designImageName: string | null;

  // ── Step 3: Shipping ───────────────────────────────────────────────────────

  /** Guest / account email — maps to formData.guestEmail in ShippingStep */
  email: string;
  firstName: string;
  lastName: string;
  /** Street address — maps to formData.address */
  address: string;
  city: string;
  /** State ISO code e.g. "CA" — used by country-state-city and shipping API */
  state: string;
  /** Country ISO code e.g. "US" — currently locked to US */
  country: string;
  phone: string;
  zipCode: string;
}

// ─── Defaults ─────────────────────────────────────────────────────────────────

const defaultOrder: OrderData = {
  // Step 1
  productId: "",
  productName: "",
  quantity: 1,
  sizeName: "",
  sizeValue: 0,
  selectedSizeId: null,
  sizeAddonPrice: 0,
  productWidth: 0,
  productHeight: 0,
  backTypeName: "",
  selectedBackTypeId: null,
  backTypeAddonPrice: 0,
  baseUnitPrice: 0,
  finalUnitPrice: 0,
  totalAmount: 0,
  discountPercent: 0,
  discountAmount: 0,

  // Step 2
  designMethod: null,
  designImage: null,
  designImageName: null,

  // Step 3
  email: "",
  firstName: "",
  lastName: "",
  address: "",
  city: "",
  state: "",
  country: "US",
  phone: "",
  zipCode: "",
};

// ─── Context ──────────────────────────────────────────────────────────────────

interface OrderContextType {
  order: OrderData;
  updateOrder: (data: Partial<OrderData>) => void;

  /**
   * Serialises the current order into the CheckoutData shape and writes it
   * to localStorage as a base64 string, exactly as ProductStep does today.
   * Call this at the end of Step 1 before navigating to Step 2.
   */
  persistCheckoutData: (extra: Pick<CheckoutData, "productId" | "name" | "templateId">) => void;

  /** Reads and parses the localStorage "checkoutData" entry. Returns null if missing/corrupt. */
  readCheckoutData: () => CheckoutData | null;
}

const OrderContext = createContext<OrderContextType | null>(null);

export const useOrder = () => {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error("useOrder must be used within <OrderProvider>");
  return ctx;
};

// ─── Provider ─────────────────────────────────────────────────────────────────

export const OrderProvider = ({ children }: { children: ReactNode }) => {
  const [order, setOrder] = useState<OrderData>(defaultOrder);

  const updateOrder = (data: Partial<OrderData>) =>
    setOrder((prev) => ({ ...prev, ...data }));

  const persistCheckoutData = (
    extra: Pick<CheckoutData, "productId" | "name" | "templateId">,
  ) => {
    const payload: CheckoutData = {
      productId: extra.productId,
      name: extra.name,
      templateId: extra.templateId,

      selectedSizeId: order.selectedSizeId,
      size: order.sizeValue,
      sizeName: order.sizeName,

      selectedBackTypeId: order.selectedBackTypeId,
      backType: order.backTypeName || null,
      typePrice: order.backTypeAddonPrice.toFixed(2),

      unitPrice: order.finalUnitPrice.toFixed(2),
      totalAmount: order.totalAmount.toFixed(2),
      discountPrice: order.discountAmount.toFixed(2),

      orderQuantity: order.quantity,

      productWidth: order.productWidth,
      productHeight: order.productHeight,
      productWeight: 0.25,
    };
    localStorage.setItem("checkoutData", btoa(JSON.stringify(payload)));
  };

  const readCheckoutData = (): CheckoutData | null => {
    try {
      const raw = localStorage.getItem("checkoutData");
      if (!raw) return null;
      return JSON.parse(atob(raw)) as CheckoutData;
    } catch {
      return null;
    }
  };

  return (
    <OrderContext.Provider value={{ order, updateOrder, persistCheckoutData, readCheckoutData }}>
      {children}
    </OrderContext.Provider>
  );
};