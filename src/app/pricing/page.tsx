"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useCheckout } from "@/features/subscriptions/api/use-checkout";
import { useSubscriptionModal } from "@/features/subscriptions/store/use-subscription-modal";
import { useEffect } from "react";

const plans = [
  {
    title: "Monthly",
    price: "$9",
    frequency: "/month",
    features: ["Access to all features", "Email support", "Cancel anytime"],
    cta: "Get Started",
    mostPopular: false,
  },
  {
    title: "Yearly",
    price: "$90",
    frequency: "/year",
    features: ["2 months free", "Priority support", "All monthly features"],
    cta: "Best Value",
    mostPopular: true,
  },
  {
    title: "Lifetime",
    price: "$299",
    frequency: "one-time",
    features: ["Pay once, use forever", "All future updates", "VIP support"],
    cta: "Go Lifetime",
    mostPopular: false,
  },
];

export default function PricingPage() {
  const mutation = useCheckout();

  const { isOpen, onClose } = useSubscriptionModal();

  useEffect(() => {
    if (!isOpen) return;
    onClose();
  }, [isOpen]);

  return (
    <div className="bg-white min-h-screen py-16 px-6 lg:px-8">
      <div className="text-center mb-12">
        <h2 className="text-base font-semibold text-primary/60 uppercase tracking-wide">
          Pricing
        </h2>
        <p className="mt-2 text-4xl font-extrabold text-gray-900">
          Choose Your Plan
        </p>
        <p className="mt-4 text-lg text-gray-600">
          Simple, transparent pricing for everyone.
        </p>
      </div>

      <div className="max-w-6xl mx-auto grid gap-8 lg:grid-cols-3">
        {plans.map((plan) => (
          <Card
            key={plan.title}
            className={`transition-transform transform hover:scale-105 ${
              plan.mostPopular
                ? "border-primary bg-primary/10"
                : "border-gray-200 bg-white"
            }`}
          >
            {plan.mostPopular && (
              <Badge className="absolute top-4 right-4 bg-primary/60 text-white">
                Most Popular
              </Badge>
            )}
            <CardHeader className="pt-8 text-center">
              <CardTitle className="text-2xl text-primary/70">
                {plan.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-center">
              <div className="mt-4 flex justify-center items-baseline text-4xl font-extrabold text-gray-900">
                {plan.price}
                <span className="ml-1 text-xl font-medium text-gray-600">
                  {plan.frequency}
                </span>
              </div>
              <ul className="mt-6 space-y-4 text-gray-700">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start">
                    <svg
                      className="flex-shrink-0 w-6 h-6 text-primary/60"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span className="ml-3">{feature}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter className="pt-4 pb-8 text-center">
              <Button
                variant={plan.mostPopular ? "default" : "default"}
                className="w-full py-3 font-semibold"
                onClick={async () => {
                  mutation.mutate({ plan: plan.title });
                }}
                disabled={mutation.isPending}
              >
                {plan.cta}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
