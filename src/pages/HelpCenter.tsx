import { Search, Zap, CreditCard, MapPin, Settings, HelpCircle } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const categories = [
  { icon: Zap, label: "Charging", count: 12 },
  { icon: MapPin, label: "Finding Stations", count: 8 },
  { icon: CreditCard, label: "Billing", count: 10 },
  { icon: Settings, label: "Account", count: 6 },
];

const faqs = [
  { q: "How do I find a charging station near me?", a: "Use the 'Find Stations' page to search by city, address, or enable location services to find stations nearby. You can filter by charger type and sort by rating or availability." },
  { q: "How does booking work?", a: "Select a station, choose an available charger and time slot, then confirm your booking. You'll receive a confirmation with a QR code to start your charging session." },
  { q: "What charger types are available?", a: "We support Level 1 (standard outlet, 3.7 kW), Level 2 (faster home/public charging, 11-22 kW), and DC Fast Charging (rapid charging, 50-350 kW)." },
  { q: "How do I cancel a booking?", a: "Go to your dashboard, find the booking, and click 'Cancel'. Cancellations made at least 30 minutes before the slot are free of charge." },
  { q: "Can I share my home charger?", a: "Yes! Join the ChargeGo Partner Program to list your home charger and earn passive income. Drivers can book slots through the app." },
  { q: "How is pricing calculated?", a: "Charging is priced per kWh and varies by station and charger type. The price is always displayed before you start a session." },
];

const HelpCenter = () => {
  const [search, setSearch] = useState("");
  const filtered = faqs.filter((f) => f.q.toLowerCase().includes(search.toLowerCase()) || f.a.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="py-16">
      <div className="container max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">Help Center</h1>
          <p className="text-lg text-muted-foreground mb-6">Find answers to common questions</p>
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search for help..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          {categories.map((c) => (
            <div key={c.label} className="glass rounded-xl p-4 text-center cursor-pointer hover:border-primary/50 transition-colors">
              <c.icon className="h-6 w-6 text-primary mx-auto mb-2" />
              <div className="text-sm font-medium text-foreground">{c.label}</div>
              <div className="text-xs text-muted-foreground">{c.count} articles</div>
            </div>
          ))}
        </div>

        <h2 className="text-2xl font-semibold text-foreground mb-6">Frequently Asked Questions</h2>
        <Accordion type="single" collapsible className="space-y-2">
          {filtered.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="glass rounded-xl px-6">
              <AccordionTrigger className="text-sm font-medium text-foreground">{faq.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
};

export default HelpCenter;
