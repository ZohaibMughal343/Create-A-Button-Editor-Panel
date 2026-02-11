"use client";

import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { useSession } from "next-auth/react";
import React, { useEffect, useState } from "react";
import { signOut } from "next-auth/react";

interface IUser {
  _id: string;
  name: string;
  email: string;
}

interface IImage {
  url: string;
  public_id: string;
}

export interface Order {
  size: string;
  _id: string;
  orderId: string;
  user?: IUser;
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
  image: IImage;
  paymentStatus: string;
  orderNote?: string;
  invoice: number;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    amount
  );

const formatDate = (dateString?: string) =>
  dateString ? new Date(dateString).toLocaleDateString() : "—";

export default function OrderDetailsPage() {
  const orderId = useParams().orderId;
  const [loading, setLoading] = useState(true);
  const [orderData, setOrderData] = useState<Order | null>(null);

  const router = useRouter();
  const session = useSession();

  useEffect(() => {
    async function fetchOrder() {
      setLoading(true);
      try {
        const apiResponse = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}api/v1/orders/${orderId}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + session.data?.accessToken,
            },
          }
        );

        if (apiResponse.status === 401) {
          signOut({ callbackUrl: "/" });
        }

        if (apiResponse.ok) {
          const data: Order = await apiResponse.json();
          setOrderData(data);
        } else {
          alert("Order not found");
        }
      } catch (err) {
        console.error(err);
        alert("Failed to load order");
      } finally {
        setLoading(false);
      }
    }

    if (orderId) fetchOrder();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <p className="text-gray-600">Loading order details...</p>
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <p className="text-red-600">Order not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex justify-center items-center p-6">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-md p-8 text-gray-800">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-gray-200 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center">
                <div className="w-28 h-14 relative shrink-0">
                  <Image
                    className="static"
                    fill
                    src="/logo.png"
                    priority
                    alt="Create a button"
                  />
                </div>
              </div>
            </div>
            <div>
              <h2 className="text-lg font-bold text-primary/60">
                Create A Button
              </h2>
              <p className="text-sm text-gray-600">
                Office 149, 450 South Brand Brooklyn <br />
                San Diego County, CA 91905, USA <br />
                +1 (123) 456 7891
              </p>
            </div>
          </div>

          <div className="mt-4 md:mt-0 text-right">
            <h2 className="text-xl font-semibold text-gray-800">
              Invoice{" "}
              <span className="text-primary/60">
                #{orderData?._id.slice(0, 8)}
              </span>
            </h2>
            <p className="text-sm text-gray-600">
              Order ID: {orderData?.orderId}
            </p>
            <p className="text-sm text-gray-600">
              Payment:{" "}
              <span className="text-green-600">
                {orderData?.paymentMethod} (${orderData?.paymentStatus})
              </span>
            </p>
            <p className="text-sm text-gray-600">
              Status:{" "}
              <span className="text-orange-500 font-medium">
                {" "}
                {orderData?.status}
              </span>
            </p>
          </div>
        </div>

        {/* Customer & Product Info */}
        <div className="flex flex-col md:flex-row justify-between gap-8 mb-6">
          <div>
            <h3 className="font-semibold text-gray-800 mb-2">Invoice To:</h3>
            <p className="text-gray-700 text-sm leading-relaxed">
              {orderData?.name} <br />
              {orderData?.address} <br /> {orderData?.city},{" "}
              {orderData?.zipCode}, {orderData?.country} <br />
              {orderData?.contact} <br />
              {orderData?.email}
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-800 mb-2">Product Image:</h3>
            <div className="w-28 h-28 rounded-lg overflow-hidden border border-gray-300">
              <Image
                src={orderData.image.url!}
                alt="Product Image"
                width={128}
                height={128}
              />
            </div>
          </div>
        </div>

        {/* Order Table */}
        <div className="overflow-hidden rounded-lg border border-gray-200 mb-6">
          <table className="w-full text-sm">
            <thead className="bg-primary/10 text-primary font-medium">
              <tr>
                <th className="p-3 text-left">Item</th>
                <th className="p-3 text-left">Size</th>
                <th className="p-3 text-left">Back Type</th>
                <th className="p-3 text-left">Qty</th>
                <th className="p-3 text-left">Price</th>
              </tr>
            </thead>
            <tbody>
              {orderData?.cart.map((item, index) => (
                <tr key={index} className="border-t">
                  <td className="p-3">{item.title}</td>
                  <td className="p-3">{item.size}</td>
                  <td className="p-3">{item.backType}</td>
                  <td className="p-3">{item.orderQuantity}</td>
                  <td className="p-3">${(+item.price).toFixed(2)}</td>
                  {/* <td className='p-3'>${(item.price * item.orderQuantity).toFixed(2)}</td> */}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex justify-between flex-col sm:flex-row gap-4">
          {/* Left side message */}
          <div className="flex flex-col gap-1">
            <p className="text-gray-700">Thanks for your business</p>
          </div>

          {/* Right side totals */}
          <div className="min-w-[200px]">
            <div className="flex justify-between text-gray-800">
              <p>Subtotal:</p>
              <p>${orderData?.subTotal}</p>
            </div>

            <div className="flex justify-between text-gray-800">
              <p>Shipping:</p>
              <p>${orderData?.shippingCost}</p>
            </div>

            <div className="flex justify-between text-gray-800">
              <p>Discount: {"             "}</p>
              <p>${orderData?.discount}</p>
            </div>

            <hr className="my-2 border-gray-300" />

            <div className="flex justify-between font-medium text-gray-900">
              <p>Total: {"             "}</p>
              <p>${orderData?.totalAmount}</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 mt-6 print:hidden">
          <button
            onClick={() => router.back()}
            className="flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-100 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <span className="text-lg">←</span>
            Back
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center justify-center gap-2 px-5 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition-colors duration-200 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <span className="text-lg">🖨️</span>
            Print Order
          </button>
        </div>
      </div>
    </div>
  );
}
