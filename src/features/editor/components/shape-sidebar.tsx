import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useEffect, useState, useMemo } from "react";
import { useGetElements } from "@/features/images/api/use-get-elements";
import { useGetThirdPartyElements } from "@/features/images/api/use-get-thirdPartyElements";
import { AlertTriangle, Loader, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { fabric } from "fabric";

import { useDebounce } from "use-debounce"; // optional lib for debounce
import Image from "next/image";

interface ElementSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const ShapeSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: ElementSidebarProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch] = useDebounce(searchQuery, 400); // debounce 400ms

  // Local elements - static or local cache
  const {
    data: elements,
    isLoading: elementsLoading,
    isError: elementsError,
  } = useGetElements();

  // Third-party elements (API search) — using debounced search to limit API calls
  const {
    data: thirdPartyElements,
    isLoading: thirdPartyLoading,
    isError: thirdPartyError,
  } = useGetThirdPartyElements(debouncedSearch);

  // Filter local elements by debounced search
  const filteredElements = useMemo(() => {
    if (!elements) return [];
    if (!debouncedSearch) return elements;
    const searchLower = debouncedSearch.toLowerCase();
    return elements.filter((element: any) => {
      return (
        element.element_name.toLowerCase().includes(searchLower) ||
        element.element_tags.some((tag: string) =>
          tag.toLowerCase().includes(searchLower)
        )
      );
    });
  }, [elements, debouncedSearch]);

  const onClose = () => onChangeActiveTool("select");

  // Combine local filtered elements and third-party elements into one list
  const combinedElements = useMemo(() => {
    if (debouncedSearch) {
      // If searching, prioritize third-party elements from API
      return [...filteredElements, ...(thirdPartyElements ?? [])];
    }
    // If no search, show local elements only
    return filteredElements ?? [];
  }, [debouncedSearch, thirdPartyElements, filteredElements]);

  // Handle loading & error states from either data source
  const isLoading = debouncedSearch ? thirdPartyLoading : elementsLoading;
  const isError = debouncedSearch ? thirdPartyError : elementsError;

  return (
    <aside
      className={cn(
        "bg-white lg:left-[100px] absolute transition-transform duration-500 ease-in-out lg:bottom-auto bottom-20 border-r z-[40] lg:w-[360px] w-full lg:h-full h-[22rem] flex flex-col",
        activeTool === "shapes"
          ? "translate-x-0 translate-y-0"
          : "translate-y-[135%] lg:translate-y-0 lg:-translate-x-[135%]"
      )}
    >
      <ToolSidebarHeader
        title="Elements"
        description="Pick a stunning element to start designing"
      />

      <div className="px-4 py-2">
        <div className="relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search elements by name or tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center flex-1">
          <Loader className="size-4 text-muted-foreground animate-spin" />
        </div>
      )}

      {isError && (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1">
          <AlertTriangle className="size-4 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">
            Failed to fetch elements
          </p>
        </div>
      )}

      <ScrollArea>
        <div className="grid grid-cols-3 gap-4 p-4">
          {combinedElements?.map((element, index) => (
            <button
              key={index}
              className="relative w-full h-[100px] group hover:opacity-75 transition bg-muted rounded-sm overflow-hidden border"
              onClick={() => {
                if (!editor?.canvas) return;

                fabric.loadSVGFromURL(element.element, (objects, options) => {
                  const svgObject = fabric.util.groupSVGElements(
                    objects,
                    options
                  );

                  const canvasWidth = editor.canvas.width!;
                  const canvasHeight = editor.canvas.height!;

                  // ✅ Desired relative scale (smaller fraction so it looks consistent)
                  const scaleFactor = 0.3; // 30% of canvas height (you can adjust this)

                  // Get original SVG dimensions
                  const originalWidth = svgObject.width || 1;
                  const originalHeight = svgObject.height || 1;
                  const aspectRatio = originalWidth / originalHeight;

                  // Calculate scaled width/height maintaining aspect ratio
                  const targetHeight = canvasHeight * scaleFactor;
                  const targetWidth = targetHeight * aspectRatio;

                  const scaleX = targetWidth / originalWidth;
                  const scaleY = targetHeight / originalHeight;

                  // Center position
                  svgObject.set({
                    left: canvasWidth / 2 - targetWidth / 2,
                    top: canvasHeight / 2 - targetHeight / 2,
                    scaleX,
                    scaleY,
                    originX: "left",
                    originY: "top",
                  });

                  editor.canvas.add(svgObject);
                  editor.canvas.setActiveObject(svgObject);
                  editor.canvas.renderAll();
                });

                onClose();
              }}
            >
              <div className="relative h-[70px] w-[70px] mx-auto">
                <Image
                  fill
                  src={element.element}
                  alt={element.element_name}
                  className={"h-full w-full object-contain"}
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
              </div>
            </button>
          ))}
        </div>
        {!debouncedSearch && (
          <div className="text-sm text-muted-foreground px-4 pb-2">
            You can search for more icons using the search bar above.
          </div>
        )}
      </ScrollArea>

      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
