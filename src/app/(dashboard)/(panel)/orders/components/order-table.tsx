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
import { useOrdersHook } from "../api/use-get-orders";
import { ChevronLeft, ChevronRight, RefreshCcw } from "lucide-react";
import { useRouter } from "next/navigation";

export function OrdersTable() {
  const {
    orders,
    loading,
    error,
    refetch: refetchOrderItems,
    totalPageCount,
    currentPage,
    totalOrdersCount,
    hasNextPage,
    hasPrevPage,
    goToNextPage,
    goToPrevPage,
  } = useOrdersHook();

  const router = useRouter();

  // Handlers
  const handleViewOrder = (orderId: string) => {
    console.log(`Viewing order: ${orderId}`);
    router.push(`/orders/${orderId}`);
  };

  const handleStatusClick = (status: string) => {
    console.log(`Order status clicked: ${status}`);
  };

  // Loading Skeleton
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

  // Error State
  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-md text-red-700 text-center">
        Failed to load orders: {error}
        <div className="mt-4">
          <Button
            onClick={refetchOrderItems}
            className="bg-primary text-white hover:bg-primary/90"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  // Empty State
  if (!orders || orders.length === 0) {
    return (
      <div className="p-6 bg-gray-50 border border-gray-200 rounded-md text-center text-gray-600">
        No orders found.
      </div>
    );
  }

  return (
    <div className="w-full bg-white shadow-sm border border-gray-200 rounded-md overflow-x-hidden overflow-y-auto">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 tracking-tight">
            Orders
          </h3>
          <p className="text-sm text-gray-500">
            Showing page {currentPage} of {totalPageCount}
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={refetchOrderItems}
          className="flex items-center gap-2 text-sm"
        >
          <RefreshCcw className="h-4 w-4" /> Refresh
        </Button>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-700 hover:bg-gray-700 border-0">
            {[
              "S.N.",
              "Order ID",
              "Total Price",
              "Created Date",
              "Status",
              "Action",
            ].map((head) => (
              <TableHead
                key={head}
                className="text-white font-semibold text-xs uppercase tracking-wider py-5 px-6"
              >
                {head}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order, index) => (
            <TableRow
              key={order._id}
              className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <TableCell className="py-3 px-6 text-gray-900 font-medium text-sm">
                {(currentPage - 1) * 10 + index + 1}
              </TableCell>
              <TableCell className="py-3 px-6 text-gray-900 text-sm font-bold text-muted-foreground">
                {order.orderId || order._id?.slice(-6) || "N/A"}
              </TableCell>
              <TableCell className="py-3 px-6 text-gray-900 text-sm font-bold text-muted-foreground">
                ${order.totalAmount?.toFixed(2) || "0.00"}
              </TableCell>
              <TableCell className="py-3 px-6 text-gray-700 text-sm">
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
                      "bg-green-100 text-green-700 hover:bg-green-200",
                    order.status === "processing" &&
                      "bg-yellow-100 text-yellow-700 hover:bg-yellow-200",
                    order.status === "pending" &&
                      "bg-gray-100 text-gray-700 hover:bg-gray-200"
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

      {/* Pagination Controls */}
      <div className="flex items-center justify-between p-4 border-t border-gray-200 bg-gray-50">
        <div className="text-sm text-gray-600">
          Showing{" "}
          <span className="font-semibold">{(currentPage - 1) * 10 + 1}</span> -{" "}
          <span className="font-semibold">
            {(currentPage - 1) * 10 + orders.length}
          </span>{" "}
          of <span className="font-semibold">{totalOrdersCount}</span> orders
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={goToPrevPage}
            disabled={!hasPrevPage}
            className="flex items-center gap-2"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>

          <span className="text-sm font-medium text-gray-700">
            Page {currentPage} / {totalPageCount}
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={goToNextPage}
            disabled={!hasNextPage}
            className="flex items-center gap-2"
          >
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
