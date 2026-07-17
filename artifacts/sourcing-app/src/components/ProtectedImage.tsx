/**
 * ProtectedImage
 *
 * Renders an image stored behind the authenticated /api/storage/objects/* route.
 * Since the API only accepts Authorization: Bearer <token> — not cookies — a
 * plain <img src="..."> will always 401. This component fetches via authedFetch,
 * converts the response to a blob URL, and passes that to the underlying <img>.
 *
 * Usage:
 *   <ProtectedImage
 *     objectPath="/objects/uploads/uuid"   ← from DB
 *     alt="Product photo"
 *     className="w-full h-full object-cover"
 *     onBlobReady={(blobUrl) => setLightboxSrc(blobUrl)}  ← optional
 *   />
 */

import { useEffect, useState } from "react";
import { authedFetch } from "@/lib/authed-fetch";
import { ImageIcon } from "lucide-react";

interface Props {
  /** Raw objectPath from the database, e.g. "/objects/uploads/<uuid>" */
  objectPath: string;
  alt?: string;
  className?: string;
  /** Called with the blob URL once the image has loaded — useful for lightboxes */
  onBlobReady?: (blobUrl: string) => void;
  onClick?: (blobUrl: string) => void;
}

export function ProtectedImage({
  objectPath,
  alt = "",
  className,
  onBlobReady,
  onClick,
}: Props) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const apiUrl = `/api/storage/objects/${objectPath.replace(/^\/objects\//, "")}`;

  useEffect(() => {
    let url: string | null = null;
    let cancelled = false;

    setBlobUrl(null);
    setError(false);

    authedFetch(apiUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setBlobUrl(url);
        onBlobReady?.(url);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiUrl]);

  if (error) {
    return (
      <div
        className={`flex items-center justify-center bg-muted ${className ?? ""}`}
        title="Image unavailable"
      >
        <ImageIcon className="h-4 w-4 text-muted-foreground/40" />
      </div>
    );
  }

  if (!blobUrl) {
    // Skeleton pulse while loading
    return (
      <div className={`bg-muted animate-pulse ${className ?? ""}`} />
    );
  }

  return (
    <img
      src={blobUrl}
      alt={alt}
      className={className}
      onClick={onClick ? () => onClick(blobUrl) : undefined}
      style={onClick ? { cursor: "zoom-in" } : undefined}
    />
  );
}
