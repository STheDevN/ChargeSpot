import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  CheckCircle,
  Zap,
  LineChart,
  FileCheck,
  Phone,
  Mail,
  ArrowRight,
} from "lucide-react";
import { EnterpriseOnboardingForm } from "@/components/host-onboarding/EnterpriseOnboardingForm";

export const PartnerProgram = () => {
  const [showApplication, setShowApplication] = useState(false);
  const applicationRef = useRef<HTMLDivElement>(null);

  const scrollToApplication = () => {
    setShowApplication(true);
    setTimeout(() => {
      applicationRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  return (
    <div className="bg-background min-h-screen">
      {/* 1. Hero Block */}
      <section className="relative overflow-hidden pt-20 pb-16 md:pt-32 md:pb-24 border-b">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent -z-10" />
        <div className="container mx-auto px-4 grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold text-primary">
              For Existing CPOs & Commercial Sites
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight">
              Connect your existing chargers to the ChargeGo network
            </h1>
            <p className="text-lg text-muted-foreground max-w-[600px]">
              Already have EV chargers installed at your property? Integrate
              with the ChargeGo platform via OCPP to attract more drivers,
              manage payments, and increase utilization.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button
                size="lg"
                className="w-full sm:w-auto"
                onClick={scrollToApplication}
              >
                Onboard My Chargers
              </Button>
              <Button
                onClick={() => location.assign("/contact")}
                size="lg"
                variant="outline"
                className="w-full sm:w-auto"
              >
                Talk to an Expert
              </Button>
            </div>
          </div>

          <div className="hidden md:block relative">
            <div className="absolute inset-0 bg-primary/20 blur-[100px] rounded-full" />
            <img
              src="/plugwise_partner_hero.png"
              alt="EV Charging Station"
              className="rounded-2xl border border-border/50 shadow-2xl relative z-10 w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="border-b bg-muted/30">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center md:text-left text-sm font-medium text-muted-foreground">
            <div className="flex flex-col md:flex-row items-center gap-2">
              <CheckCircle className="h-4 w-4 text-primary" /> OCPP 1.6J
              Compatible
            </div>
            <div className="flex flex-col md:flex-row items-center gap-2">
              <Zap className="h-4 w-4 text-primary" /> Real-time status sync
            </div>
            <div className="flex flex-col md:flex-row items-center gap-2">
              <FileCheck className="h-4 w-4 text-primary" /> Automated billing
            </div>
            <div className="flex flex-col md:flex-row items-center gap-2">
              <LineChart className="h-4 w-4 text-primary" /> Dashboard analytics
            </div>
          </div>
        </div>
      </section>

      {/* Full Application Form */}
      {(showApplication || window.location.hash === "#application") && (
        <section
          id="application"
          ref={applicationRef}
          className="py-20 border-b scroll-mt-20"
        >
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold tracking-tight">
                Submit your station details
              </h2>
              <p className="text-muted-foreground mt-2">
                Provide the details below to initiate the OCPP integration
                process.
              </p>
            </div>
            <EnterpriseOnboardingForm />
          </div>
        </section>
      )}

      {!showApplication && window.location.hash !== "#application" && (
        <section className="py-20 text-center">
          <Button size="lg" onClick={scrollToApplication} className="gap-2">
            Onboard your station <ArrowRight className="h-4 w-4" />
          </Button>
        </section>
      )}

      {/* Support Block */}
      <section className="py-20 bg-primary/5">
        <div className="container mx-auto px-4 max-w-4xl text-center">
          <h2 className="text-3xl font-bold tracking-tight mb-4">
            Talk to an integration specialist
          </h2>
          <p className="text-muted-foreground mb-8">
            Get help with OCPP testing, documentation, and go-live.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              onClick={() => location.assign("/contact")}
              size="lg"
              className="w-full sm:w-auto gap-2"
            >
              <Phone className="h-4 w-4" /> Request Call
            </Button>
            <Button
              onClick={() => location.assign("/contact")}
              size="lg"
              variant="outline"
              className="w-full sm:w-auto gap-2"
            >
              <Mail className="h-4 w-4" /> Send message
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PartnerProgram;
