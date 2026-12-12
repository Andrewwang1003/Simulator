import { ButtonLink } from "@/components/ui/Button";
import { BrowserFrame, Container, Eyebrow, SplitHeading } from "@/components/ui/layout";
import PidArmPreview from "@/simulations/pid-arm/Preview";

export default function Hero() {
  return (
    <section className="guides relative overflow-hidden">
      {/* Colour wash behind the product preview */}
      <div className="wash pointer-events-none absolute inset-y-0 right-0 hidden w-2/3 [mask-image:linear-gradient(to_right,transparent,black_35%)] lg:block" aria-hidden />
      <Container className="relative grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:py-28">
        <div className="animate-fade-up">
          <Eyebrow>
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs ring-1 ring-accent-line">New</span>
            Interactive control-systems lab
          </Eyebrow>
          <SplitHeading
            as="h1"
            size="hero"
            lead="See feedback control happen."
            rest="Tune a PID loop on a motor arm and watch every gain reshape the motion."
          />
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/simulations/pid-arm" size="lg" arrow className="w-full sm:w-auto">
              Run the simulation
            </ButtonLink>
            <ButtonLink href="#about" size="lg" variant="secondary" className="w-full sm:w-auto">
              What is this?
            </ButtonLink>
          </div>
          <p className="mt-6 text-sm text-muted">Runs in your browser. Nothing to install.</p>
        </div>

        <div className="animate-fade-up [animation-delay:120ms]">
          <BrowserFrame url="pid-sim / pid-arm">
            <PidArmPreview />
          </BrowserFrame>
        </div>
      </Container>
    </section>
  );
}
