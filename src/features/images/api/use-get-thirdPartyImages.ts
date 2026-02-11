import { useQuery, UseQueryResult } from "@tanstack/react-query";

interface IImageItem {
  image: string; // URL or SVG path string
  image_name: string;
  image_tags: string[];
}

const API_URL = "https://api.pexels.com/v1/search";
const API_KEY = "4726Cl3f4tbJGK5XT1TKtqw3ijBH5oS7BtG8tHZEHmpSFR5QRIX9PlY9";

// Fetch function to get images by search query
const fetchImages = async (searchQuery: string): Promise<IImageItem[]> => {
  if (!searchQuery) return []; // Return empty array if no search query

  const response = await fetch(
    `${API_URL}?query=${encodeURIComponent(searchQuery)}&per_page=10&page=1`,
    {
      headers: {
        Authorization: API_KEY,
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch images");
  }

  const data = await response.json();

  // Assuming the API returns an object with a 'images' array or something similar
  // Adjust this according to the actual API response structure

  // For example, if the response is like { icons: [ { name, tags, ... } ] }
  // you may need to map it accordingly.

  // Here I assume 'icons' is an array of icon metadata; adapt as needed.
  // You should check your real API's response image.

  if (!data.photos || !Array.isArray(data.photos)) {
    return [];
  }

  // Map API data to IImageItem[]
  return data.photos.map((photo: any) => {
    return {
      image: photo.src.medium,
      image_name: photo.alt,
      image_tags: [],
    };
  });
};

export const useGetThirdPartyImages = (
  searchQuery: string
): UseQueryResult<IImageItem[], Error> => {
  return useQuery({
    queryKey: ["thirdPartyImages", searchQuery],
    queryFn: () => fetchImages(searchQuery),
    enabled: !!searchQuery, // only fetch if searchQuery is non-empty
    staleTime: 1000 * 60 * 5, // cache data for 5 minutes
  });
};
