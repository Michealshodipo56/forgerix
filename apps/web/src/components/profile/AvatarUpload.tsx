"use client";

import React, { useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";

import { Avatar } from "@/components/foundation/Avatar";
import { Button } from "@/components/foundation/Button";

import styles from "./AvatarUpload.module.css";

interface AvatarUploadProps {
  name: string;
  avatarUrl?: string | null;
  onUpload: (file: File) => Promise<void>;
  onRemove?: () => Promise<void>;
  disabled?: boolean;
}

export function AvatarUpload({
  name,
  avatarUrl,
  onUpload,
  onRemove,
  disabled = false,
}: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const handleSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      await onUpload(file);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleRemove = async () => {
    if (!onRemove) return;
    setUploading(true);
    try {
      await onRemove();
      setPreview(null);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <Avatar name={name} src={preview || avatarUrl} size="xl" />

      <div className={styles.actions}>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={styles.hiddenInput}
          onChange={handleSelect}
          disabled={disabled || uploading}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
        >
          <Camera size={16} />
          {uploading ? "Uploading..." : "Change photo"}
        </Button>
        {(avatarUrl || preview) && onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled || uploading}
            onClick={handleRemove}
          >
            <Trash2 size={16} />
            Remove
          </Button>
        )}
      </div>

      <p className={styles.hint}>JPEG, PNG, or WebP. Max 2MB.</p>
    </div>
  );
}
