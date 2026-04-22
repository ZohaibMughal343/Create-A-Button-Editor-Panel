import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface SidebarItemProps
  extends ComponentProps<typeof Button> {
  icon: LucideIcon;
  label: string;
  isActive?: boolean;
}

export const SidebarItem = ({
  icon: Icon,
  label,
  isActive,
  onClick,
  ...props
}: SidebarItemProps) => {
  return (
    <Button
      variant="ghost"
      onClick={onClick}
      className={cn(
        "lg:w-full lg:h-full w-52 h-20 lg:aspect-video p-3 py-4 flex flex-col rounded-none",
        isActive && "bg-muted text-primary"
      )}
      {...props}
    >
      <Icon className="size-5 stroke-2 shrink-0" />
      <span className="mt-2 text-xs">{label}</span>
    </Button>
  );
};