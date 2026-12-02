import { HeroSection } from "@/sections/HeroSection";
import { HomeLatestSections } from "@/sections/HomeLatestSections";
import { ServiceCategories } from "@/sections/ServiceCategories";
import { CTASection } from "@/sections/CTASection";

export default function Home() {
  return (
    <div className="flex flex-col" suppressHydrationWarning>
      <HeroSection />
      <HomeLatestSections />
      <ServiceCategories />
      <CTASection />
    </div>
  );
}
