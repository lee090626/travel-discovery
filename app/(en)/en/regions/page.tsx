import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/travel-ui";
import { getEnglishRegions } from "@/lib/en-travel";
import { JsonLd, listingJsonLd, pageMetadata } from "@/lib/seo";

const TITLE = "Korea by Region: Places to Visit & Festivals";
const TINTS = ["tint-pink", "tint-yellow", "tint-mint", "tint-lilac"];

function summary() {
  return "Places to visit and festivals in " + getEnglishRegions().map((region) => region.name + " (" + region.items.length + ")").join(", ") + ".";
}

export function generateMetadata(): Metadata {
  return pageMetadata(TITLE, summary(), "/regions", undefined, "en");
}

export default function EnglishRegionsPage() {
  const regions = getEnglishRegions();
  return (
    <div className="page-container listing-page">
      <JsonLd data={listingJsonLd({ name: TITLE, description: summary(), entries: regions.map((region) => ({ name: region.name, path: "/regions/" + region.slug })), crumbs: [{ name: "Regions", path: "/regions" }], locale: "en" })} />
      <Breadcrumbs items={[{ label: "Regions" }]} locale="en" />
      <header className="page-intro">
        <img className="intro-mascot" src="/images/mascot-map.webp" alt="" width={160} height={160} />
        <Heading level={1}>Explore Korea by region</Heading>
        <Text as="p">{summary()}</Text>
      </header>
      <section className="content-section last-section" aria-label="Regions">
        <div className="region-grid region-grid-large">
          {regions.map((region, index) => (
            <Link key={region.slug} className="region-card" href={"/en/regions/" + region.slug}>
              <span className={"region-card-tint " + TINTS[index % TINTS.length]} aria-hidden="true" />
              <span className="region-card-copy"><strong>{region.name}</strong><span>{region.items.length} places</span></span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
