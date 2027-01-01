import { Clapperboard } from "lucide-react";

interface BrandLogoProps {
  iconSize?: number;
}

export default function BrandLogo({ iconSize = 27 }: BrandLogoProps) {
  return (
    <>
      <Clapperboard aria-hidden="true" className="brand-mark" size={iconSize} strokeWidth={2.5} />
      <span className="brand-name">
        <b>THE</b> MOVIES <strong>CLUB</strong>
      </span>
    </>
  );
}