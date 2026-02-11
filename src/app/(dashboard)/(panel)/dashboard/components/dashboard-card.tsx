"use client";
import React from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Package, CreditCard, Star } from "lucide-react";
import { useOrdersHook } from "../api/use-get-orders"; // ✅ use absolute path

export function DashboardCards() {
  const {
    orders,
    loading,
    error,
    refresh: fetchOrders,
    totalPageCount,
    currentPage,
  } = useOrdersHook();

  // Handle loading state
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
        {[1, 2, 3].map((i) => (
          <Card
            key={i}
            className="border-none shadow-lg bg-gray-200 animate-pulse h-[150px]"
          ></Card>
        ))}
      </div>
    );
  }

  // Handle error state
  if (error) {
    return (
      <div className="p-4 text-center text-red-500 bg-red-100 rounded-md">
        Failed to load orders: {error}
      </div>
    );
  }

  // Compute dynamic values
  const totalOrders = orders?.length || 0;
  const totalSpent = orders?.reduce(
    (acc, order) => acc + (order.totalAmount || 0),
    0
  );
  const pendingReviews = orders?.filter(
    (order) => order.status === "pending" && order.paymentStatus === "pending"
  ).length;

  const cards = [
    {
      title: "My Orders",
      subtitle: "Total orders so far",
      value: totalOrders.toString(),
      change: `+${totalOrders > 0 ? "Active orders" : "No orders yet"}`,
      icon: Package,
      gradient: "from-blue-600 to-indigo-700",
    },
    {
      title: "Total Spent",
      subtitle: "Lifetime spending",
      value: `$${totalSpent.toFixed(2)}`,
      change: totalOrders > 0 ? "Keep shopping with us!" : "No purchases yet",
      icon: CreditCard,
      gradient: "from-emerald-600 to-teal-700",
    },
    {
      title: "Payment Pending",
      subtitle: "Orders awaiting for payment completion",
      value: pendingReviews?.toString() || "0",
      change: "Don’t forget to review!",
      icon: Star,
      gradient: "from-purple-600 to-pink-700",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
      {cards.map((item) => (
        <Card
          key={item.title}
          className={`border-none shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br ${item.gradient} text-white overflow-hidden relative`}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-sm font-semibold text-white/90">
                {item.title}
              </CardTitle>
              <CardDescription className="text-xs text-white/70">
                {item.subtitle}
              </CardDescription>
            </div>
            <div className="rounded-lg p-2 bg-white/10">
              <item.icon className="h-5 w-5 text-white" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{item.value}</div>
            <p className="text-sm text-white/80 mt-1">{item.change}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
