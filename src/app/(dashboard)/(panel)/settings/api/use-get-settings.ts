"use client";
import React, { FormEvent, useEffect, useState } from "react";
import { signOut } from "next-auth/react";

import { useQueryErrorHandler } from "@/hooks/use-error-handler";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "react-toastify";

export const useGetSetting = () => {
  const [isUpdating, setIsUpdating] = useState(false);
  const { handleQueryError } = useQueryErrorHandler();
  const session = useSession();

  // Local state for form fields
  const [formData, setFormData] = useState({
    phone: "",
    name: "",
    email: "",
    imageURL: "",
  });

  const {
    data: userProfile,
    isLoading,
    isError,
    refetch,
    error: apiException,
  } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const apiResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}api/v1/users/me`,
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

      if (!apiResponse.ok) {
        throw new Error(`Error fetching profile: ${apiResponse.statusText}`);
      }

      return apiResponse.json().then((res) => res.data.user);
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: Partial<typeof formData>) => {
      setIsUpdating(true);
      const apiResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}api/v1/users/update-user`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + session.data?.accessToken,
          },
          body: JSON.stringify(data),
        }
      );

      if (!apiResponse.ok) {
        throw new Error(`Error updating profile: ${apiResponse.statusText}`);
      }

      return apiResponse.json();
    },
    onSuccess: () => {
      refetch();
      toast.success("Profile updated successfully!");
    },
    onError: (error: any) => {
      handleQueryError(error);
      console.error(error);
    },
    onSettled: (data: any, error: any) => {
      setIsUpdating(false);
    },
  });

  // Populate form once data is fetched
  useEffect(() => {
    if (userProfile) {
      setFormData({
        ["name"]: userProfile.name || "",
        ["email"]: userProfile.email || "",
        ["phone"]: userProfile.phone || "",
        ["imageURL"]: userProfile.imageURL || "",
      });
    }
  }, [userProfile]);

  useEffect(() => {
    if (!!apiException) {
      handleQueryError(apiException);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiException]);

  const handleOnSubmit = (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate(formData);
  };

  return {
    handleOnSubmit,
    isLoading,
    isError,
    formData,
    isUpdating,
    setFormData,
  };
};
