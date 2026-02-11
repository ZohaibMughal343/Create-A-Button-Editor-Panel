"use client";

import React from "react";
import { createPortal } from "react-dom";

interface DialogsPortalProps {
  ShapeDialog: React.ElementType;
  TSizeDialog: React.ElementType;
}

export const DialogsPortal = ({
  ShapeDialog,
  TSizeDialog,
}: DialogsPortalProps) => {
  const portalRoot = document.getElementById("portal-root");
  if (!portalRoot) return null;

  return createPortal(
    <>
      <ShapeDialog />
      <TSizeDialog />
    </>,
    portalRoot
  );
};
