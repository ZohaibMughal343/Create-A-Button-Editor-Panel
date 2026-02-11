import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { InferResponseType } from "hono";

import { client } from "@/lib/hono";
import Cookies from "js-cookie";

type ResponseType = InferResponseType<
  (typeof client.api.subscriptions.checkout)["$post"],
  200
>;

export const useCheckout = () => {
  const mutation = useMutation<ResponseType, Error, { plan: string }>({
    mutationFn: async ({ plan }: { plan: string }) => {
      const storedToken = Cookies.get("token") || "null";

      const apiResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}api/v1/subscriptions/checkout`,
        {
          method: `POST`,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${JSON.parse(storedToken as string)}`,
          },
          body: JSON.stringify({ plan }),
        }
      );

      if (!apiResponse.ok) {
        throw new Error("Failed to create session");
      }

      return await apiResponse.json();
    },
    onSuccess: ({ data }) => {
      window.location.href = data?.url;
    },
    onError: () => {
      toast.error("Failed to create session");
    },
  });

  return mutation;
};
