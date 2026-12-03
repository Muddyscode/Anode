"use client";

import { useBlobUrl } from "@/lib/store/StoreProvider";

/** A small photo with blueprint corner marks, for lists. */
export function Thumb({ photoId, alt, className = "w-24" }: { photoId: string; alt: string; className?: string }) {
  const url = useBlobUrl(`photo:${photoId}`);
  return (
    <span className={`relative block aspect-[4/3] shrink-0 overflow-hidden rounded-sm bg-panel ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
      {url && <img src={url} alt={alt} className="absolute inset-0 size-full object-cover" />}
      <span aria-hidden="true" className="absolute top-1 left-1 size-2 border-t border-l border-photo-mark" />
      <span aria-hidden="true" className="absolute right-1 bottom-1 size-2 border-r border-b border-photo-mark" />
    </span>
  );
}
