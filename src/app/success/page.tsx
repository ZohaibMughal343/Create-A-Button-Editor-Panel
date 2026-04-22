import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { CheckoutStepper } from "@/components/ui/Stepper";

export default function SuccessPage() {

  return (
    <div className="flex flex-col min-h-screen items-center justify-center bg-gray-100">
      <CheckoutStepper currentStep={4} wrapperStyle={{ margin: "0 auto", maxWidth: "50rem" }} />
      <div className="rounded-lg bg-white p-8 text-center shadow-lg">
        <div className="mb-4 text-green-500">
          <svg
            className="mx-auto h-16 w-16"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <h1 className="mb-3 text-2xl font-semibold text-gray-900">
          Payment Successful!
        </h1>
        <p className="text-gray-600 mb-10">
          Thank you for your purchase. We&apos;ll send you a confirmation email
          shortly.
        </p>
        <Link
          href="/"
          className={buttonVariants({
            size: "lg",
            className: "flex items-center gap-1 text-xl",
          })}
        >
          Continue <ArrowRight className="h-5 w-5 ml-1.5 inline" />
        </Link>
      </div>
    </div>
  );
}
