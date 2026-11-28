import Image from "next/image";

type PhotoProps = {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  position?: string;
};

export function Photo({ src, alt, sizes, priority, position = "center" }: PhotoProps) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      quality={75}
      style={{ objectFit: "cover", objectPosition: position }}
    />
  );
}
