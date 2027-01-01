import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Users,
  FileText,
  Zap,
  Network,
  AlertTriangle,
  Building,
} from "lucide-react";

export const AdminDashboard = () => {
  const { data: stats, error } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [users, hostApps, enterpriseApps, stations, pendingReports] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true }),
          supabase
            .from("host_applications")
            .select("id", { count: "exact", head: true }),
          supabase
            .from("enterprise_onboarding_requests")
            .select("id", { count: "exact", head: true }),
          supabase
            .from("stations")
            .select("id", { count: "exact", head: true })
            .eq("is_active", true)
            .eq("is_published", true),
          supabase
            .from("station_reports")
            .select("id", { count: "exact", head: true })
            .eq("status", "open"),
        ]);

      // Pending counts
      const pendingHostRes = await supabase
        .from("host_applications")
        .select("id", { count: "exact", head: true })
        .in("status", ["submitted", "under_review"]);

      const pendingEnterpriseRes = await supabase
        .from("enterprise_onboarding_requests")
        .select("id", { count: "exact", head: true })
        .in("status", ["submitted", "technical_review"]);

      for (const response of [
        users,
        hostApps,
        enterpriseApps,
        stations,
        pendingReports,
        pendingHostRes,
        pendingEnterpriseRes,
      ])
        if (response.error) throw response.error;
      return {
        users: users.count || 0,
        hostApplications: hostApps.count || 0,
        enterpriseApplications: enterpriseApps.count || 0,
        stations: stations.count || 0,
        pendingReports: pendingReports.count || 0,
        pendingHost: pendingHostRes.count || 0,
        pendingEnterprise: pendingEnterpriseRes.count || 0,
      };
    },
  });

  if (error) return <p role="alert">{error.message}</p>;
  const cards = [
    {
      title: "Total Users",
      value: stats?.users ?? "-",
      icon: Users,
      color: "text-blue-500",
    },
    {
      title: "Host Applications",
      value: stats?.hostApplications ?? "-",
      icon: FileText,
      subtitle: stats?.pendingHost ? `${stats.pendingHost} pending` : undefined,
      color: "text-emerald-500",
    },
    {
      title: "Enterprise Requests",
      value: stats?.enterpriseApplications ?? "-",
      icon: Network,
      subtitle: stats?.pendingEnterprise
        ? `${stats.pendingEnterprise} pending`
        : undefined,
      color: "text-violet-500",
    },
    {
      title: "Live Stations",
      value: stats?.stations ?? "-",
      icon: Zap,
      color: "text-amber-500",
    },
    {
      title: "Open Reports",
      value: stats?.pendingReports ?? "-",
      icon: AlertTriangle,
      color: "text-red-500",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          Platform overview and key metrics.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((card) => (
          <Card key={card.title} className="relative overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {card.title}
              </CardTitle>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              {card.subtitle && (
                <p className="text-xs text-muted-foreground mt-1">
                  {card.subtitle}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
