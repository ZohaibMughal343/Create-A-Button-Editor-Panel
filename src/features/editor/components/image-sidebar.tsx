import { buttonVariants } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";

import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { ActiveTool, Editor } from "@/features/editor/types";

import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useEffect, useMemo, useState } from "react";
import { IImageItem, useGetImages } from "@/features/images/api/use-get-images";
import { AlertTriangle, Loader, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useGetThirdPartyImages } from "@/features/images/api/use-get-thirdPartyImages";
import { useDebounce } from "use-debounce";

interface ImageSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const ImageSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: ImageSidebarProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch] = useDebounce(searchQuery, 400); // debounce 400ms
  const [uploadedImages, setUploadedImages] = useState<IImageItem[]>([]);

  // Local images - static or local cache
  const {
    data: images,
    isLoading: imagesLoading,
    isError: imagesError,
  } = useGetImages();

  // Third-party images (API search) — using debounced search to limit API calls
  const {
    data: thirdPartyImages,
    isLoading: thirdPartyLoading,
    isError: thirdPartyError,
  } = useGetThirdPartyImages(debouncedSearch);

  // Filter local images by debounced search
  const filteredImages = useMemo(() => {
    if (!images) return [];
    if (!debouncedSearch) return images;
    const searchLower = debouncedSearch.toLowerCase();
    return images.filter((image) => {
      return (
        image.image_name.toLowerCase().includes(searchLower) ||
        image.image_tags.some((tag: string) =>
          tag.toLowerCase().includes(searchLower)
        )
      );
    });
  }, [images, debouncedSearch]);

  const onClose = () => onChangeActiveTool("select");

  // Combine local filtered images and third-party images into one list
  const combinedImages = useMemo(() => {
    if (debouncedSearch) {
      // If searching, prioritize third-party images from API
      return [
        ...uploadedImages,
        ...filteredImages,
        ...(thirdPartyImages ?? []),
      ];
    }
    // If no search, show local images
    return [...uploadedImages, ...filteredImages];
  }, [debouncedSearch, thirdPartyImages, filteredImages, uploadedImages]);

  useEffect(() => {
    console.log(combinedImages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, uploadedImages]);

  // Handle loading & error states from either data source
  const isLoading = debouncedSearch ? thirdPartyLoading : imagesLoading;
  const isError = debouncedSearch ? thirdPartyError : imagesError;

  const handleFileChange = (event: any) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const newImage = {
        image: dataUrl,
        image_name: file.name,
        image_tags: ["uploaded"],
      };

      // ✅ Add uploaded image to the top
      setUploadedImages((prev) => [newImage, ...prev]);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  return (
    <aside
      className={cn(
        "bg-white lg:left-[100px] absolute transition-transform duration-500 ease-in-out lg:bottom-auto bottom-20 border-r z-[40] lg:w-[360px] w-full lg:h-full h-[22rem] flex flex-col",
        activeTool === "images"
          ? "translate-x-0 translate-y-0"
          : "translate-y-[135%] lg:translate-y-0 lg:-translate-x-[135%]"
      )}
    >
      <ToolSidebarHeader
        title="Images"
        description="Add images to your canvas"
      />
      <div className="px-4 py-2">
        <div className="relative">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search images by name or tags..."
            className="pl-8"
            {...{
              value: searchQuery,
              onChange: (e) => setSearchQuery(e.target.value),
            }}
          />
        </div>
      </div>

      <div className="pb-2 px-4 border-b">
        <label
          htmlFor="upload"
          className={buttonVariants({
            size: "sm",
            className: "w-full flex items-center gap-1 cursor-pointer",
          })}
        >
          Upload Image
          <input
            id="upload"
            name="upload-img"
            type="file"
            hidden
            onChange={handleFileChange}
            accept=".jpg,.jpeg,.png"
          />
        </label>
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
            Failed to fetch images
          </p>
        </div>
      )}
      <ScrollArea>
        <div className="p-4">
          <div className="grid grid-cols-3 gap-4">
            {combinedImages?.map((image) => {
              return (
                <button
                  onClick={() => {
                    editor?.addImage(image.image);
                    onClose();
                  }}
                  key={image.image}
                  className="relative w-full h-[100px] group hover:opacity-75 transition bg-muted rounded-sm overflow-hidden border"
                >
                  <Image
                    fill
                    src={image.image}
                    alt={image.image_name}
                    className={"h-full w-full object-contain"}
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                  <Link
                    target="_blank"
                    href="#"
                    className="opacity-0 group-hover:opacity-100 absolute left-0 bottom-0 w-full text-[10px] truncate text-white hover:underline p-1 bg-black/50 text-left"
                  >
                    {image.image_name}
                  </Link>
                </button>
              );
            })}
          </div>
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
