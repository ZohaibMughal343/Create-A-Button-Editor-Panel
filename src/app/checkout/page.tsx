"use client";

import { Button } from "@/components/ui/button";
import { useCallback, useEffect, useRef, useState } from "react";
import { SmallNavbar } from "@/features/editor/components/smallNavbar";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  LockKeyhole,
  Truck,
  Zap,
  Clock,
} from "lucide-react";
import { useSession } from "next-auth/react";
import "react-loading-skeleton/dist/skeleton.css";

import TemplateButton from "@/app/(dashboard)/templateButton";
import { cn } from "@/lib/utils";
import { TemplateButtonSq } from "../(dashboard)/(panel)/templateButtoncSq";
import Skeleton, { SkeletonTheme } from "react-loading-skeleton";
import { useCanvasShape } from "@/context/CanvasShapeContext";

// Latest version - v3.0.0 with Tree Shaking to reduce bundle size
import { Country, State, City } from "country-state-city";
import type { ICountry, IState, ICity } from "country-state-city";
import { parse } from "path";
import { CheckoutStepper } from "@/components/ui/Stepper";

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

// Package rules that determine max quantity per package based on button size
const PACKAGE_RULES = [
  {
    name: 'Padded 9x6 (1.00")',
    sizeSet: [1.0],
    minQty: 1,
    maxQty: 100,
    dimensions: {
      length: 9,
      width: 6,
      height: 1,
      weight: null,
    },
  },
  {
    name: 'Padded 9x6 (1.25")',
    sizeSet: [1.25],
    minQty: 1,
    maxQty: 100,
    dimensions: {
      length: 9,
      width: 6,
      height: 1,
      weight: null,
    },
  },
  {
    name: 'Padded 9x6 (2.25")',
    sizeSet: [2.25],
    minQty: 1,
    maxQty: 50,
    dimensions: {
      length: 9,
      width: 6,
      height: 1,
      weight: null,
    },
  },
  {
    name: 'Padded 9x6 (2.50")',
    sizeSet: [2.5],
    minQty: 1,
    maxQty: 40,
    dimensions: {
      length: 9,
      width: 6,
      height: 1,
      weight: null,
    },
  },
  {
    name: 'Padded 9x6 (3.00")',
    sizeSet: [3.0],
    minQty: 1,
    maxQty: 40,
    dimensions: {
      length: 9,
      width: 6,
      height: 1,
      weight: null,
    },
  },
  // {
  //     name: 'Padded 9x6 (2.25"–2.5")',
  //     sizeSet: [2.25, 2.5],
  //     minQty: 1,
  //     maxQty: 50,
  //     dimensions: {
  //         length: 9,
  //         width: 6,
  //         height: 1,
  //         weight: null
  //     },
  // },
  {
    name: 'Padded 12x8 (1.00")',
    sizeSet: [1.0],
    minQty: 1,
    maxQty: 400,
    dimensions: {
      length: 12,
      width: 8,
      height: 2,
      weight: null,
    },
  },
  {
    name: 'Padded 12x8 (1.25")',
    sizeSet: [1.25],
    minQty: 1,
    maxQty: 400,
    dimensions: {
      length: 12,
      width: 8,
      height: 2,
      weight: null,
    },
  },
  {
    name: 'Padded 12x8 (2.25")',
    sizeSet: [2.25],
    minQty: 1,
    maxQty: 100,
    dimensions: {
      length: 12,
      width: 8,
      height: 2,
      weight: null,
    },
  },
  {
    name: 'Padded 12x8 (2.50")',
    sizeSet: [2.5],
    minQty: 1,
    maxQty: 100,
    dimensions: {
      length: 12,
      width: 8,
      height: 2,
      weight: null,
    },
  },
  {
    name: 'Padded 12x8 (3.00")',
    sizeSet: [3.0],
    minQty: 1,
    maxQty: 100,
    dimensions: {
      length: 12,
      width: 8,
      height: 2,
      weight: null,
    },
  },
  {
    name: 'Box 6x6x6 (1.00")',
    sizeSet: [1.0],
    minQty: 1,
    maxQty: 1000,
    dimensions: {
      length: 6,
      width: 6,
      height: 6,
      weight: null,
    },
  },
  {
    name: 'Box 6x6x6 (1.25")',
    sizeSet: [1.25],
    minQty: 1,
    maxQty: 1000,
    dimensions: {
      length: 6,
      width: 6,
      height: 6,
      weight: null,
    },
  },
  {
    name: 'Box 6x6x6 (2.25")',
    sizeSet: [2.25],
    minQty: 1,
    maxQty: 150,
    dimensions: {
      length: 6,
      width: 6,
      height: 6,
      weight: null,
    },
  },
  {
    name: 'Box 6x6x6 (2.50")',
    sizeSet: [2.5],
    minQty: 1,
    maxQty: 150,
    dimensions: {
      length: 6,
      width: 6,
      height: 6,
      weight: null,
    },
  },
  {
    name: 'Box 6x6x6 (3.00")',
    sizeSet: [3.0],
    minQty: 1,
    maxQty: 150,
    dimensions: {
      length: 6,
      width: 6,
      height: 6,
      weight: null,
    },
  },
  {
    name: 'Box 12x6x8 (1.00")',
    sizeSet: [1.0],
    minQty: 1,
    maxQty: 5000,
    dimensions: {
      length: 12,
      width: 6,
      height: 8,
      weight: null,
    },
  },
  {
    name: 'Box 12x6x8 (1.25")',
    sizeSet: [1.25],
    minQty: 1,
    maxQty: 5000,
    dimensions: {
      length: 12,
      width: 6,
      height: 8,
      weight: null,
    },
  },
  {
    name: 'Box 12x6x8 (2.25")',
    sizeSet: [2.25],
    minQty: 1,
    maxQty: 1500,
    dimensions: {
      length: 12,
      width: 6,
      height: 8,
      weight: null,
    },
  },
  {
    name: 'Box 12x6x8 (2.50")',
    sizeSet: [2.5],
    minQty: 1,
    maxQty: 1000,
    dimensions: {
      length: 12,
      width: 6,
      height: 8,
      weight: null,
    },
  },
  {
    name: 'Box 12x6x8 (3.00")',
    sizeSet: [3.0],
    minQty: 1,
    maxQty: 400,
    dimensions: {
      length: 12,
      width: 6,
      height: 8,
      weight: null,
    },
  },
  {
    name: 'Box 12x12x7 (1.00")',
    sizeSet: [1.0],
    minQty: 1,
    maxQty: 10000,
    dimensions: {
      length: 12,
      width: 12,
      height: 7,
      weight: null,
    },
  },
  {
    name: 'Box 12x12x7 (1.25")',
    sizeSet: [1.25],
    minQty: 1,
    maxQty: 10000,
    dimensions: {
      length: 12,
      width: 12,
      height: 7,
      weight: null,
    },
  },
  {
    name: 'Box 12x12x7 (2.25")',
    sizeSet: [2.25],
    minQty: 1,
    maxQty: 2500,
    dimensions: {
      length: 12,
      width: 12,
      height: 7,
      weight: null,
    },
  },
  {
    name: 'Box 12x12x7 (2.50")',
    sizeSet: [2.5],
    minQty: 1,
    maxQty: 2500,
    dimensions: {
      length: 12,
      width: 12,
      height: 7,
      weight: null,
    },
  },
  {
    name: 'Box 12x12x7 (3.00")',
    sizeSet: [3.0],
    minQty: 1,
    maxQty: 1500,
    dimensions: {
      length: 12,
      width: 12,
      height: 7,
      weight: null,
    },
  },
];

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

