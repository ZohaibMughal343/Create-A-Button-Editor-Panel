import { ActiveTool, Editor, FILL_COLOR, VECTOR_OBJECT_TYPES } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { ColorPicker } from "@/features/editor/components/color-picker";

import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

interface FillColorSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const FillColorSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: FillColorSidebarProps) => {
  const value = editor?.getActiveFillColor() || FILL_COLOR;

  const onClose = () => {
    onChangeActiveTool("select");
  };

  const onFillColorChange = (value: string) => {
    const activeObject = editor?.selectedObjects[0];
    if (!activeObject) return;

    if (
      activeObject.type === "group" &&
      editor?.currentlyEditingPathIndex !== null
    ) {
      const group = activeObject as fabric.Group;
      const colorGroups: Record<string, fabric.Object[]> = {};

      group._objects.forEach((path) => {
        if (typeof path.fill === "string") {
          if (path.fill === editor.currentlyEditingPathIndex) {
            if (editor.currentlyEditingPathIndex in colorGroups && Array.isArray(colorGroups[editor.currentlyEditingPathIndex])) {
              colorGroups[editor.currentlyEditingPathIndex].push(path);
            } else {
              colorGroups[editor.currentlyEditingPathIndex] = [path]
            }
          }
        }
      });

      colorGroups[Object.keys(colorGroups)[0]]?.forEach((path) => {
        const isFillableShape = VECTOR_OBJECT_TYPES.includes(path?.type || "");

        if (!!isFillableShape) {
          path.set("fill", value);
          editor?.setCurrentlyEditingPathIndex(value)
          editor?.canvas?.renderAll();
        }
      })

    } else {
      editor?.changeFillColor(value);
    }
  };

  return (
    <aside
      className={cn(
        "bg-white lg:left-[100px] absolute lg:bottom-auto bottom-20 border-r z-[80] lg:w-[360px] w-full lg:h-full h-80 flex flex-col",
        activeTool === "fill" ? "visible" : "hidden"
      )}
    >
      <ToolSidebarHeader
        title="Fill color"
        description="Add fill color to your element"
      />
      <ScrollArea>
        <div className="p-4 space-y-6">
          <ColorPicker value={value} onChange={onFillColorChange} />
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
