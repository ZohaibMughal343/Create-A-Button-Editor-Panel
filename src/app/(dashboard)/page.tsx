"use client";
import React from "react";
import { useConfirm } from "@/hooks/use-confirm";
import { Editor } from "@/features/editor/components/editor";
import { DialogsPortal } from "@/features/editor/confirmation-portal";

export default function EditorPage() {
  const data = {
    id: "ef2cde80-df97-4b0c-b9c4-91efae72af53",
    name: "Test",
    json: "",
    userId: "ef2cde80-df97-4b0c-b9c4-91efae72af53",
    height: 1200,
    width: 900,
    thumbnailUrl: null,
    isTemplate: null,
    isPro: null,
    createdAt: "2024-11-26T04:58:53.031Z",
    updatedAt: "2024-11-27T05:25:05.526Z",
  };

  const [ReplaceFreeProjectDialog, confirmReplaceFreeProject] = useConfirm(
    "Are you sure?",
    "You are about to replace the current project with this template."
  );

  const [ReplacePaidProjectDialog, confirmReplacePaidProject] = useConfirm(
    "Are you sure?",
    "You are about to  replace the current project with this paid template."
  );

  const [ShapeChangeConfirmationDialog, shapeChangeConfirm] = useConfirm(
    "Canvas Shape Change Confirmation",
    "Do you really want to proceed with this canvas change because your previous design will be lost?"
  );

  const [TSizeChangeConfirmationDialog, tSizeChangeConfirm] = useConfirm(
    "Button Size Change Confirmation",
    "Do you really want to proceed with this button size change?"
  );

  return (
    <>
      <Editor
        initialData={data}
        confirmReplaceFreeProject={confirmReplaceFreeProject}
        confirmReplacePaidProject={confirmReplacePaidProject}
        shapeChangeConfirm={shapeChangeConfirm}
        tSizeChangeConfirm={tSizeChangeConfirm}
      />
      <DialogsPortal
        ShapeDialog={ReplaceFreeProjectDialog}
        TSizeDialog={ReplacePaidProjectDialog}
      />
      <DialogsPortal
        ShapeDialog={ShapeChangeConfirmationDialog}
        TSizeDialog={TSizeChangeConfirmationDialog}
      />
    </>
  );
}
