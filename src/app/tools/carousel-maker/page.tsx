import { generateToolMetadata } from "@/lib/metadata";
import CarouselMaker from "@/components/CarouselMaker";
import ToolSeoContent from "@/components/tool-seo/tool-seo-content";

export const metadata = generateToolMetadata("/tools/carousel-maker");

export default function CarouselMakerPage() {
  return (
    <>
      <CarouselMaker />
      <ToolSeoContent slug="carousel-maker" />
    </>
  );
}
