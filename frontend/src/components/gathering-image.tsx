import Image from "next/image";
import { gatheringImage } from "@/lib/images";
import { Gathering } from "@/lib/types";
import { cn } from "@/lib/utils";

export function GatheringImage({
  gathering,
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
      <span aria-hidden="true" className={cn("absolute inset-0 block overflow-hidden", className)}>
        <Image
          src="/images/approved/approved-dinner-vauxhall.jpg"
          alt=""
          fill
          sizes={sizes}
          className="object-cover"
        />
      </span>
    );
  }
  return (
    <span className={cn("absolute inset-0 block overflow-hidden", className)}>
      <Image
        src={image.src}
        alt={image.alt}
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover"
      />
      <span className="absolute bottom-1.5 left-1.5 max-w-[85%] truncate rounded bg-white/85 px-1.5 py-0.5 text-[10px] font-medium text-ink backdrop-blur-sm">
        {image.credit}
      </span>
    </span>
  );
}
