"use client";
import { useSession } from "next-auth/react";
import React, { useState, useEffect, useCallback } from "react";
import { signOut } from "next-auth/react";

// user
interface IUser {
  _id: string;
  name: string;
  email: string;
  password?: string;
  imageURL?: string;
  role: string;
  status: string;
  reviews?: string[];
  createdAt: string;
  updatedAt: string;
}

interface IOrder {
  size: string;
  _id: string;
  orderId: string;
  //   user: IUser;
  cart: {
    _id?: string;
    title: string;
    orderQuantity: number;
    price: number;
    originalPrice: number;
    backType: string;
    size: string;
    productWidth: number;
    productHeight: number;
  }[];
  name: string;
  address: string;
  email: string;
  contact: string;
  city: string;
  country: string;
  zipCode: string;
  subTotal: number;
  shippingCost: number;
  discount?: number;
  totalAmount: number;
  shippingOption: string;
  paymentMethod: string;
  image?: IImage;
  paymentStatus: string;
  orderNote?: string;
  invoice: number;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

interface IImage {
  url: string;
}

// get all orders type
interface IPaginatedOrdersResponse {
  success: boolean;
  data: IOrder[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

interface IOrdersHookResult {
  orders: IOrder[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  totalPageCount: number;
  currentPage: number;
  totalOrdersCount: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  goToNextPage: () => void;
  goToPrevPage: () => void;
}

export const useOrdersHook = (
  initial: number = 1,
  currentLimit: number = 10
): IOrdersHookResult => {
  const [orders, setOrders] = useState<IOrder[]>([]);

  const [currentPage, setCurrentPage] = useState<number>(initial);
  const [totalPageCount, setTotalPageCount] = useState<number>(1);
  const [totalOrdersCount, setTotalOrdersCount] = useState<number>(0);

  const [pageNavigation, setPageNavigation] = useState<{
    hasNextPage: boolean;
    hasPrevPage: boolean;
  }>({
    hasNextPage: false,
    hasPrevPage: false,
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const session = useSession();

  const fetchOrderItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const apiResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}api/v1/orders/personalized-orders/?page=${currentPage}&limit=${currentLimit}`,
        {
          method: "GET",
          headers: {
            Authorization: "Bearer " + session.data?.accessToken,
          },
          cache: "no-store", // ensures fresh data in Next.js
        }
      );

      if (apiResponse.status === 401) {
        signOut({ callbackUrl: "/" });
      }

      if (!apiResponse.ok) {
        throw new Error(
          `Error ${apiResponse.status}: ${apiResponse.statusText}`
        );
      }

      const response: IPaginatedOrdersResponse = await apiResponse.json();
      setOrders(response.data);
      setCurrentPage(response.pagination.currentPage ?? 1);
      setTotalPageCount(response.pagination.totalPages ?? 1);
      setTotalOrdersCount(response.pagination.totalItems ?? 0);
      setPageNavigation({
        hasNextPage: response.pagination.hasNextPage,
        hasPrevPage: response.pagination.hasPrevPage,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to fetch orders";
      setError(message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLimit, currentPage]);

  useEffect(() => {
    fetchOrderItems();
  }, [fetchOrderItems]);

  const goToNextPage = useCallback(() => {
    if (pageNavigation.hasNextPage) setCurrentPage((prev) => prev + 1);
  }, [pageNavigation.hasNextPage]);

  const goToPrevPage = useCallback(() => {
    if (pageNavigation.hasPrevPage)
      setCurrentPage((prev) => Math.max(prev - 1, 1));
  }, [pageNavigation.hasPrevPage]);

  return {
    orders,
    loading,
    error,
    refetch: fetchOrderItems,
    totalPageCount,
    currentPage,
    totalOrdersCount,
    hasNextPage: pageNavigation.hasNextPage,
    hasPrevPage: pageNavigation.hasPrevPage,
    goToNextPage,
    goToPrevPage,
  };
};
