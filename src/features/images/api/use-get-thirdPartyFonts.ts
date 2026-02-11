import { useQuery, UseQueryResult } from "@tanstack/react-query";

interface IFontItem {
  font: string; // URL to use in CSS (Google Fonts URL)
  font_name: string;
  font_tags: string[];
}

const GOOGLE_FONTS_API =
  "https://www.googleapis.com/webfonts/v1/webfonts?key=AIzaSyDIK0J8vEgt8yQ9mEudlFGHVbmL_U_LGzQ";

const fetchFonts = async (searchQuery: string): Promise<IFontItem[]> => {
  const response = await fetch(GOOGLE_FONTS_API);

  if (!response.ok) {
    throw new Error("Failed to fetch fonts");
  }

  const data = await response.json();

  if (!data.items || !Array.isArray(data.items)) {
    return [];
  }

  // Filter fonts by search query
  const filteredFonts = data.items.filter((font: any) =>
    font.family.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Map to IFontItem[]
  return filteredFonts.map((font: any) => ({
    font: `https://fonts.googleapis.com/css?family=${font.family.replace(
      / /g,
      "+"
    )}`,
    font_name: font.family,
    font_tags: font.variants || [],
  }));
};

export const useGetThirdPartyFonts = (
  searchQuery: string
): UseQueryResult<IFontItem[], Error> => {
  return useQuery({
    queryKey: ["thirdPartyFonts", searchQuery],
    queryFn: () => fetchFonts(searchQuery),
    enabled: !!searchQuery, // only fetch if searchQuery is not empty
    staleTime: 1000 * 60 * 10, // cache for 10 minutes
  });
};
