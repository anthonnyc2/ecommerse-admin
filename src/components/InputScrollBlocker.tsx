"use client";

import { useEffect } from "react";

/**
 * Global component to prevent the default behavior where mouse scrolling
 * changes the value of a focused number input.
 */
export default function InputScrollBlocker() {
  useEffect(() => {
    const handleWheel = () => {
      // If the focused element is a number input, prevent the scroll from changing its value
      if (
        document.activeElement instanceof HTMLInputElement &&
        document.activeElement.type === "number"
      ) {
        // Blurring is the most reliable way to stop the value change in all browsers
        document.activeElement.blur();
      }
    };

    // Add listener to the window
    window.addEventListener("wheel", handleWheel, { passive: false });
    
    return () => {
      window.removeEventListener("wheel", handleWheel);
    };
  }, []);

  return null;
}
