import type { Metadata } from "next";
import SimulationCatalog from "@/components/landing/SimulationCatalog";
import { Eyebrow, Section, SplitHeading } from "@/components/ui/layout";

export const metadata: Metadata = { title: "Simulations" };

export default function SimulationsPage() {
  return (
    <Section>
      <div className="mb-12 max-w-3xl">
        <Eyebrow>Simulations</Eyebrow>
        <SplitHeading as="h1" lead="Every simulation in the lab." rest="Pick one to open it and start experimenting." />
      </div>
      <SimulationCatalog />
    </Section>
  );
}
