import { useQuery, UseQueryResult } from "@tanstack/react-query";

interface IShapeItem {
  element: string; // URL or SVG path string
  element_name: string;
  element_tags: string[];
}

// Fetch function to get elements by search query
const fetchShapes = async (searchQuery: string): Promise<IShapeItem[]> => {
  if (!searchQuery) return []; // Return empty array if no search query

  const response = await fetch(
    `https://api.iconify.design/search?query=${encodeURIComponent(
      searchQuery
    )}&limit=50`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch elements");
  }

  const data = await response.json();

  // Assuming the API returns an object with a 'elements' array or something similar
  // Adjust this according to the actual API response structure

  // For example, if the response is like { icons: [ { name, tags, ... } ] }
  // you may need to map it accordingly.

  // Here I assume 'icons' is an array of icon metadata; adapt as needed.
  // You should check your real API's response element.

  if (!data.icons || !Array.isArray(data.icons)) {
    return [];
  }

  // Map API data to IShapeItem[]
  return data.icons.map((icon: any) => ({
    element: `https://api.iconify.design/${icon}.svg`,
    element_name: icon,
    element_tags: [],
  }));
};

export const useGetThirdPartyElements = (
  searchQuery: string
): UseQueryResult<IShapeItem[], Error> => {
  return useQuery({
    queryKey: ["thirdPartyShapes", searchQuery],
    queryFn: () => fetchShapes(searchQuery),
    enabled: !!searchQuery, // only fetch if searchQuery is non-empty
    staleTime: 1000 * 60 * 5, // cache data for 5 minutes
  });
};
