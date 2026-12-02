"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

type SafeImageProps = {
  src?: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
};

/**
 * Ảnh có fallback: nếu không có src hoặc ảnh lỗi thì chỉ hiển thị khung trống.
 * Phần tử cha cần có `relative` và kích thước (ví dụ aspect-[4/3]).
 */
export function SafeImage({ src, alt, className, sizes, priority }: SafeImageProps) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className="absolute inset-0 bg-surface-muted" aria-hidden="true" />;
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} onError={() => setFailed(true)} className={cn("object-contain", className)} />;
}
