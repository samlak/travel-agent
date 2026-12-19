"use client";

import { Compass } from "lucide-react";

export function BrandMark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dims =
    size === "sm"
      ? "h-6 w-6 rounded-md"
      : size === "lg"
        ? "h-9 w-9 rounded-xl"
        : "h-7 w-7 rounded-lg";
  const iconDims =
    size === "sm" ? "h-3.5 w-3.5" : size === "lg" ? "h-5 w-5" : "h-4 w-4";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-[#14335A] text-white shadow-xs ${dims}`}
      aria-hidden="true"
    >
      <Compass className={iconDims} strokeWidth={2.2} />
    </span>
  );
}
