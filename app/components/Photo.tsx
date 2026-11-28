const FILES: Record<string, { width: number; height: number; widths: number[] }> = {
  "/media/portrait.webp": { width: 4000, height: 2252, widths: [640, 1080, 1600, 2400, 2880] },
  "/media/seance-epaules.webp": { width: 4000, height: 2252, widths: [640, 1080, 1600, 2400, 2880] },
  "/media/seance-dos.webp": { width: 4000, height: 2252, widths: [640, 1080, 1600, 2400, 2880] },
  "/media/seance-nuque.webp": { width: 4000, height: 2252, widths: [640, 1080, 1600, 2400, 2880] },
  "/media/seance-ecoute.webp": { width: 4000, height: 2252, widths: [640, 1080, 1600, 2400, 2880] },
  "/media/seance-etirement.webp": { width: 4000, height: 2252, widths: [640, 1080, 1600, 2400, 2880] },
  "/media/ambiance-the.webp": { width: 4000, height: 2252, widths: [640, 1080, 1600, 2400, 2880] },
  "/media/cabinet-panorama.webp": { width: 4000, height: 1304, widths: [640, 1080, 1600, 2400, 2880] },
  "/media/seance-futon.webp": { width: 3378, height: 6000, widths: [640, 1080, 1600, 2400, 2880] },
  "/media/textile-cabinet.webp": { width: 1760, height: 4032, widths: [640, 1080, 1600, 1760] },
};

function srcSet(name: string, ext: "avif" | "webp", widths: number[]) {
  return widths.map((width) => `/media/${name}-${width}.${ext} ${width}w`).join(", ");
}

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
  const meta = FILES[src];
  const name = src.split("/").pop()!.replace(/\.webp$/, "");
  const fallback = meta.widths.includes(1600) ? 1600 : meta.widths[meta.widths.length - 1];
  return (
    <span className={className ? `shot ${className}` : "shot"} data-drift={drift ? "" : undefined}>
      <picture>
        <source type="image/avif" srcSet={srcSet(name, "avif", meta.widths)} sizes={sizes} />
        <img
          src={`/media/${name}-${fallback}.webp`}
          srcSet={srcSet(name, "webp", meta.widths)}
          sizes={sizes}
          alt={alt}
          width={meta.width}
          height={meta.height}
          style={{ objectPosition: position }}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
          loading={priority ? "eager" : "lazy"}
        />
      </picture>
    </span>
  );
}
