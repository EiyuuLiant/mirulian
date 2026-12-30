"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type AvatarSize = "sm" | "md" | "lg" | "xl";

const SIZE_CONFIG: Record<
  AvatarSize,
  { px: number; container: string; text: string }
> = {
  sm: { px: 32, container: "size-8", text: "text-xs" },
  md: { px: 40, container: "size-10", text: "text-sm" },
  lg: { px: 56, container: "size-14", text: "text-xl" },
  xl: { px: 72, container: "size-[72px]", text: "text-2xl" },
};

function getSafeHttpsUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("https://")) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function UserAvatar({
  avatarUrl,
  displayName,
  username,
  size = "md",
  className,
}: {
  avatarUrl?: string | null;
  displayName?: string | null;
  username?: string | null;
  size?: AvatarSize;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const validHttpsUrl = getSafeHttpsUrl(avatarUrl);
  const canShowImage = Boolean(validHttpsUrl && failedSrc !== validHttpsUrl);

  const label = displayName?.trim() || username?.trim() || "Mirulian";
  const initial = label.charAt(0).toUpperCase() || "M";
  const { px, container, text } = SIZE_CONFIG[size];

  if (canShowImage && validHttpsUrl) {
    return (
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border/70",
          container,
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={validHttpsUrl}
          alt={`Foto profil ${label}`}
          width={px}
          height={px}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(validHttpsUrl)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={`Avatar inisial ${label}`}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold text-primary ring-1 ring-primary/25 select-none",
        container,
        text,
        className,
      )}
    >
      {initial}
    </div>
  );
}
