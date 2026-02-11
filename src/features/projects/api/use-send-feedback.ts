import dotenv from "dotenv";
dotenv.config();
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export interface RequestPayload {
    rating?: number;
    comment: string;
    email?: string;
}

export const useSendFeedback = () => {
    const queryClient = useQueryClient();

    const mutation = useMutation<ResponseType, Error, RequestPayload>({
        mutationFn: async (json) => {
            const response = await fetch(
                `${process.env.NEXT_PUBLIC_APP_URL}api/v1/feedback`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(json),
                }
            );

            if (!response.ok) {
                throw new Error("Something went wrong");
            }

            return await response.json();
        },
        onSuccess: () => {
            toast.success("Feedback sent successfully");
            queryClient.invalidateQueries({ queryKey: ["projects"] });
        },
        onError: () => {
            toast.error("Failed to send feedback. Please try again.");
        },
    });

    return mutation;
};
