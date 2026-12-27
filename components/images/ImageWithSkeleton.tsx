import { useState } from "react";
import Skeleton from "@mui/material/Skeleton";
import { CRYPTO_ASSET_LOGO_PLACEHOLDER, resolveCryptoAssetImageSrc } from "@/utils/asset-image-src";

type ImageWithSkeletonProps = {
  src: string | null | undefined;
  alt: string;
  width: number;
  height: number;
  className?: string;
  /** Eager-load an above-the-fold logo (maps to native `loading="eager"`). */
  priority?: boolean;
};

/**
 * A token or network logo with a placeholder while it loads or when it is broken. It is a plain
 * `<img>` because `next/image` throws for hosts that are not configured, and token logos can come
 * from any host.
 */
const ImageWithSkeleton = ({
  src,
  alt,
  width,
  height,
  className = "",
  priority = false,
}: ImageWithSkeletonProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [errored, setErrored] = useState(false);
  const resolvedSrc = errored ? CRYPTO_ASSET_LOGO_PLACEHOLDER : resolveCryptoAssetImageSrc(src);

  return (
    <div className="relative" style={{ width, height }}>
      {isLoading && (
        <Skeleton
          className="rounded-full"
          variant="rectangular"
          width={width}
          height={height}
          animation="wave"
          sx={{ bgcolor: "grey.900", position: "absolute", top: 0, left: 0 }}
        />
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedSrc}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={className}
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setIsLoading(false);
          setErrored(true);
        }}
        style={{
          width,
          height,
          objectFit: "contain",
          opacity: isLoading ? 0 : 1,
          transition: "opacity 0.15s ease-in-out",
        }}
      />
    </div>
  );
};

export default ImageWithSkeleton;
