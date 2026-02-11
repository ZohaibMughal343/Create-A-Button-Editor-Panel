"use client";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useGetSetting } from "../api/use-get-settings"; // ✅ absolute import path
import { useRouter } from "next/navigation";

export function OrdersTable() {
  const {
    handleOnSubmit,
    isLoading,
    isError,
    formData,
    isUpdating,
    setFormData,
  } = useGetSetting();

  const router = useRouter();

  // Handlers
  const handleViewOrder = (orderId: string) => {
    console.log(`Viewing order: ${orderId}`);
    router.push(`/orders/${orderId}`);
  };

  // Optional: Click handler for status (currently logs)
  const handleStatusClick = (status: string) => {
    console.log(`Order status clicked: ${status}`);
  };

  // ⏳ Loading Skeleton
  if (loading) {
    return (
      <div className="w-full bg-white border border-gray-200 rounded-md shadow-sm p-6 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/3 mb-4" />
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-10 bg-gray-100 rounded" />
          ))}
        </div>
      </div>
    );
  }

  // ❌ Error State
  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-md text-red-700 text-center">
        Failed to load orders: {error}
      </div>
    );
  }

  // 🧮 If no orders exist
  if (!orders || orders.length === 0) {
    return (
      <div className="p-6 bg-gray-50 border border-gray-200 rounded-md text-center text-gray-600">
        No orders found.
      </div>
    );
  }

  return (
    <div className="w-full bg-white shadow-sm border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-950">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 tracking-tight">
          Recent Orders
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Overview of recent customer purchases
        </p>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="bg-gray-700 hover:bg-gray-700 border-0">
            <TableHead className="text-white font-semibold text-xs uppercase tracking-wider py-5 px-6">
              S.N.
            </TableHead>
            <TableHead className="text-white font-semibold text-xs uppercase tracking-wider py-5 px-6">
              Order ID
            </TableHead>
            <TableHead className="text-white font-semibold text-xs uppercase tracking-wider py-5 px-6">
              Order Price
            </TableHead>
            <TableHead className="text-white font-semibold text-xs uppercase tracking-wider py-5 px-6">
              Order Created Date
            </TableHead>
            <TableHead className="text-white font-semibold text-xs uppercase tracking-wider py-5 px-6">
              Order Status
            </TableHead>
            <TableHead className="text-white font-semibold text-xs uppercase tracking-wider py-5 px-6 text-right">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order, index) => (
            <TableRow
              key={order._id}
              className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <TableCell className="py-3 px-6 text-gray-900 font-medium text-sm">
                {index + 1}
              </TableCell>
              <TableCell className="py-3 px-6 text-gray-900 text-sm font-bold text-muted-foreground">
                {order.orderId || order._id?.slice(-6) || "N/A"}
              </TableCell>
              <TableCell className="py-3 px-6 text-gray-900 text-sm font-bold text-muted-foreground">
                ${order.totalAmount?.toFixed(2) || "0.00"}
              </TableCell>
              <TableCell className="py-3 px-6 text-gray-700 text-sm font-bold text-muted-foreground">
                {new Date(order.createdAt!).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </TableCell>
              <TableCell className="py-3 px-6">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleStatusClick(order.status!)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1 text-xs font-semibold rounded-none capitalize border-0",
                    order.status === "completed" &&
                      "bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-300",
                    order.status === "processing" &&
                      "bg-yellow-100 text-yellow-700 hover:bg-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300",
                    order.status === "pending" &&
                      "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      order.status === "completed" && "bg-green-500",
                      order.status === "processing" && "bg-yellow-500",
                      order.status === "pending" && "bg-gray-400"
                    )}
                  ></span>
                  {order.status}
                </Button>
              </TableCell>
              <TableCell className="py-3 px-6 text-right">
                <Button
                  size={"sm"}
                  onClick={() => handleViewOrder(order._id)}
                  className="bg-primary hover:bg-primary/90 text-white font-semibold text-sm px-6 rounded transition-colors"
                >
                  View
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
