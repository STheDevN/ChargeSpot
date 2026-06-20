const sections = [
  { title: "Information We Collect", content: "We collect information you provide directly (name, email, payment info), usage data (charging history, search queries), and device/location data when you enable location services. We use cookies for analytics and session management." },
  { title: "How We Use Your Information", content: "Your data helps us provide and improve our services: finding stations, processing bookings, sending notifications, personalizing recommendations, and customer support. We never sell your personal data to third parties." },
  { title: "Data Sharing", content: "We share data only with: station operators (to fulfill bookings), payment processors (for transactions), and service providers who help us operate. All partners are bound by strict data protection agreements." },
  { title: "Data Security", content: "We use industry-standard encryption (TLS 1.3) for all data transmission, encrypt stored data at rest, and conduct regular security audits. Payment data is handled by PCI-DSS compliant processors." },
  { title: "Your Rights", content: "You can access, correct, or delete your data at any time through your account settings. You can opt out of marketing communications and request a copy of your data. EU users have additional rights under GDPR." },
  { title: "Location Data", content: "When enabled, we use your location to find nearby stations. Location data is processed in real-time and not permanently stored. You can disable location access through your device settings at any time." },
  { title: "Updates to This Policy", content: "We may update this policy periodically. We'll notify you of significant changes via email or in-app notification. Continued use after changes constitutes acceptance." },
];

const PrivacyPolicy = () => (
  <div className="py-16">
    <div className="container max-w-3xl">
      <h1 className="text-4xl font-bold text-foreground mb-2">Privacy Policy</h1>
      <p className="text-sm text-muted-foreground mb-12">Last updated: February 17, 2026</p>

      <div className="space-y-8">
        {sections.map((s, i) => (
          <section key={i}>
            <h2 className="text-xl font-semibold text-foreground mb-3">{s.title}</h2>
            <p className="text-muted-foreground leading-relaxed">{s.content}</p>
          </section>
        ))}
      </div>
    </div>
  </div>
);

export default PrivacyPolicy;