const findPackageRule = (
  size: string | undefined
): (typeof PACKAGE_RULES)[0] | null => {
  if (!size) return null;

  // Extract numeric value from size string (handles formats like "1.25", "1.25 inch", "1.25\"", etc.)
  const numericSize = parseFloat(size);
  if (isNaN(numericSize)) return null;

  // First, try to find exact matches in sizeSet
  const exactMatches = PACKAGE_RULES.filter((rule) =>
    rule.sizeSet.includes(numericSize)
  );

  // If exact matches found, prioritize the one with smaller sizeSet (more specific)
  if (exactMatches.length > 0) {
    return exactMatches.sort((a, b) => a.sizeSet.length - b.sizeSet.length)[0];
  }

  // If no exact match, find rules where size falls within a range
  const rangeMatches = PACKAGE_RULES.filter((rule) => {
    if (rule.sizeSet.length < 2) return false;
    const minSize = Math.min(...rule.sizeSet);
    const maxSize = Math.max(...rule.sizeSet);
    return numericSize >= minSize && numericSize <= maxSize;
  });

  // Prioritize range matches with smaller ranges (more specific)
  if (rangeMatches.length > 0) {
    return rangeMatches.sort((a, b) => {
      const aRange = Math.max(...a.sizeSet) - Math.min(...a.sizeSet);
      const bRange = Math.max(...b.sizeSet) - Math.min(...b.sizeSet);
      return aRange - bRange;
    })[0];
  }

  // Default fallback to Box 12x6x8 (widest range, highest maxQty)
  return PACKAGE_RULES[PACKAGE_RULES.length - 1];
};

