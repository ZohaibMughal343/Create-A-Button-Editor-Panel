"use client";

import { useEffect, useRef } from "react";
import { driver, Driver } from "driver.js";
// @ts-ignore - No types available for driver.js
import "driver.js/dist/driver.css";
import { markTourAsSeen, shouldShowTour } from "../utils/editorTourGuide";

const TOUR_STEPS = [
  { element: '#sidebar-item-design', popover: { title: '🎨 Design', description: 'Set your canvas background color or image to establish the base of your design.' } },
  { element: '#sidebar-item-image', popover: { title: '🖼️ Image', description: 'Upload your own photos or artwork and place them anywhere on the canvas.' } },
  { element: '#sidebar-item-text', popover: { title: '✏️ Text', description: 'Add headlines, labels, or custom messages — choose your font, size, and style.' } },
  { element: '#sidebar-item-elements', popover: { title: '⭐ Elements', description: 'Browse a library of shapes, icons, and stickers to decorate your design.' } },
  { element: '#sidebar-item-draw', popover: { title: '✍️ Draw', description: 'Sketch freehand directly on the canvas using your mouse or touch.' } },
  { element: '#toolbar-button-shape', popover: { title: '🔵 Canvas Shape', description: 'Switch between circle, square, or triangle to match the shape of your product.' } },
  { element: '#toolbar-button-sizes', popover: { title: '📐 Canvas Size', description: 'Choose the size of your product — this ensures your design prints at the right dimensions.' } },
  { element: '#boundary-face-line', popover: { title: '⭕ Safe Zone', description: 'Keep important artwork inside this boundary — anything outside may be trimmed during production.' } },
];

export const useEditorTourGuide = (isTourGuideTriggerable: boolean) => {
  const driverRef = useRef<Driver | null>(null);
  const isFirstVisit = useRef(shouldShowTour()); // computed once, stable

  useEffect(() => {
    driverRef.current = driver({ showProgress: true, steps: TOUR_STEPS });
    return () => { driverRef.current?.destroy(); driverRef.current = null; };
  }, []);

  useEffect(() => {
    if (isTourGuideTriggerable && isFirstVisit.current && driverRef.current) {
      markTourAsSeen();          // mark before driving — prevents re-trigger on remount
      const timeout = setTimeout(() => driverRef.current?.drive(), 300);
      return () => clearTimeout(timeout);
    }
  }, [isTourGuideTriggerable]);
};