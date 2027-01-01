import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase as db } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
export default function AdminSettings() {
  const cache = useQueryClient();
  const { data, error } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () =>
      Promise.all([
        db.from("settings").select().maybeSingle().throwOnError(),
        db
          .from("inquiries")
          .select()
          .order("created_at", { ascending: false })
          .throwOnError(),
        db
          .from("audit_log")
          .select()
          .order("created_at", { ascending: false })
          .limit(50)
          .throwOnError(),
      ]),
  });
  const save = useMutation({
    mutationFn: async (d: FormData) => {
      await db
        .from("settings")
        .upsert({
          id: 1,
          platform: String(d.get("platform")),
          support: String(d.get("support")),
        })
        .select()
        .single()
        .throwOnError();
    },
    onSuccess: () => {
      cache.invalidateQueries();
      toast({ title: "Settings saved" });
    },
  });
  if (!data) return <p>{error?.message || "Loading…"}</p>;
  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">Contact settings</h1>
      <form
        className="space-y-3 max-w-lg"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(new FormData(e.currentTarget));
        }}
      >
        <label>
          Platform name
          <Input
            name="platform"
            required
            defaultValue={data[0].data?.platform}
          />
        </label>
        <label>
          Support email
          <Input
            name="support"
            type="email"
            required
            defaultValue={data[0].data?.support}
          />
        </label>
        <Button disabled={save.isPending}>Save changes</Button>
        {save.error?.message}
      </form>
      <h2 className="font-bold">Customer inquiries</h2>
      {data[1].data.map((m) => (
        <article key={m.id} className="border rounded-lg p-4 break-words">
          <strong>{m.subject}</strong> · {m.name} ({m.email})<p>{m.message}</p>
        </article>
      ))}
      <h2 className="font-bold">Latest changes</h2>
      {data[2].data.map((a) => (
        <p className="text-sm break-words" key={a.id}>
          {new Date(a.created_at).toLocaleString()} · {a.actor} · {a.operation}{" "}
          {a.entity} {JSON.stringify(a.details)}
        </p>
      ))}
    </section>
  );
}
