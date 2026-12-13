import FeaturesWithPanel from "@/components/ui/features-with-panel";
import { XUMI_FEATURES, XUMI_GALLERY } from "@/data/productCatalog";

const items = XUMI_FEATURES.map((title, index) => ({
  title,
  content: XUMI_GALLERY[index],
  alt: `XUMI — ${title}`,
}));

export default function FeaturesSection() {
  return (
    <FeaturesWithPanel items={items}>
      <p className="mt-6 px-4 font-body text-sm text-muted-foreground">
        XUMI also brings focus sessions, a clock, little games, and RoboLink Messaging to your desk.
      </p>
    </FeaturesWithPanel>
  );
}
