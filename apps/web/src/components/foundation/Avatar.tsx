import React from "react";

import { cn } from "@/lib/utils";
import { resolveAssetUrl } from "@/lib/api/client";

import styles from "./Avatar.module.css";

type AvatarSize = "sm" | "md" | "lg" | "xl";

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  className?: string;
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  const resolved = resolveAssetUrl(src ?? null);

  return (
    <div
      className={cn(styles.avatar, styles[size], className)}
      aria-label={name}
      title={name}
    >
      {resolved ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={resolved} alt={name} className={styles.image} />
      ) : (
        <span className={styles.initials}>{initials(name) || "?"}</span>
      )}
    </div>
  );
}
