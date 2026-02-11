"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function CancelPage() {
    const searchParams = useSearchParams();

    useEffect(() => {
        // const handleCancel = async () => {
        //   const sessionId = searchParams.get("session_id");
        //   const orderId = searchParams.get("orderId");
        //   const totalAmount = parseInt(searchParams.get("totalAmount") || "0");
        //   const statusFormData = new FormData();
        //   statusFormData.append("orderId", orderId || "");
        //   statusFormData.append("paymentStatus", "success");
        //   if (!sessionId) {
        //     console.error("Missing session ID or form data");
        //     return;
        //   }
        //   const image = localStorage.getItem("previewImage");
        //   try {
        //     // Send data to your backend API
        //     const response = await fetch(
        //       `${process.env.NEXT_PUBLIC_API_URL}api/v1/order/addOrder`,
        //       {
        //         method: "POST",
        //         body: statusFormData,
        //       }
        //     );
        //     if (!response.ok) {
        //       throw new Error("Failed to save order data");
        //     }
        //     console.log(response);
        //     // Handle successful save
        //     console.log("Order data saved successfully");
        //   } catch (error) {
        //     console.error("Error processing success:", error);
        //   }
        // };
        // handleCancel();
    }, [searchParams]);

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-100">
            <div className="rounded-lg bg-white p-8 text-center shadow-lg">
                <div className="mb-4 text-green-500">
                    <svg
                        className="mx-auto h-16 w-16 text-red-600"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <circle
                            cx="12"
                            cy="12"
                            r="9"
                            className="fill-red-50"
                            stroke="currentColor"
                        />

                        <path d="M9 9l6 6" />
                        <path d="M15 9l-6 6" />
                    </svg>
                </div>
                <h1 className="mb-3 text-2xl font-semibold text-gray-900">
                    Payment Cancelled!
                </h1>
                <p className="text-gray-600 mb-10">
                    Your payment process was cancelled. No charges were made.
                    <br />
                    You can safely try again whenever you&apos;re ready.
                </p>
                <Link
                    href="/"
                    className={buttonVariants({
                        size: "lg",
                        className: "flex items-center gap-2 text-xl",
                    })}
                >
                    <ArrowLeft className="h-5 w-5 ml-1.5 inline" /> Back to Home
                </Link>
            </div>
        </div>
    );
}
