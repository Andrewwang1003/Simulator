import Hero from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import ProjectBreakdown from "@/components/landing/ProjectBreakdown";
import SimulationCatalog from "@/components/landing/SimulationCatalog";
import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow, Section, SplitHeading } from "@/components/ui/layout";

export default function Home() {
  return (
    <>
      <Hero />
      <ProjectBreakdown />
      <HowItWorks />

      <Section id="simulations">
        <div className="mb-12 max-w-3xl">
          <Eyebrow>Simulations</Eyebrow>
          <SplitHeading lead="Pick a system and start tuning." rest="Each one runs live in the page, with presets to start from." />
        </div>
        <SimulationCatalog />
      </Section>

      <Section tone="ink" className="py-16 md:py-20">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <SplitHeading
            lead={<span className="text-white">Ready to tune your first loop?</span>}
            rest={<span className="text-white/60">Start from a preset and see how far you can push it.</span>}
            className="max-w-2xl"
          />
          <ButtonLink href="/simulations/pid-arm" variant="inverse" size="lg" arrow className="w-full md:w-auto">
            Run the simulation
          </ButtonLink>
        </div>
      </Section>
    </>
  );
}
