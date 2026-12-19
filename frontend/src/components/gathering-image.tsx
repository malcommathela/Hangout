import Image from "next/image";
import { gatheringImage } from "@/lib/images";
import { Gathering } from "@/lib/types";
import { cn } from "@/lib/utils";

export function GatheringImage({
  gathering,
  iconSize = 48,
  sizes,
  priority = false,
  className,
}: {
  gathering: Pick<Gathering, "imageAssetId">;
  iconSize?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const image = gatheringImage(gathering);
  if (!image) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-mist",
          className,
        )}
      >
        <Image src="/images/brand.svg" alt="" width={iconSize} height={iconSize} />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className={cn("absolute inset-0 block overflow-hidden", className)}>
      <Image
        src={image.src}
        alt={image.alt}
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover"
      />
    </span>
  );
}
