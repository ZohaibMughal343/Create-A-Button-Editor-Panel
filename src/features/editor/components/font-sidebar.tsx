import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useEffect, useMemo, useRef, useState } from "react";
import { useGetFonts } from "@/features/images/api/use-get-fonts";
import { useDebounce } from "use-debounce";
import { useGetThirdPartyFonts } from "@/features/images/api/use-get-thirdPartyFonts";

// Polyfill for IntersectionObserver (optional, for older browsers)
// import "intersection-observer";

interface FontSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const FontSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: FontSidebarProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch] = useDebounce(searchQuery, 400); // debounce 400ms
  const [loadedFonts, setLoadedFonts] = useState<Set<string>>(new Set());

  const observerRef = useRef<IntersectionObserver | null>(null);

  // Local fonts - static or local cache
  const {
    data: fonts,
    isLoading: fontsLoading,
    isError: fontsError,
  } = useGetFonts();

  // Third-party fonts (API search) — using debounced search to limit API calls
  const {
    data: thirdPartyFonts,
    isLoading: thirdPartyLoading,
    isError: thirdPartyError,
  } = useGetThirdPartyFonts(debouncedSearch);

  // Filter local fonts by debounced search
  const filteredFonts = useMemo(() => {
    if (!fonts) return [];
    const searchLower = debouncedSearch.toLowerCase();

    const filtered = !debouncedSearch
      ? fonts
      : fonts.filter((font) => {
        return (
          font.font_name.toLowerCase().includes(searchLower) ||
          font.font_tags.some((tag: string) =>
            tag.toLowerCase().includes(searchLower)
          )
        );
      });

    // sort alphabetically
    return filtered.sort((a, b) =>
      a.font_name.localeCompare(b.font_name)
    );
  }, [fonts, debouncedSearch]);


  const onClose = () => onChangeActiveTool("select");

  // Combine local filtered fonts and third-party fonts into one list
  const combinedFonts = useMemo(() => {
    let list = debouncedSearch
      ? [...filteredFonts, ...(thirdPartyFonts ?? [])]
      : filteredFonts ?? [];

    // sort alphabetically
    return list.sort((a, b) =>
      a.font_name.localeCompare(b.font_name)
    );
  }, [debouncedSearch, thirdPartyFonts, filteredFonts]);


  useEffect(() => {
    console.log(combinedFonts);
  }, [debouncedSearch]);

  // Handle loading & error states from either data source
  const isLoading = debouncedSearch ? thirdPartyLoading : fontsLoading;
  const isError = debouncedSearch ? thirdPartyError : fontsError;

  const loadFont = async (fontName: string, fontUrl: string) => {
    if (loadedFonts.has(fontName)) return;

    const isGoogleFont = fontUrl.includes("fonts.googleapis.com");
    if (isGoogleFont) {
      const existingLink = document.querySelector(`link[href="${fontUrl}"]`);
      if (!existingLink) {
        const link = document.createElement("link");
        link.href = fontUrl;
        link.rel = "stylesheet";
        document.head.appendChild(link);
      }
      try {
        await document.fonts.load(`1rem ${fontName}`);
        setLoadedFonts((prev) => new Set(prev).add(fontName));
      } catch (err) {
        console.error("Google font load failed:", fontName, err);
      }
      return;
    }

    const isAlreadyLoaded = [...document.fonts].some(
      (fontFace) => fontFace.family === fontName
    );
    if (isAlreadyLoaded) {
      setLoadedFonts((prev) => new Set(prev).add(fontName));
      return;
    }

    try {
      const fontFace = new FontFace(fontName, `url(${fontUrl})`);
      const loadedFont = await fontFace.load();
      document.fonts.add(loadedFont);
      setLoadedFonts((prev) => new Set(prev).add(fontName));
    } catch (err) {
      console.error("Local font load failed:", fontName, err);
    }
  };

  useEffect(() => {
    if (activeTool !== "font") return;

    // Initialize IntersectionObserver
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const fontName = entry.target.getAttribute("data-font-name");
            const fontUrl = entry.target.getAttribute("data-font-url");
            if (fontName && fontUrl) {
              loadFont(fontName, fontUrl);
            }
          }
        });
      },
      { root: null, rootMargin: "0px", threshold: 0.1 }
    );

    // Observe each font button
    const buttons = document.querySelectorAll(".font-button");
    buttons.forEach((button) => observerRef.current?.observe(button));

    return () => {
      // Cleanup observer
      observerRef.current?.disconnect();
    };
  }, [activeTool, combinedFonts]);

  return (
    <aside
      className={cn(
        "bg-white lg:left-[100px] absolute lg:bottom-auto bottom-20 border-r z-[40] lg:w-[360px] w-full lg:h-full h-80 flex flex-col",
        activeTool === "font" ? "visible" : "hidden"
      )}
    >
      <ToolSidebarHeader title="Font" description="Change the text font" />
      <div className="px-4 py-2">
        <div className="relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search Fonts by name or tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>
      {isLoading ? (
        <div className="flex items-center justify-center flex-1">
          <Loader className="size-4 text-muted-foreground animate-spin" />
        </div>
      ) : isError ? (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1">
          <AlertTriangle className="size-4 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">Failed to fetch fonts</p>
        </div>
      ) : (
        <ScrollArea>
          <div className="p-4 space-y-1 border-b">
            {combinedFonts?.map((font) => (
              <Button
                key={font.font_name}
                variant="secondary"
                size="lg"
                className={cn(
                  "w-full h-16 justify-start text-left font-button",
                  editor?.getActiveFontFamily() === font.font_name &&
                  "border-2 border-blue-500"
                )}
                style={{
                  fontFamily: loadedFonts.has(font.font_name)
                    ? font.font_name
                    : "sans-serif",
                  fontSize: "16px",
                  padding: "8px 16px",
                }}
                data-font-name={font.font_name}
                data-font-url={font.font}
                onClick={() => {
                  if (!loadedFonts.has(font.font_name)) {
                    loadFont(font.font_name, font.font);
                  }
                  editor?.changeFontFamily(font.font_name);
                }}
              >
                <span className="text-4xl font-bold truncate w-80">{font.font_name}</span>
              </Button>
            ))}
          </div>
          {!debouncedSearch && (
            <div className="text-sm text-muted-foreground px-4 pb-2">
              You can search for more fonts using the search bar above.
            </div>
          )}
        </ScrollArea>
      )}
      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
