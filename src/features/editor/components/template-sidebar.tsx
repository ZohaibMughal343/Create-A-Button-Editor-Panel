"use client";

import Image from "next/image";
import { AlertTriangle, Loader, Crown, Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { useInfiniteTemplates } from "@/features/projects/api/use-get-templates";
import { useCanvasShape } from "@/context/CanvasShapeContext";

import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";

interface TemplateSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
  setCanvasSelectorPopUp: React.Dispatch<React.SetStateAction<boolean>>;
  setIsTemplateReferID: React.Dispatch<React.SetStateAction<boolean>>;
  confirmReplaceFreeProject: () => Promise<unknown>;
  confirmReplacePaidProject: () => Promise<unknown>;
}

export const TemplateSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
  setCanvasSelectorPopUp,
  setIsTemplateReferID,
  confirmReplaceFreeProject,
  confirmReplacePaidProject,
}: TemplateSidebarProps) => {
  const { shouldBlock, triggerPaywall } = usePaywall();
  const [searchQuery, setSearchQuery] = useState("");

  const {
    templates,
    loading,
    error: isError,
    isFetchingNextPage,
    hasNextPage,
    goToNextPage,
  } = useInfiniteTemplates({ searchQuery });

  const hasAutoLoadedTemplateLoaded = useRef<boolean>(false);

  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const {
    selectableShapeScaleFactorList,
    setSelectedShapeScaleFactor,
    setSelectedShape
  } = useCanvasShape();


  // Filter templates client-side (instant & smooth)
  // const filteredTemplates = useMemo(() => {
  //   if (!searchQuery) return templates;

  //   const lowerQuery = searchQuery.toLowerCase().trim();
  //   return templates.filter((template) => {
  //     const name = template.templateName?.toLowerCase() || "";
  //     const tags = template.templateTags?.map(t => t.toLowerCase()) || [];

  //     return (
  //       name.includes(lowerQuery) ||
  //       tags.some(tag => tag.includes(lowerQuery))
  //     );
  //   });
  // }, [templates, searchQuery]);

  // Infinite scroll with proper IntersectionObserver

  useEffect(() => {
    if (activeTool !== "templates" || !hasNextPage) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loading && !isFetchingNextPage) {
          if (!!searchQuery) return
          goToNextPage();
        }
      }, { root: null, rootMargin: "700px 0px 700px 0px", threshold: 0.1 }
    );

    if (sentinelRef.current) {
      observerRef.current.observe(sentinelRef.current);
    }

    return () => {
      observerRef.current?.disconnect();
    };
  }, [activeTool, hasNextPage, loading, isFetchingNextPage, goToNextPage, searchQuery]);

  const onClose = () => onChangeActiveTool("select");

  const handleCrossClipPathJsonLoad = (jsonString: string) => {
    try {
      const parsed = JSON.parse(jsonString);

      const workspace = parsed.objects || [];

      if (!workspace) return;

      const clipPath = parsed.clipPath;

      switch (clipPath.type) {
        case "circle":
          setSelectedShape("circle");
          break;
        case "rect":
          setSelectedShape("square");
          break;
        default:
          setSelectedShape("circle");
      }
    } catch (error) {
      console.error("Invalid template JSON", error);
    }
  }

  const onTemplateClick = useCallback(async (template: typeof templates[0]) => {
    const isPremiumTemplate = template.selectedPlan?.toLowerCase() === "premium";
    const confirm = isPremiumTemplate ? confirmReplacePaidProject : confirmReplaceFreeProject;

    const noGuidelineObject = editor!.canvas.getObjects().filter((object: any) => {
      return !object.isGuideLine && !object.isSystemObject && object.type !== 'circle';
    });
    console.log(noGuidelineObject)

    if (noGuidelineObject.length !== 0) {
      const ok = await confirm();
      if (!ok) return;
    }

    try {
      const apiRespionse = await fetch(template.templateJsonUrl!);
      if (!apiRespionse.ok) throw new Error("Failed to load template");
      const jsonText = await apiRespionse.text();
      handleCrossClipPathJsonLoad(jsonText);

      editor?.loadJson(jsonText);
      onChangeActiveTool("select");

      if (isPremiumTemplate) {
        localStorage.setItem("templateId", template._id);
      }
    } catch (err) {
      console.error("Failed to load template:", err);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, onChangeActiveTool]);

  // Auto-load template from URL param (e.g. ?templateId=abc123)
  useEffect(() => {
    if (!editor) return;
    const params = new URLSearchParams(location.search);
    const templateId = params.get("templateId");
    const size = params.get("size");

    const BUTTON_SIZE_MAPPER: Record<number, string> = {
      1.00: "1 inch",
      1.25: "1-1/4 inch",
      2.25: "2-1/4 inch",
      2.50: "2-1/2 inch",
      3.00: "3 inch",
    };

    const onLoadTemplateById = async () => {
      try {
        const apiResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}api/v1/paid-templates/${templateId}`, {
          headers: {
            "Content-Type": "application/json",
          }
        });

        if (!apiResponse.ok) {
          throw new Error("Template ID not found or API error");
        }
        const { data: template } = await apiResponse.json()
        hasAutoLoadedTemplateLoaded.current = true;

        onTemplateClick(template);
        selectableShapeScaleFactorList.forEach((scale) => {
          const numaricalPreset = parseFloat(size?.replace("inches", "").slice(1, -2) || "0");
          if (scale.name !== BUTTON_SIZE_MAPPER[numaricalPreset]) return;
          localStorage.setItem("canvas_size", JSON.stringify(scale));
          setSelectedShapeScaleFactor(scale);
        })

        setIsTemplateReferID(true);
        params.delete("size");
        params.delete("templateId");
        history.replaceState(null, "", location.pathname + (params.toString() ? `?${params}` : ""));
      }
      catch (err) {
        console.error("Failed to load template from URL param:", err);
        setCanvasSelectorPopUp(true);
      }
    }
    if (!!templateId) onLoadTemplateById();
    else if (!hasAutoLoadedTemplateLoaded.current) {
      hasAutoLoadedTemplateLoaded.current = true;
      setCanvasSelectorPopUp(true);
    }

    // const template = templates.find(t => t._id === templateId);
    // if (template) {
    //   onTemplateClick(template);
    //   params.delete("templateId");
    //   history.replaceState(null, "", location.pathname + (params.toString() ? `?${params}` : ""));
    // } else if (templates.length > 0) {
    //   setCanvasSelectorPopUp(true);
    // }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onTemplateClick]);

  return (
    <aside
      className={cn(
        "bg-white lg:left-[100px] absolute transition-transform duration-500 ease-in-out lg:bottom-auto bottom-20 border-r z-[40] lg:w-[360px] w-full lg:h-full h-[22rem] flex flex-col",
        activeTool === "templates"
          ? "translate-x-0 translate-y-0"
          : "translate-y-[135%] lg:translate-y-0 lg:-translate-x-[135%]"
      )}
    >
      <ToolSidebarHeader
        title="Templates"
        description="Pick a stunning template to start designing"
      />

      {/* Search Bar */}
      <div className="p-4 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search template by name or tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      {/* Loading & Error States */}
      {loading && templates.length === 0 && (
        <div className="flex-1 flex items-center justify-center">
          <Loader className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}

      {isError && (
        <div className="flex flex-col gap-y-4 items-center justify-center flex-1">
          <AlertTriangle className="size-4 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">
            Failed to fetch templates
          </p>
        </div>
      )}

      {/* Template Grid */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          <div className="grid grid-cols-3 gap-4 p-2">
            {templates.map((template) => (
              <button
                key={template._id}
                onClick={() => onTemplateClick(template)}
                className="group relative aspect-square overflow-hidden rounded-lg border bg-muted transition-all hover:scale-105 hover:shadow-lg"
              >
                <Image
                  src={template.templateThumbnail || "/placeholder.svg"}
                  alt={template.templateName || "Template"}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                />

                {/* Premium Badge */}
                {template.selectedPlan?.toLowerCase() === "premium" && (
                  <div className="absolute top-2 right-2 z-10">
                    <div className="bg-black/70 backdrop-blur-sm rounded-full p-1.5">
                      <Crown className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                    </div>
                  </div>
                )}

                {/* Hover Overlay */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-end">
                  <p className="text-white text-xs font-medium p-3 truncate w-full">
                    {template.templateName}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Infinite Scroll Sentinel */}
          {hasNextPage && (
            <div ref={sentinelRef} className="h-20 flex items-center justify-center col-span-full">
              {isFetchingNextPage ? (
                <Loader className="h-8 w-8 animate-spin text-muted-foreground" />
              ) : (
                !searchQuery && <div className="text-sm text-muted-foreground">Scroll to load more</div>
              )}
            </div>
          )}

          {!hasNextPage && templates.length > 0 && (
            <p className="text-center text-muted-foreground text-sm py-8">
              {searchQuery ? "No more results" : "You've reached the end"}
            </p>
          )}

          {templates.length === 0 && !loading && (
            <p className="text-center text-muted-foreground py-12">
              {searchQuery ? "No templates match your search" : "No templates available"}
            </p>
          )}
        </div>
      </ScrollArea>

      <ToolSidebarClose onClick={onClose} />
    </aside >
  );
};