const ShippingRateSkeletonCard = () => (
  <div className="group relative flex items-center justify-between rounded-xl border-2 border-xs bg-card p-4 my-2">
    <div className="flex items-center gap-4">
      {/* Radio button skeleton */}
      <div className="h-5 w-5 shrink-0 rounded-full bg-muted animate-shimmer" />

      {/* Icon skeleton */}
      <div className="h-10 w-10 rounded-lg bg-muted animate-shimmer animation-delay-100" />

      {/* Text content skeleton */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="h-4 w-24 rounded-md bg-muted animate-shimmer animation-delay-200" />
          <div className="h-5 w-16 rounded-full bg-muted animate-shimmer animation-delay-300" />
        </div>
        <div className="h-3 w-32 rounded-md bg-muted animate-shimmer animation-delay-400" />
      </div>
    </div>

    {/* Price skeleton */}
    <div className="text-right flex flex-col items-end gap-1">
      <div className="h-6 w-16 rounded-md bg-muted animate-shimmer animation-delay-500" />
      <div className="h-3 w-8 rounded-md bg-muted animate-shimmer animation-delay-600" />
    </div>
  </div>
);

export default function CheckoutPage() {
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
  const router = useRouter();
  const [errors, setErrors] = useState<FormErrors>({});
  const [paymentMethod, setPaymentMethod] = useState("credit-card");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoading2, setIsLoading2] = useState(true);
  const [checkoutData, setCheckoutData] = useState<ICheckoutData | null>(null);
  const session = useSession();
  const [imageSrc, setImageSrc] = useState<string | null>(null);

  const [shipmentId, setShipmentId] = useState<string | null>(
    () => localStorage.getItem("shipmentId") || null
  );
  const [shipmentRates, setShipmentRates] = useState<ShippingRate[] | null>([]);
  const [selectedRate, setSelectedRate] = useState<ShippingRate | null>(null);
  const [isloading3, setIsLoading3] = useState<boolean>(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(0);
  const [orderError, setOrderError] = useState<string | null>(null);

  const controllerRef = useRef<AbortController | null>(null);

  const [countries, setCountries] = useState<ICountry[]>([]);
  const [states, setStates] = useState<IState[]>([]);
  const [cities, setCities] = useState<ICity[]>([]);

  const isCityDisable = formData.state === "";
  const hasCityOption = cities.length > 0;

  // Repopulate form fields from localStorage on initial render
  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      const saved = localStorage.getItem("checkoutForm");
      if (saved) {
        const parsed = JSON.parse(saved);
        setFormData((prev) => ({ ...prev, ...parsed }));
      }
    } catch (err) {
      console.error("Failed to parse saved checkout form:", err);
    }
  }, []);

  // Load countries once
  useEffect(() => {
    const allCountries = Country.getAllCountries();
    setCountries(allCountries);
  }, []);

  // Load states whenever country changes
  useEffect(() => {
    if (formData.country) {
      const allStates = State.getStatesOfCountry(formData.country);
      setStates(allStates);
      // setFormData(prev => ({ ...prev, state: "", city: "" })); // reset state & city
      setCities([]);
    }
  }, [formData.country]);

  // Load cities whenever state changes
  useEffect(() => {
    if (formData.state) {
      const allCities = City.getCitiesOfState(formData.country, formData.state);
      setCities(allCities);
      setFormData((prev) => ({ ...prev, city: "" })); // reset city
    }
  }, [formData.state, formData.country]);

  const { selectedShape } = useCanvasShape();
  const handleSelect = (rate: ShippingRate, index: number) => {
    setSelectedIndex(index);
    setSelectedRate(rate);
  };

  const fetchShipmentRate = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading3(true);
      setSelectedIndex(0);
      try {
        // Find the appropriate package rule based on button size
        const packageRule = findPackageRule(checkoutData?.size);
        const maxQtyPerItem = packageRule?.maxQty ?? 400; // Default to 400 if no rule found

        // Split the order quantity into chunks based on the package rule's maxQty
        // Each object in orderedItems can contain at most maxQty items
        const parcels = [];
        let remainingQuantity = checkoutData?.orderQuantity ?? 1;

        while (remainingQuantity > 0) {
          const quantityForThisItem = Math.min(
            remainingQuantity,
            maxQtyPerItem
          );
          parcels.push({
            name: checkoutData?.name || "Button",
            size: checkoutData?.size || "",
            quantity: quantityForThisItem,
          });
          remainingQuantity -= quantityForThisItem;
        }

        const orderedItems = [
          {
            name: checkoutData?.name || "Button",
            size: checkoutData?.size || "",
            quantity: parcels.reduce((sum, p) => sum + p.quantity, 0),
          },
        ];

        let apiResponse: any = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}api/v1/shipments/rate`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            signal: signal,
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
          }
        );
        apiResponse = await apiResponse.json();

        if (!apiResponse.success) {
          throw new Error(
            apiResponse.message ||
              "An unexpected error occurred. Please try again."
          );
        }

        // Save shipmentId so checkout refresh doesn't recreate shipment
        setShipmentId(apiResponse.data.shipment_id);
        localStorage.setItem("shipmentId", apiResponse.data.shipment_id);
        setShipmentRates(() =>
          apiResponse.data.rates.filter(
            (rate: any) =>
              rate.carrier === "FedExDefault" ||
              rate.carrier === "UPSDAP" ||
              rate.carrier === "USPS"
          )
        );
        setSelectedRate(
          () =>
            apiResponse.data.rates.filter(
              (rate: any) =>
                rate.carrier === "FedExDefault" ||
                rate.carrier === "UPSDAP" ||
                rate.carrier === "USPS"
            )[0]
        );
      } catch (err) {
        console.error("Error fetching shipment rate:", err);
        setShipmentRates([]);
        setSelectedRate(null);
      } finally {
        setIsLoading3(false);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [
      formData.address,
      formData.city,
      formData.zipCode,
      checkoutData?.orderQuantity,
      checkoutData?.productHeight,
      checkoutData?.productWidth,
      checkoutData?.productWeight,
    ]
  );

  useEffect(() => {
    if (controllerRef.current) controllerRef.current.abort();

    // Create a new controller for the current request
    const controller = new AbortController();
    controllerRef.current = controller;

    const timeout = setTimeout(() => {
      if (Object.values(formData).every((value) => value !== "")) {
        fetchShipmentRate(controller.signal);
      } else {
        setShipmentRates([]);
        setSelectedRate(null);
        setIsLoading3(false);
      }
    }, 1000);

    return () => clearTimeout(timeout);
  }, [fetchShipmentRate, formData]);

  useEffect(() => {
    const imgData = localStorage.getItem("previewImage");
    if (imgData) {
      setImageSrc(imgData);
    }
    setIsLoading(false);
  }, []);

  const onInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { id, value } = e.target;
    setFormData({ ...formData, [id]: value });
  };
  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};
    Object.keys(formData).forEach((key) => {
      if (!formData[key as keyof typeof formData]) {
        newErrors[key] = "This field is required";
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getLocalStorageData = async () => {
    const encryptedData = await localStorage.getItem("checkoutData");
    if (encryptedData) {
      const decryptedData = JSON.parse(atob(encryptedData));
      setCheckoutData(decryptedData);
      setIsLoading2(false);
    } else {
      setIsLoading2(false);
    }
  };

  useEffect(() => {
    getLocalStorageData();
  }, []);

  // const createStripeCheckoutSession = async (orderId: string) => {
  // 	try {
  // 		const response = await fetch('api/create-stripe-session', {
  // 			method: 'POST',
  // 			headers: {
  // 				'Content-Type': 'application/json',
  // 			},
  // 			body: JSON.stringify({
  // 				formData,
  // 				orderId,
  // 				items: [
  // 					{
  // 						price: 'price_1QUNX8BqUGk2zLFg5VoOocJ4', // Your Stripe price ID
  // 						quantity: 1,
  // 					}
  // 				],
  // 			}),
  // 		});

  // 		const { url } = await response.json();
  // 		console.log(url);
  // 		window.location.href = url;
  // 	} catch (error) {
  // 		console.error('Error creating Stripe session:', error);
  // 	}
  // };

  // const createPayPalOrder = async () => {
  // 	try {
  // 		const response = await fetch('/api/create-paypal-order', {
  // 			method: 'POST',
  // 			headers: {
  // 				'Content-Type': 'application/json',
  // 			},
  // 			body: JSON.stringify({
  // 				formData,
  // 				items: [
  // 					{
  // 						price: 12.00, // Your product price
  // 						quantity: 1,
  // 					}
  // 				],
  // 			}),
  // 		});

  // 		const { approvalUrl } = await response.json();
  // 		window.location.href = approvalUrl; // Redirect to PayPal
  // 	} catch (error) {
  // 		console.error('Error creating PayPal order:', error);
  // 	}
  // };

  const createStripeCheckoutSession = async (orderId: string) => {
    if (!checkoutData) return;

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}api/v1/orders/create-stripe-session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.data?.accessToken}`,
          },
          body: JSON.stringify({
            formData,
            orderId,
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

      const stripeJson = await response.json();
      if (!stripeJson.url) throw new Error("Stripe session URL not returned.");
      window.location.href = stripeJson.url;
    } catch (error) {
      console.error("Error creating Stripe session:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (validateForm()) {
      setIsLoading(true);
      try {
        const imageData = localStorage.getItem("previewImage");
        if (!imageData) {
          throw new Error("No image data found in local storage");
        }

        const byteString = atob(imageData.split(",")[1]);
        const mimeString = imageData.split(",")[0].split(":")[1].split(";")[0];
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) {
          ia[i] = byteString.charCodeAt(i);
        }
        const blob = new Blob([ab], { type: mimeString });
        const file = new File([blob], "image.png", { type: mimeString });

        // const resizeImage = (imageData: string, width: number, height: number): Promise<Blob> => {
        // 	return new Promise((resolve, reject) => {
        // 		const img = new Image();
        // 		img.onload = () => {
        // 		const canvas = document.createElement('canvas');
        // 		canvas.width = width;
        // 		canvas.height = height;
        // 		const ctx = canvas.getContext('2d');

        // 		if (!ctx) {
        // 			reject(new Error('Canvas context is not supported'));
        // 			return;
        // 		}

        // 		// Draw the image with new dimensions
        // 		ctx.drawImage(img, 0, 0, width, height);

        // 		// Convert canvas to Blob
        // 		canvas.toBlob(
        // 			(blob) => {
        // 			if (blob) {
        // 				resolve(blob);
        // 			} else {
        // 				reject(new Error('Image resizing failed'));
        // 			}
        // 			},
        // 			'image/png', // Change format if needed
        // 			1 // Quality (1 = best quality)
        // 		);
        // 		};

        // 		img.onerror = () => reject(new Error('Failed to load image'));
        // 		img.src = imageData; // Load the image
        // 	});
        // };

        const processOrder = async () => {
          try {
            // Ensure checkoutData and formData are defined
            if (!checkoutData || !formData) {
              throw new Error("Missing checkout or form data");
            }

            // Save current form state to localStorage (so it can be repopulated on reload)
            try {
              localStorage.setItem("checkoutForm", JSON.stringify(formData));
            } catch (err) {
              console.warn(
                "Failed to save checkout form to localStorage:",
                err
              );
            }

            const productWidth: number = checkoutData.productWidth;
            const productHeight: number = checkoutData.productHeight;
            // const resizedBlob = await resizeImage(imageData, productSize, productSize);
            // const resizedFile = new File([resizedBlob], 'image.png', { type: 'image/png' });
            const itemPrice: number = Number(checkoutData.unitPrice);
            const totalAmount: number = Number(checkoutData.totalAmount);
            const backType: string = checkoutData.backType!;
            const size: string = checkoutData.size;
            const cart = [
              {
                productId: checkoutData.productId,
                title: "Button",
                orderQuantity: checkoutData.orderQuantity,
                price: itemPrice,
                originalPrice: itemPrice,
                backType,
                size,
                status: "active",
                productWidth,
                productHeight,
              },
            ];

            // Find the appropriate package rule based on button size
            const packageRule = findPackageRule(checkoutData?.size);
            const maxQtyPerItem = packageRule?.maxQty ?? 400; // Default to 400 if no rule found

            // Split the order quantity into chunks based on the package rule's maxQty
            // Each object in orderedItems can contain at most maxQty items
            const parcels = [];
            let remainingQuantity = checkoutData?.orderQuantity ?? 1;

            while (remainingQuantity > 0) {
              const quantityForThisItem = Math.min(
                remainingQuantity,
                maxQtyPerItem
              );
              parcels.push({
                name: checkoutData?.name || "Button",
                size: checkoutData?.size || "",
                quantity: quantityForThisItem,
              });
              remainingQuantity -= quantityForThisItem;
            }

            const orderedItems = [
              {
                name: checkoutData?.name || "Button",
                size: checkoutData?.size || "",
                quantity: parcels.reduce((sum, p) => sum + p.quantity, 0),
              },
            ];

            const uniqueId: string = `${Date.now()}_${Math.random()
              .toString(36)
              .substr(2, 9)}`;
            const newFormData = new FormData();
            newFormData.append("orderId", uniqueId);
            if (session.data?.user.id)
              newFormData.append("user", session.data?.user.id);
            newFormData.append("email", formData.guestEmail);
            newFormData.append(
              "name",
              `${formData.firstName} ${formData.lastName}`
            );
            newFormData.append("address", formData.address);
            newFormData.append("city", formData.city);
            newFormData.append("country", formData.country);
            newFormData.append("contact", formData.phone);
            newFormData.append("zipCode", formData.zipCode);
            newFormData.append("totalAmount", totalAmount.toString());
            newFormData.append("shippingCost", "0");
            newFormData.append("subTotal", totalAmount.toString());
            newFormData.append("size", checkoutData.size);
            newFormData.append("cart", JSON.stringify(cart));
            newFormData.append("image", file);
            newFormData.append("paymentMethod", paymentMethod);
            newFormData.append("shipment_id", shipmentId!);
            newFormData.append("shipment_rate", JSON.stringify(selectedRate!));
            newFormData.append("orderedItems", JSON.stringify(orderedItems));

            setOrderError(null);
            const orderResponse = await fetch(
              `${process.env.NEXT_PUBLIC_API_URL}api/v1/orders/create`,
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${session.data?.accessToken}`,
                },
                body: newFormData,
              }
            );

            const orderData = await orderResponse.json();

            if (!orderResponse.ok) {
              const errCode = orderData?.error;
              const errMessage =
                orderData?.message ||
                orderData?.error ||
                "Failed to create order";
              if (errCode === "INSUFFICIENT_STOCK") {
                const available = orderData?.available;
                setOrderError(
                  available != null
                    ? `Not enough stock. Only ${available} available. Please reduce quantity and try again.`
                    : errMessage
                );
                setIsLoading(false);
                return;
              }
              throw new Error(errMessage);
            }
            localStorage.removeItem("shipmentId");

            if (paymentMethod === "credit-card") {
              await createStripeCheckoutSession(orderData.order.orderId);
              setIsLoading(false);
            } else if (paymentMethod === "paypal") {
              // Uncomment when ready to use PayPal
              // await createPayPalOrder();
            }
          } catch (error) {
            console.error(error);
          } finally {
            setIsLoading(false); // ✅ Always reset
          }
        };
        // Call function to process order
        processOrder(); // ✅ await so errors propagate properly
      } catch (error) {
        console.error("Payment error:", error);
        setIsLoading(false); // ✅ Also reset here
      }
    }
  };
  if (checkoutData && isLoading2 == false) {
    return (
      <>
        <SmallNavbar />
        <section className="bg-muted antialiased dark:bg-gray-900 min-h-screen">
          <form
            onSubmit={handleSubmit}
            className="mx-auto max-w-screen-xl px-4 2xl:px-0"
          >
            <CheckoutStepper
              currentStep={2}
              wrapperStyle={{ margin: "0 -6.5rem", maxWidth: "59rem" }}
            />
            {orderError && (
              <div
                className="mt-6 p-4 rounded-lg bg-red-50 border-xs border-red-200 text-red-800 dark:bg-red-950/30 dark:border-red-800 dark:text-red-200"
                role="alert"
              >
                <p className="font-medium">Unable to complete order</p>
                <p className="text-sm mt-1">{orderError}</p>
                <p className="text-sm mt-2">
                  Please go back and reduce the quantity, then try again.
                </p>
              </div>
            )}
            <div className="mt-6 sm:mt-8 lg:flex lg:items-start lg:gap-12 xl:gap-12">
              <div className="min-w-0 flex-1 space-y-8">
                <div className="space-y-4 bg-white rounded-md border-xs p-4">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    Delivery Details
                  </h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="firstName"
                        className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
                      >
                        First Name
                      </label>
                      <input
                        name="firstName"
                        type="text"
                        id="firstName"
                        className="block w-full rounded-lg border-xs border-gray-400 border bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400 dark:focus:border-primary-500 dark:focus:ring-primary-500"
                        placeholder="Bonnie Green"
                        value={formData?.firstName || ""}
                        onChange={onInputChange}
                      />
                      {errors?.firstName && (
                        <p className="text-red-500 text-sm">
                          {errors.firstName}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="lastName"
                        className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
                      >
                        {" "}
                        Last Name{" "}
                      </label>
                      <input
                        name="lastName"
                        type="text"
                        id="lastName"
                        className="block w-full rounded-lg border-xs border-gray-400 border bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400 dark:focus:border-primary-500 dark:focus:ring-primary-500"
                        placeholder="Bonnie Green"
                        value={formData.lastName}
                        onChange={onInputChange}
                      />
                      {errors.lastName && (
                        <p className="text-red-500 text-sm">
                          {errors.lastName}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="guestEmail"
                        className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
                      >
                        {" "}
                        Your Email*{" "}
                      </label>
                      <input
                        name="guestEmail"
                        type="email"
                        id="guestEmail"
                        className="block w-full rounded-lg border-xs border-gray-400 border bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400 dark:focus:border-primary-500 dark:focus:ring-primary-500"
                        placeholder="name@flowbite.com"
                        value={formData.guestEmail}
                        onChange={onInputChange}
                      />
                      {errors.guestEmail && (
                        <p className="text-red-500 text-sm">
                          {errors.guestEmail}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="address"
                        className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
                      >
                        {" "}
                        Address{" "}
                      </label>
                      <input
                        name="address"
                        type="text"
                        id="address"
                        className="block w-full rounded-lg border-xs border-gray-400 border bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400 dark:focus:border-primary-500 dark:focus:ring-primary-500"
                        placeholder="Bonnie Green"
                        value={formData.address}
                        onChange={onInputChange}
                      />
                      {errors.address && (
                        <p className="text-red-500 text-sm">{errors.address}</p>
                      )}
                    </div>
                    <div>
                      <div className="mb-2 flex items-center gap-2">
                        <label
                          htmlFor="country"
                          className="block text-sm font-medium text-gray-900 dark:text-white"
                        >
                          Country*
                        </label>
                      </div>
                      <select
                        name="country"
                        id="country"
                        className="block w-full rounded-lg border-xs border-gray-400 border bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400 dark:focus:border-primary-500 dark:focus:ring-primary-500 disabled:bg-gray-100 disabled:text-gray-500 disabled:border-gray-200disabled:cursor-not-alloweddisabled:opacity-100disabled:shadow-none"
                        value={formData.country}
                        onChange={onInputChange}
                        disabled
                      >
                        {countries.map((country) =>
                          country.isoCode === formData.country ? (
                            <option
                              key={country.isoCode}
                              selected
                              value={country.isoCode}
                            >
                              {country.name}
                            </option>
                          ) : (
                            <option
                              key={country.isoCode}
                              value={country.isoCode}
                            >
                              {country.name}
                            </option>
                          )
                        )}
                      </select>
                      {errors.country && (
                        <p className="text-red-500 text-sm">{errors.country}</p>
                      )}
                    </div>
                    <div>
                      <div className="mb-2 flex items-center gap-2">
                        <label
                          htmlFor="state"
                          className="block text-sm font-medium text-gray-900 dark:text-white"
                        >
                          {" "}
                          State*{" "}
                        </label>
                      </div>
                      <select
                        name="state"
                        id="state"
                        className="block w-full rounded-lg border-xs border-gray-400 border bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400 dark:focus:border-primary-500 dark:focus:ring-primary-500"
                        value={formData.state}
                        onChange={onInputChange}
                      >
                        <option value="" disabled selected>
                          Select State
                        </option>
                        {states.map((state) => (
                          <option key={state.isoCode} value={state.isoCode}>
                            {state.name}
                          </option>
                        ))}
                      </select>
                      {errors.state && (
                        <p className="text-red-500 text-sm">{errors.state}</p>
                      )}
                    </div>
                    <div>
                      <div className="mb-2 flex items-center gap-2">
                        <label
                          htmlFor="city"
                          className="block text-sm font-medium text-gray-900 dark:text-white"
                        >
                          {" "}
                          City*{" "}
                        </label>
                      </div>
                      {hasCityOption ? (
                        <select
                          name="city"
                          id="city"
                          className="block w-full rounded-lg border-xs border-gray-400 border bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400 dark:focus:border-primary-500 dark:focus:ring-primary-500"
                          value={formData.city}
                          onChange={onInputChange}
                        >
                          <option value="" disabled>
                            Select City
                          </option>
                          {cities.map((city) => (
                            <option key={city.name} value={city.name}>
                              {city.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          name="city"
                          type="text"
                          id="city"
                          className="block w-full rounded-lg border-xs border-gray-400 border bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400 dark:focus:border-primary-500 dark:focus:ring-primary-500 disabled:bg-gray-100 disabled:text-gray-500 disabled:border-gray-200 disabled:cursor-not-allowed disabled:opacity-100 disabled:shadow-none"
                          placeholder="Enter your city"
                          value={formData.city}
                          onChange={onInputChange}
                          disabled={isCityDisable}
                        />
                      )}
                      {errors.city && (
                        <p className="text-red-500 text-sm">{errors.city}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="phone"
                        className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
                      >
                        {" "}
                        Phone Number*{" "}
                      </label>
                      <div className="flex items-center">
                        <div className="relative w-full">
                          {/* pattern="[0-9]{3}-[0-9]{3}-[0-9]{4}" */}
                          <input
                            name="phone"
                            type="text"
                            id="phone"
                            className="z-20 block w-full rounded-lg border-xs  border-gray-400 border bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:border-s-gray-700  dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400 dark:focus:border-primary-500"
                            placeholder="123-456-7890"
                            value={formData.phone}
                            onChange={onInputChange}
                          />
                          {errors.phone && (
                            <p className="text-red-500 text-sm">
                              {errors.phone}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="zipCode"
                        className="mb-2 block text-sm font-medium text-gray-900 dark:text-white"
                      >
                        {" "}
                        Zip Code*{" "}
                      </label>
                      <input
                        name="zipCode"
                        type="text"
                        id="zipCode"
                        className="block w-full rounded-lg border-xs border-gray-400 border bg-gray-50 p-2.5 text-sm text-gray-900 focus:border-primary-500 focus:ring-primary-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400 dark:focus:border-primary-500 dark:focus:ring-primary-500"
                        placeholder="Flowbite LLC"
                        value={formData.zipCode}
                        onChange={onInputChange}
                      />
                      {errors.zipCode && (
                        <p className="text-red-500 text-sm">{errors.zipCode}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4 bg-white rounded-md border-xs border-primary/85 p-4">
                  {isloading3 ? (
                    <div className="space-y-2">
                      {/* Header skeleton */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className="h-5 w-5 rounded bg-muted animate-shimmer" />
                        <div className="h-5 w-40 rounded-md bg-muted animate-shimmer animation-delay-100" />
                      </div>

                      {/* Cards skeleton */}
                      {Array.from({ length: 2 }).map((_, idx) => (
                        <ShippingRateSkeletonCard key={idx} />
                      ))}

                      {/* Loading indicator */}
                      <div className="flex items-center justify-center gap-2 pt-4">
                        <div className="flex gap-1">
                          <div
                            className="h-2 w-2 rounded-full bg-primary animate-bounce"
                            style={{ animationDelay: "0ms" }}
                          />
                          <div
                            className="h-2 w-2 rounded-full bg-primary animate-bounce"
                            style={{ animationDelay: "150ms" }}
                          />
                          <div
                            className="h-2 w-2 rounded-full bg-primary animate-bounce"
                            style={{ animationDelay: "300ms" }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground">
                          Fetching shipping rates...
                        </span>
                      </div>
                    </div>
                  ) : !isloading3 &&
                    shipmentRates &&
                    shipmentRates.length === 0 ? (
                    <div className="text-center text-sm text-foreground/80 font-semibold">
                      Shipping rates are calculated after providing the shipping
                      address.
                    </div>
                  ) : (
                    !isloading3 &&
                    shipmentRates &&
                    shipmentRates.length > 0 &&
                    shipmentRates.map((shipmentRate, idx) => {
                      const isSelected = selectedIndex === idx;
                      const DeliveryIcon = getDeliveryIcon(
                        shipmentRate.delivery_days
                      );

                      return (
                        <label
                          key={idx}
                          className={cn(
                            "group relative flex cursor-pointer items-center justify-between rounded-xl border-2 p-4 transition-all duration-200 my-2",
                            isSelected
                              ? "border-primary bg-primary/5 shadow-sm"
                              : "border-xs bg-card hover:border-primary/50 hover:bg-accent/50"
                          )}
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={cn(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200",
                                isSelected
                                  ? "border-primary bg-primary"
                                  : "border-muted-foreground/30 group-hover:border-primary/50"
                              )}
                            >
                              {isSelected && (
                                <Check className="h-3 w-3 text-primary-foreground" />
                              )}
                            </div>

                            <div
                              className={cn(
                                "flex h-10 w-10 items-center justify-center rounded-lg transition-colors duration-200",
                                isSelected
                                  ? "bg-primary/10 text-primary"
                                  : "bg-muted text-muted-foreground"
                              )}
                            >
                              <DeliveryIcon className="h-5 w-5" />
                            </div>

                            <div className="flex flex-col">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-foreground">
                                  {shipmentRate.carrier ?? "Standard Carrier"}
                                </span>
                                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                                  {shipmentRate.service ?? "Shipping"}
                                </span>
                              </div>
                              <span className="text-sm text-muted-foreground">
                                {getDeliveryLabel(shipmentRate.delivery_days)}
                              </span>
                            </div>

                            <input
                              type="radio"
                              name="shipping-rate"
                              checked={isSelected}
                              onChange={() => handleSelect(shipmentRate, idx)}
                              className="sr-only"
                            />
                          </div>

                          <div className="text-right">
                            <div className="text-lg font-semibold text-foreground">
                              ${Number(shipmentRate.rate).toFixed(2)}
                            </div>
                            <div className="text-xs text-muted-foreground uppercase tracking-wide">
                              {shipmentRate.currency ?? "USD"}
                            </div>
                          </div>

                          {isSelected && (
                            <div className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
                          )}
                        </label>
                      );
                    })
                  )}
                </div>
                {/* <div className="space-y-4">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Payment
                </h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-lg border-xs border-gray-200 bg-gray-50 p-4 ps-4 dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex items-start">
                      <div className="flex h-5 items-center">
                        <input
                          id="credit-card"
                          aria-describedby="credit-card-text"
                          type="radio"
                          name="payment-method"
                          value="credit-card"
                          className="h-4 w-4 border-gray-300 bg-white text-primary-600 focus:ring-2 focus:ring-primary-600 dark:border-gray-600 dark:bg-gray-700 dark:ring-offset-gray-800 dark:focus:ring-primary-600"
                          checked={paymentMethod === "credit-card"}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                        />
                      </div>

                      <div className="ms-4 text-sm">
                        <label
                          htmlFor="credit-card"
                          className="font-medium leading-none text-gray-900 dark:text-white"
                        >
                          {" "}
                          Credit Card{" "}
                        </label>
                        <p
                          id="credit-card-text"
                          className="mt-1 text-xs font-normal text-gray-500 dark:text-gray-400"
                        >
                          Pay with your credit card
                        </p>
                      </div>
                    </div>
                  </div> */}

                {/* <div className="rounded-lg border-xs border-gray-200 bg-gray-50 p-4 ps-4 dark:border-gray-700 dark:bg-gray-800">
										<div className="flex items-start">
											<div className="flex h-5 items-center">
												<input id="paypal-2" aria-describedby="paypal-text" type="radio" name="payment-method" value="paypal" className="h-4 w-4 border-gray-300 bg-white text-primary-600 focus:ring-2 focus:ring-primary-600 dark:border-gray-600 dark:bg-gray-700 dark:ring-offset-gray-800 dark:focus:ring-primary-600"
													checked={paymentMethod === 'paypal'}
													onChange={(e) => setPaymentMethod(e.target.value)} />
											</div>
	
											<div className="ms-4 text-sm">
												<label htmlFor="paypal-2" className="font-medium leading-none text-gray-900 dark:text-white"> Paypal account </label>
												<p id="paypal-text" className="mt-1 text-xs font-normal text-gray-500 dark:text-gray-400">Connect to your account</p>
											</div>
										</div>
	
	
									</div> */}
                {/* </div>
              </div> */}
              </div>
              <div className="bg-white border-xs rounded-md p-4 mt-6 w-full space-y-6 sm:mt-8 lg:mt-0 lg:max-w-xs xl:max-w-md">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Order Summary
                </h2>
                <div className="flex pb-4 gap-4 flex-wrap  border-b-xs">
                  <div
                    className={cn(
                      "w-[25%] bg-[#DEDDD9] p-2",
                      selectedShape === "circle"
                        ? "rounded-full"
                        : "rounded-none"
                    )}
                  >
                    {(() => {
                      const name = checkoutData?.name?.toLowerCase();
                      if (name === "circle")
                        return (
                          <TemplateButton
                            className={cn("max-w-[600px]")}
                            imgSrc={imageSrc || ""}
                          />
                        );
                      if (name === "square")
                        return (
                          <TemplateButtonSq
                            className={cn("max-w-[600px]")}
                            imgSrc={imageSrc || ""}
                          />
                        );
                      return null;
                    })()}
                    {/* <TemplateButton
                      className={cn("max-w-[600px]")}
                      imgSrc={imageSrc}
                    /> */}
                  </div>
                  <div className="py-3">
                    <h5 className="text-xl font-bold text-gray-900 dark:text-white">
                      {checkoutData?.name}
                    </h5>
                    <p className="ps-1 text-lg font-semibold text-gray-500">
                      X{checkoutData?.orderQuantity}
                    </p>
                  </div>
                </div>
                <div className="flow-root">
                  <div className="-my-3 divide-y divide-gray-200 dark:divide-gray-800">
                    <dl className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-base font-normal text-gray-500 dark:text-gray-400">
                        Subtotal
                      </dt>
                      <dd className="text-base font-medium text-gray-900 dark:text-white">
                        ${checkoutData?.totalAmount}
                      </dd>
                    </dl>
                    <dl className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-base font-normal text-gray-500 dark:text-gray-400">
                        Discount
                      </dt>
                      <dd className="text-base font-medium text-gray-900">
                        ${parseFloat(checkoutData?.discountPrice)?.toFixed(2)}
                      </dd>
                    </dl>
                    <dl className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-base font-normal text-gray-500 dark:text-gray-400">
                        Shipment Fee
                      </dt>
                      <dd className="text-base font-medium">
                        {isloading3 ? (
                          <div className="h-5 w-8">
                            <SkeletonTheme
                              baseColor="#eef"
                              highlightColor="#C0C0C0"
                            >
                              <p>
                                <Skeleton className="h-5 w-8" count={1} />
                              </p>
                            </SkeletonTheme>
                          </div>
                        ) : (
                          <p className="text-base font-bold text-gray-900">
                            $
                            {!selectedRate?.rate
                              ? "0.00"
                              : parseFloat(String(selectedRate.rate)).toFixed(
                                  2
                                )}
                          </p>
                        )}
                      </dd>
                    </dl>
                    <dl className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-base font-bold text-gray-900 dark:text-white">
                        Total
                      </dt>
                      <dd className="text-base font-bold text-gray-900 dark:text-white">
                        $
                        {!selectedRate?.rate
                          ? parseFloat(checkoutData?.totalAmount).toFixed(2)
                          : (
                              parseFloat(checkoutData?.totalAmount) +
                              selectedRate.rate
                            ).toFixed(2)}
                      </dd>
                    </dl>
                  </div>
                </div>

                <div className="space-y-3">
                  <Button
                    disabled={
                      isLoading || isLoading2 || isloading3 || !selectedRate
                    }
                    type="submit"
                    variant={"default"}
                    className="w-full h-12 text-base font-semibold bg-primary hover:bg-primary/85 text-primary-foreground rounded-xl shadow-md hover:shadow-lg transition-all duration-200 group disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>
                      {isLoading ? (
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
                        <span>Proceed to Payment</span>
                      )}
                    </span>
                    {!isLoading ? (
                      <ArrowRight className="h-4 w-4 ml-1.5 inline" />
                    ) : null}
                  </Button>
                </div>
                <div className="bg-gray-50 p-3 rounded-md border-xs">
                  <h3 className="flex gap-2 font-bold text-gray-900">
                    <LockKeyhole className="w-6 text-primary/80 inline " />
                    Secure the Checkout - SSL Encrypted
                  </h3>
                  <p className="text-gray-500 ms-8  font-medium">
                    Ensure you feature and personal details are secure during
                    every transaction.
                  </p>
                </div>
              </div>
            </div>
          </form>
        </section>
      </>
    );
  } else if (checkoutData == null && isLoading2 == false) {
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
}
