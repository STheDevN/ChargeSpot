const sections = [
  { title: "1. Acceptance of Terms", content: "By accessing or using ChargeGo, you agree to be bound by these Terms of Service. If you do not agree, please do not use our services." },
  { title: "2. Services", content: "ChargeGo provides a platform to locate EV charging stations, book charging slots, and manage your charging activities. We act as a marketplace connecting EV drivers with commercial station operators and businesses." },
  { title: "3. User Accounts", content: "You must create an account to use certain features. You're responsible for maintaining the confidentiality of your credentials and for all activities under your account. Notify us immediately of any unauthorized access." },
  { title: "4. Bookings & Cancellations", content: "Bookings are confirmed upon receipt of payment. Free cancellation is available up to 30 minutes before the booking time. Late cancellations may incur a fee. No-shows will be charged the full booking amount." },
  { title: "5. Payments", content: "All prices are displayed in INR and include applicable taxes. We accept major credit cards and digital wallets. Refunds are processed within 5-10 business days to the original payment method." },
  { title: "6. ChargeGo Partner Program", content: "Commercial partners listing their chargers are responsible for maintaining equipment safety. ChargeGo is not liable for equipment malfunctions at partner locations. Partners must accurately represent their charger specifications." },
  { title: "7. User Conduct", content: "You agree not to misuse the platform, post false reviews, tamper with charging equipment, or engage in any activity that disrupts the service or harms other users." },
  { title: "8. Limitation of Liability", content: "ChargeGo is not liable for charger malfunctions, power outages, vehicle damage during charging, or losses resulting from inaccurate station information. Our liability is limited to the amount paid for the specific service." },
  { title: "9. Changes to Terms", content: "We reserve the right to modify these terms at any time. Material changes will be communicated via email or in-app notification. Continued use constitutes acceptance of updated terms." },
];

const TermsOfService = () => (
  <div className="py-16">
    <div className="container max-w-3xl">
      <h1 className="text-4xl font-bold text-foreground mb-2">Terms of Service</h1>
      <p className="text-sm text-muted-foreground mb-12">Last updated: February 17, 2026</p>

      <div className="space-y-8">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="text-xl font-semibold text-foreground mb-3">{s.title}</h2>
            <p className="text-muted-foreground leading-relaxed">{s.content}</p>
          </section>
        ))}
      </div>
    </div>
  </div>
);

export default TermsOfService;
