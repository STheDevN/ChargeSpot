import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  MapPin,
  Battery,
  Zap,
  Shield,
  Search,
  Building,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import StationCard from "@/components/StationCard";
import StationMap from "@/components/StationMap";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { type ChargingStation } from "@/types/station";
import { area, merge, osmArea } from "@/lib/catalog";

// Map a DB station to the ChargingStation shape used by cards/map
import { mapStation } from "@/lib/stations";

const features = [
  {
    icon: MapPin,
    title: "Find Nearby Stations",
    description:
      "Locate charging stations near you with our interactive map and smart search.",
  },
  {
    icon: Zap,
    title: "Real-Time Availability",
    description:
      "See recent connector reports where operators provide status updates.",
  },
  {
    icon: Battery,
    title: "Book & Charge",
    description:
      "Reserve your slot in advance and charge worry-free on your schedule.",
  },
  {
    icon: Shield,
    title: "ChargeGo Partner Program",
    description:
      "Share your home charger with EV drivers or find affordable private charging nearby.",
  },
];

const Index = () => {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const { data: popularStations = [] } = useQuery({
    queryKey: ["popular-stations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stations")
        .select(`*, station_reviews(rating), evses (*, connectors (*))`)
        .eq("is_active", true)
        .eq("is_published", true)
        .eq("access_type", "public")
        .limit(6);

      const dbStations = error ? [] : (data || []).map(mapStation);

      // If we don't have enough DB stations, fetch external ones to fill the map
      if (dbStations.length < 6) {
        const external = merge(
          await area([18.39, 73.65, 18.7, 74.08]).catch(() => []),
          await osmArea([18.39, 73.65, 18.7, 74.08]).catch(() => []),
        );
        return merge(
          dbStations,
          external.filter((s) => s.access_type === "public" && s.is_active),
        ).slice(0, 6);
      }

      return dbStations;
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/stations?q=${encodeURIComponent(search)}`);
  };

  return (
    <div className="bg-background">
      {/* New Hero Section */}
      <section className="relative min-h-[90vh] flex items-center pt-20 pb-16 overflow-hidden">
        <div className="container relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8 animate-fade-up">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-sm border border-border bg-card text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                EV Infrastructure, Reimagined
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-foreground leading-[1.1]">
                Find reliable charging.
                <br />
                <span className="text-muted-foreground">
                  Turn your property into the next charging stop.
                </span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-lg leading-relaxed">
                Discover verified stations, plan smarter stops, and onboard new
                charging locations through one platform.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button
                  size="lg"
                  className="h-12 px-8 bg-primary text-primary-foreground hover:bg-primary/90"
                  asChild
                >
                  <Link to="/stations">Find Charging</Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 px-8"
                  asChild
                >
                  <Link to="/partner">List Your Property</Link>
                </Button>
              </div>
            </div>
            {/* Hero Visual Mockup */}
            <div className="relative h-[600px] hidden lg:block">
              {/* Map Mockup */}
              <div className="absolute inset-0 rounded-xl overflow-hidden border border-border bg-card shadow-2xl">
                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80')] opacity-20 mix-blend-luminosity bg-cover bg-center" />
                {/* Floating Card */}
                <div className="absolute bottom-6 left-6 right-6 p-4 rounded-lg bg-background/90 backdrop-blur-md border border-border shadow-lg">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-medium">City Center Fast Charge</h3>
                      <p className="text-sm text-muted-foreground">
                        0.8 miles away
                      </p>
                    </div>
                    <div className="bg-primary/20 text-primary text-xs px-2 py-1 rounded-sm">
                      Available
                    </div>
                  </div>
                  <div className="flex gap-4 text-sm">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Zap className="w-4 h-4 text-primary" /> 150kW
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Battery className="w-4 h-4" /> CCS2
                    </div>
                  </div>
                </div>
                {/* Small Host Card */}
                <div className="absolute top-6 right-6 p-3 rounded-lg bg-card border border-border shadow-lg w-48">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    <span className="text-xs font-medium text-muted-foreground">
                      New Site Review
                    </span>
                  </div>
                  <p className="text-sm font-medium">Highway Hotel A</p>
                  <p className="text-xs text-muted-foreground">
                    Utility approved
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 bg-ev-surface">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight">
              Everything You Need to Go Electric
            </h2>
            <p className="text-muted-foreground mt-4 text-lg">
              Whether you're driving an EV, managing a commercial property, or
              looking to share your home charger, our platform connects the dots
              seamlessly.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="glass rounded-2xl p-8 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 transition-all duration-300">
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <MapPin className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-4">
                Find & Navigate to Stations
              </h3>
              <p className="text-muted-foreground leading-relaxed mb-8">
                Locate the nearest fast-charging stations on an interactive map.
                Filter by connector type, charging speed, and check the latest
                reported availability.
              </p>
              <Button
                variant="link"
                className="p-0 h-auto font-semibold text-primary hover:text-primary/80"
                asChild
              >
                <Link to="/stations">
                  Explore the map <ArrowRight className="ml-1 w-4 h-4" />
                </Link>
              </Button>
            </div>

            {/* Feature 2 */}
            <div className="glass rounded-2xl p-8 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 transition-all duration-300 border-primary/20 relative overflow-hidden">
              <div className="absolute -top-4 -right-4 p-4 opacity-[0.03] pointer-events-none">
                <Building className="w-40 h-40" />
              </div>
              <div className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center mb-6 relative z-10 shadow-lg shadow-primary/20">
                <Zap className="h-7 w-7 text-primary-foreground" />
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-4 relative z-10">
                Start Your Own Station
              </h3>
              <p className="text-muted-foreground leading-relaxed mb-8 relative z-10">
                Turn your commercial property, hotel, or land into a profitable
                EV charging hub. We provide end-to-end guidance from preliminary
                site feasibility checks to installation and subsidy assessment.
              </p>
              <Button
                variant="link"
                className="p-0 h-auto font-semibold text-primary hover:text-primary/80 relative z-10"
                asChild
              >
                <Link to="/build">
                  Check site suitability <ArrowRight className="ml-1 w-4 h-4" />
                </Link>
              </Button>
            </div>

            {/* Feature 3 */}
            <div className="glass rounded-2xl p-8 hover:shadow-xl hover:shadow-primary/5 hover:-translate-y-1 transition-all duration-300">
              <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <Shield className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-4">
                Join the Partner Program
              </h3>
              <p className="text-muted-foreground leading-relaxed mb-8">
                Already have a charger? Join our peer-to-peer network to
                monetize your home or private charger. Share your charging slot
                with verified drivers, set your own pricing, and earn passively.
              </p>
              <Button
                variant="link"
                className="p-0 h-auto font-semibold text-primary hover:text-primary/80"
                asChild
              >
                <Link to="/signup">
                  Become a partner <ArrowRight className="ml-1 w-4 h-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Stations & Map Preview */}
      <section className="py-20">
        <div className="container">
          <div className="flex flex-col md:flex-row items-center justify-between mb-10 gap-4">
            <div>
              <h2 className="text-3xl font-bold text-foreground">
                Explore Local Chargers
              </h2>
              <p className="text-muted-foreground mt-1">
                Explore listed stations. Check access before departure.
              </p>
            </div>
            <Button variant="default" asChild>
              <Link to="/stations" className="flex items-center gap-1">
                Open Full Map <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </div>

          <div className="grid lg:grid-cols-3 gap-6 mb-8">
            <div className="lg:col-span-2 h-[400px] rounded-2xl overflow-hidden border border-border shadow-md">
              <StationMap stations={popularStations} />
            </div>
            <div className="flex flex-col gap-4">
              <h3 className="font-semibold text-lg text-foreground px-1">
                Top Rated Near You
              </h3>
              {popularStations.slice(0, 3).map((station) => (
                <div
                  key={station.id}
                  className="transform hover:-translate-y-1 transition-transform"
                >
                  <StationCard station={station} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-ev-surface">
        <div className="container">
          <div className="glass rounded-2xl p-10 md:p-16 text-center glow-green max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Ready to Go Electric?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
              Join thousands of EV owners who use ChargeGo to find, book, and
              charge smarter every day.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button size="lg" asChild>
                <Link to="/stations">Find a Station</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/partner">Become a Partner</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;
