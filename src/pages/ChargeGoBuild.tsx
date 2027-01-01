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
  ShieldCheck,
  Zap,
  LineChart,
  FileCheck,
  Phone,
  Mail,
  ArrowRight,
  MapPin,
  Building,
  Info,
} from "lucide-react";
import { EligibilityChecker } from "@/components/host-onboarding/EligibilityChecker";
import { HostApplicationForm } from "@/components/host-onboarding/HostApplicationForm";

export const ChargeGoBuild = () => {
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
              Turnkey Station Solutions
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight">
              Start your own EV charging station
            </h1>
            <p className="text-lg text-muted-foreground max-w-[600px]">
              We help commercial property owners design, install, and manage
              profitable EV charging stations from scratch. Check your site's
              eligibility to get started.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Button
                size="lg"
                className="w-full sm:w-auto"
                onClick={() =>
                  document
                    .getElementById("eligibility")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Check My Site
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
              alt="EV Charging Station Setup"
              className="rounded-2xl border border-border/50 shadow-2xl relative z-10 w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="border-b bg-muted/30">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center md:text-left text-sm font-medium text-muted-foreground">
            <div className="flex flex-col md:flex-row items-center gap-2">
              <CheckCircle className="h-4 w-4 text-primary" /> Site feasibility
            </div>
            <div className="flex flex-col md:flex-row items-center gap-2">
              <Zap className="h-4 w-4 text-primary" /> Electrical assessment
            </div>
            <div className="flex flex-col md:flex-row items-center gap-2">
              <FileCheck className="h-4 w-4 text-primary" /> Document support
            </div>
            <div className="flex flex-col md:flex-row items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" /> Hardware
              procurement
            </div>
            <div className="flex flex-col md:flex-row items-center gap-2">
              <LineChart className="h-4 w-4 text-primary" /> Go-live support
            </div>
          </div>
        </div>
      </section>

      {/* Site Suitability */}
      <section className="py-20 border-b">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight">
              What makes a site suitable?
            </h2>
            <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
              A suitable EV charging site typically combines accessible
              location, parking availability, electricity readiness, and user
              convenience.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                title: "Ownership",
                icon: FileCheck,
                desc: "Clear land ownership or authorization",
              },
              {
                title: "Parking",
                icon: MapPin,
                desc: "Available parking space",
              },
              { title: "Power", icon: Zap, desc: "Access to electricity" },
              {
                title: "Location",
                icon: Building,
                desc: "Good traffic visibility or location near highways, commercial areas, or fuel stations",
              },
              {
                title: "Access",
                icon: ShieldCheck,
                desc: "Public or semi-public accessibility",
              },
              {
                title: "Amenities",
                icon: CheckCircle,
                desc: "Nearby amenities such as washroom, food, seating, or rest facilities",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-4 p-4 rounded-lg bg-card border"
              >
                <item.icon className="h-6 w-6 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Eligibility Checker */}
      <section id="eligibility" className="py-20 bg-muted/10 border-b">
        <div className="container mx-auto px-4">
          <EligibilityChecker onProceed={scrollToApplication} />
        </div>
      </section>

      {/* Full Application Form */}
      {(showApplication || window.location.hash === "#application") && (
        <section
          id="application"
          ref={applicationRef}
          className="py-20 bg-muted/10 border-b scroll-mt-20"
        >
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold tracking-tight">
                Submit your property for review
              </h2>
              <p className="text-muted-foreground mt-2">
                Provide the details below to initiate the technical review
                queue.
              </p>
            </div>
            <HostApplicationForm />
          </div>
        </section>
      )}

      {/* FAQ Block */}
      <section className="py-20 border-b">
        <div className="container mx-auto px-4 max-w-3xl">
          <h2 className="text-3xl font-bold tracking-tight text-center mb-8">
            Frequently Asked Questions
          </h2>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="item-1">
              <AccordionTrigger>
                Do I need to own the property?
              </AccordionTrigger>
              <AccordionContent>
                You should either own the property or have written
                authorization, lease rights, or documented permission to use the
                site for EV charging infrastructure.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger>
                Do I need a license to start an EV charging station?
              </AccordionTrigger>
              <AccordionContent>
                Setting up EV charging stations in India has been notified as an
                unlicensed activity. However, local permissions, land rights,
                electrical compliance, and project-specific approvals may still
                apply.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-4">
              <AccordionTrigger>
                What if I do not know my electrical capacity?
              </AccordionTrigger>
              <AccordionContent>
                You can still submit your site. A feasibility review or site
                survey can help assess electrical readiness and upgrade
                requirements.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </section>
    </div>
  );
};

export default ChargeGoBuild;
