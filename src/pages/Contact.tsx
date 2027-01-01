import { useState } from "react";
import { Mail, Phone, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
const Contact = () => {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: async () =>
      (await supabase.from("settings").select().maybeSingle().throwOnError())
        .data,
  });
  const [busy, setBusy] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const { error } = await supabase.from("inquiries").insert(form);
    setBusy(false);
    if (error)
      return toast({
        title: "Message could not be saved",
        description: error.message,
        variant: "destructive",
      });
    toast({
      title: "Message sent!",
      description: "Your inquiry was recorded.",
    });
    setForm({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <div className="py-16">
      <div className="container max-w-4xl">
        <h1 className="text-4xl font-bold text-foreground mb-4">Contact Us</h1>
        <p className="text-lg text-muted-foreground mb-12">
          Have a question or feedback? We'd love to hear from you.
        </p>

        {settings && (
          <p className="mb-4">
            {settings.platform} · {settings.support}
          </p>
        )}
        <form
          onSubmit={handleSubmit}
          className="glass rounded-xl p-8 space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              placeholder="Your Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              type="email"
              placeholder="Your Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <Input
            placeholder="Subject"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            required
          />
          <Textarea
            placeholder="Your message..."
            rows={5}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            required
          />
          <Button disabled={busy} type="submit">
            Send Message
          </Button>
        </form>
      </div>
    </div>
  );
};

export default Contact;
