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

interface Order {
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
interface IGetPaginatedOrdersRes {
  success: boolean;
  data: Order[];
  totalPages: number;
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
}

interface IOrdersResult {
  orders: Order[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  totalPageCount: number;
  currentPage: number;
  //   totalAmount: number;
}

export const useOrdersHook = (
  initial: number = 1,
  currentLimit: number = 10
): IOrdersResult => {
  const [orders, setOrders] = useState<Order[]>([]);

  const [currentPage, setCurrentPage] = useState<number>(initial);
  const [totalPageCount, setTotalPageCount] = useState<number>(1);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const session = useSession();

  const fetchOrders = useCallback(async () => {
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

      const response: IGetPaginatedOrdersRes = await apiResponse.json();
      setOrders(response.data);
      setTotalPageCount(response.totalPages ?? 1);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to fetch orders";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [currentLimit, currentPage, session.data?.accessToken]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  //   const totalAmount = orders?.reduce((acc, curr) => acc + (curr || 0), 0);

  return {
    orders,
    loading,
    error,
    refresh: fetchOrders,
    totalPageCount,
    currentPage,
  };
};
