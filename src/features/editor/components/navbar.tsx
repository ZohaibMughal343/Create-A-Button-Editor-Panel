"use client";

import { CiFileOn } from "react-icons/ci";
import { useFilePicker } from "use-file-picker";
import { useMutationState } from "@tanstack/react-query";
import {
  ChevronDown,
  Download,
  Loader,
  Menu,
  Redo2,
  Undo2,
  X,
  ScanBarcode,
  EllipsisVertical,
  UserPen,
  LogIn,
  ShoppingBag,
  ImageDown,
  Image,
  FileImage,
} from "lucide-react";

import Link from "next/link";

import { UserButton } from "@/features/auth/components/user-button";

import { ActiveTool, Editor } from "@/features/editor/types";
import { Logo } from "@/features/editor/components/logo";

import { BsCloudSlash, BsCloudCheck } from "react-icons/bs";

import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useRouter } from "next/navigation";

import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState } from "react";
import "react-loading-skeleton/dist/skeleton.css";
import { useSession } from "next-auth/react";

interface NavbarProps {
  id: string;
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const Navbar = ({
  id,
  editor,
  activeTool,
  onChangeActiveTool,
}: NavbarProps) => {
  // const [newPrice, setNewPrice] = useState<number>();
  // const [sizeIndex, setSizeIndex] = useState<string>();

  const session = useSession();

  const router = useRouter();
  const data = useMutationState({
    filters: {
      mutationKey: ["project", { id }],
      exact: true,
    },
    select: (mutation) => mutation.state.status,
  });

  const currentStatus = data[data.length - 1];

  const isError = currentStatus === "error";
  const isPending = currentStatus === "pending";

  const { openFilePicker } = useFilePicker({
    accept: ".json",
    onFilesSuccessfullySelected: ({ plainFiles }: any) => {
      if (plainFiles && plainFiles.length > 0) {
        const file = plainFiles[0];
        const reader = new FileReader();
        reader.readAsText(file, "UTF-8");
        reader.onload = () => {
          editor?.loadJson(reader.result as string);
        };
      }
    },
  });

  const handleAddToCart = () => {
    // const templateId = localStorage.getItem("templateId");

    if (editor) {
      editor?.savePreview();
      // router.push(`/editor/preview?templateId=${templateId}`);
      router.push(`/editor/preview`);
    }
  };

  const noGuidelineObject = editor?.canvas.getObjects().filter((object: any) => {
    return !object.isGuideLine && !object.isSystemObject && object.type !== 'circle';
  });

  return (
    <nav className="relative w-full flex items-center p-2 lg:h-[68px] h-[65px] lg:gap-x-7 gap-x-5 border-b lg:pl-[34px]">
      <Logo />
      <div className="lg:w-full flex flex-wrap items-center gap-x-1 ms-auto lg:ms-0 z-[90]">
        <div className="hidden md:block">
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost">
                File
                <ChevronDown className="size-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-60">
              <DropdownMenuItem
                onClick={() => openFilePicker()}
                className="flex items-center gap-x-2"
              >
                <CiFileOn className="size-8" />
                <div>
                  <p>Open</p>
                  <p className="text-xs text-muted-foreground">
                    Open a JSON file
                  </p>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Separator orientation="vertical" className="mx-1" />
        {/* <Hint label="Select" side="bottom" sideOffset={10}>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onChangeActiveTool("select")}
            className={cn(activeTool === "select" && "bg-gray-100")}
          >
            <MousePointerClick className="size-4" />
          </Button>
        </Hint> */}
        <Hint label="Undo" side="bottom" sideOffset={10}>
          <Button
            disabled={!editor?.canUndo()}
            variant="ghost"
            size="icon"
            onClick={() => editor?.onUndo()}
          >
            <Undo2 className="size-4" />
          </Button>
        </Hint>
        <Hint label="Redo" side="bottom" sideOffset={10}>
          <Button
            disabled={!editor?.canRedo()}
            variant="ghost"
            size="icon"
            onClick={() => editor?.onRedo()}
          >
            <Redo2 className="size-4" />
          </Button>
        </Hint>
        <Separator orientation="vertical" className="mx-1" />
        {noGuidelineObject && noGuidelineObject?.length !== 0 &&
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost">
                <span className="lg:block hidden">Export</span>
                <Download className="size-4 lg:ml-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-60">
              <DropdownMenuItem
                className="flex items-center gap-x-2"
                onClick={() => editor?.saveJson()}
              >
                <CiFileOn className="size-8" />
                <div>
                  <p>JSON</p>
                  <p className="text-xs text-muted-foreground">
                    Save for later editing
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2"
                onClick={() => editor?.savePng()}
              >
                <FileImage className="size-8" strokeWidth={0.95} />
                <div>
                  <p>PNG</p>
                  <p className="text-xs text-muted-foreground">
                    Best for sharing on the web
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="flex items-center gap-x-2"
                onClick={() => editor?.saveJpg()}
              >
                <ImageDown className="size-8" strokeWidth={0.95} />
                <div>
                  <p>JPG</p>
                  <p className="text-xs text-muted-foreground">
                    Best for printing
                  </p>
                </div>
              </DropdownMenuItem>
              {/* <DropdownMenuItem
                className="flex items-center gap-x-2"
                onClick={() => editor?.saveSvg()}
              >
                <CiFileOn className="size-8" />
                <div>
                  <p>SVG</p>
                  <p className="text-xs text-muted-foreground">
                    Best for editing in vector software
                  </p>
                </div>
              </DropdownMenuItem> */}
            </DropdownMenuContent>
          </DropdownMenu>
        }
        <div className="md:hidden">
          <Hint label="Redo" side="bottom" sideOffset={10}>
            <Button variant="ghost" size="icon" onClick={handleAddToCart}>
              <ShoppingBag className="size-4" />
            </Button>
          </Hint>
        </div>
        {/* {isPending && (
          <div className="flex items-center gap-x-2">
            <Loader className="size-4 animate-spin text-muted-foreground" />
            <div className="text-xs text-muted-foreground">Saving...</div>
          </div>
        )}
        {!isPending && isError && (
          <div className="flex items-center gap-x-2">
            <BsCloudSlash className="size-[20px] text-muted-foreground" />
            <div className="text-xs text-muted-foreground">Failed to save</div>
          </div>
        )}
        {!isPending && !isError && (
          <div className="flex items-center gap-x-2">
            <BsCloudCheck className="size-[20px] text-muted-foreground" />
            <div className="text-xs text-muted-foreground">Saved</div>
          </div>
        )} */}
        <div className="hidden md:flex lg:ml-auto tems-center gap-x-4">
          {session.status !== "authenticated" && (
            <button
              className="px-6 py-2 rounded-lg border border-primary text-primary font-semibold 
                 text-sm md:text-base hover:bg-primary/10 transition-all duration-200 hover:scale-105"
              onClick={() => router.push("/sign-in")}
            >
              Login
            </button>
          )}
          {noGuidelineObject && noGuidelineObject?.length !== 0 && (
            <Button
              className="px-6 py-2 rounded-lg bg-primary text-white font-semibold text-sm md:text-base 
               shadow-md hover:bg-primary/90 transition-all duration-200 hover:scale-105 bg_login"
              onClick={handleAddToCart}
            >
              Buy Now
            </Button>)}
          <UserButton />
        </div>
        <div className="flex md:hidden">
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost">
                <EllipsisVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-60">
              <DropdownMenuItem
                onClick={() => openFilePicker()}
                className="flex items-center gap-x-2"
              >
                <CiFileOn className="size-8" />
                <div>
                  <p>Open</p>
                  <p className="text-xs text-muted-foreground">
                    Open a JSON file
                  </p>
                </div>
              </DropdownMenuItem>
              {session.status !== "authenticated" ? (
                <DropdownMenuItem
                  className="flex items-center gap-x-2"
                  onClick={() => router.push("/sign-in")}
                >
                  <LogIn className="size-8" />
                  <div>
                    <p>Login</p>
                  </div>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onClick={handleAddToCart}
                  className="flex items-center gap-x-2"
                >
                  <UserPen className="size-8" />
                  <div>
                    <p>Profile</p>
                  </div>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
};
