import { Zap, Users, Globe, Award } from "lucide-react";

const stats = [
  { label: "Charging Stations", value: "10,000+", icon: Zap },
  { label: "Active Users", value: "500K+", icon: Users },
  { label: "Cities Covered", value: "250+", icon: Globe },
  { label: "5-Star Reviews", value: "50K+", icon: Award },
];

const About = () => (
  <div className="py-16">
    <div className="container max-w-4xl">
      <h1 className="text-4xl font-bold text-foreground mb-4">About ChargeGo</h1>
      <p className="text-lg text-muted-foreground mb-12">
        We're on a mission to make electric vehicle charging accessible, reliable, and effortless for everyone.
      </p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
        {stats.map((s) => (
          <div key={s.label} className="glass rounded-xl p-6 text-center">
            <s.icon className="h-8 w-8 text-primary mx-auto mb-3" />
            <div className="text-2xl font-bold text-foreground">{s.value}</div>
            <div className="text-sm text-muted-foreground mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Our Story</h2>
        <p className="text-muted-foreground leading-relaxed mb-4">
          Founded in 2024, ChargeGo was born from a simple frustration â€” finding a reliable EV charger shouldn't be harder than finding a gas station. Our team of EV enthusiasts and tech innovators set out to build the most comprehensive charging network platform.
        </p>
        <p className="text-muted-foreground leading-relaxed">
          Today, we connect hundreds of thousands of EV drivers with charging stations across the country, offering real-time availability, seamless booking, and transparent pricing.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-foreground mb-4">Our Values</h2>
        <div className="grid md:grid-cols-2 gap-6">
          {[
            { title: "Sustainability First", desc: "Every decision we make prioritizes environmental impact and promotes clean energy adoption." },
            { title: "User-Centric Design", desc: "We obsess over the driver experience, making charging as simple as plugging in." },
            { title: "Transparency", desc: "Real-time data, honest pricing, and genuine reviews â€” no surprises." },
            { title: "Innovation", desc: "We continuously push boundaries with smart features, AI-powered recommendations, and cutting-edge technology." },
          ].map((v) => (
            <div key={v.title} className="glass rounded-xl p-6">
              <h3 className="font-semibold text-foreground mb-2">{v.title}</h3>
              <p className="text-sm text-muted-foreground">{v.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  </div>
);

export default About;
