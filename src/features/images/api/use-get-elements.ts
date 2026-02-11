import { useQuery, UseQueryResult } from "@tanstack/react-query";

interface IElementItem {
  element: string;
  element_name: string;
  element_tags: string[];
}

export const useGetElements = (): UseQueryResult<IElementItem[], Error> => {
  const query = useQuery({
    queryKey: ["elements"],
    queryFn: async () => {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}api/v1/elements/all-elements`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch elements");
      }

      const { element } = await response.json();

      return element as IElementItem[];
    },
  });

  return query;
};
