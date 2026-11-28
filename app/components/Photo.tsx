import Image from "next/image";

const DIMS: Record<string, { width: number; height: number }> = {
  "/media/portrait.webp": { width: 2000, height: 1126 },
  "/media/seance-epaules.webp": { width: 2000, height: 1126 },
  "/media/seance-dos.webp": { width: 2000, height: 1126 },
  "/media/seance-nuque.webp": { width: 2000, height: 1126 },
  "/media/seance-ecoute.webp": { width: 2000, height: 1126 },
  "/media/seance-etirement.webp": { width: 2000, height: 1126 },
  "/media/ambiance-the.webp": { width: 2000, height: 1126 },
  "/media/cabinet-panorama.webp": { width: 2000, height: 652 },
  "/media/seance-futon.webp": { width: 1689, height: 3000 },
  "/media/textile-cabinet.webp": { width: 880, height: 2016 },
};

type PhotoProps = {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  position?: string;
  className?: string;
  drift?: boolean;
};

export function Photo({ src, alt, sizes, priority, position = "center", className, drift }: PhotoProps) {
  const dim = DIMS[src];
  return (
    <span className={className ? `shot ${className}` : "shot"} data-drift={drift ? "" : undefined}>
      <Image
        src={src}
        alt={alt}
        width={dim.width}
        height={dim.height}
        sizes={sizes}
        quality={75}
        priority={priority}
        loading={priority ? undefined : "eager"}
        style={{ objectPosition: position }}
      />
    </span>
  );
}
