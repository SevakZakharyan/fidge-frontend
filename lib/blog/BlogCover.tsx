import Image from "next/image";

/** The cover image of a post, or a gradient when it has none. */
export function BlogCover({
  cover,
  coverGradient,
  alt,
  className = "",
  priority = false,
}: {
  cover?: string;
  coverGradient: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  if (cover) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <Image
          src={cover}
          alt={alt}
          fill
          sizes="(max-width: 1024px) 100vw, 1024px"
          className="object-cover object-center"
          style={{ objectFit: "cover", objectPosition: "center" }}
          priority={priority}
        />
      </div>
    );
  }

  return <div className={`bg-gradient-to-br ${coverGradient} ${className}`} />;
}
