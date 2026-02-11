import { useQuery } from "@tanstack/react-query";
import Cookies from "js-cookie";
import { useSession } from "next-auth/react";

// import { client } from "@/lib/hono";

export const useGetSubscription = () => {
  const session = useSession();

  const query = useQuery({
    queryKey: ["subscription"],
    queryFn: async () => {
      const apiResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}api/v1/subscriptions/current`,
        {
          headers: {
            Authorization: `Bearer ${session.data?.accessToken}`,
          },
        }
      );

      if (!apiResponse.ok) {
        throw new Error("Something went wrong");
      }

      const { data } = await apiResponse.json();
      return data;
    },
  });

  return query;
};
