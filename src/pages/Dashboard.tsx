import { Trips, Billing, EditApplication } from "@/components/Operations";
import { useState } from "react";
import { useAuth } from "@/contexts/useAuth";
import { Navigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { User, Mail, FileText } from "lucide-react";
import { format } from "date-fns";

const Dashboard = () => {
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();
  const [profileForm, setProfileForm] = useState({ full_name: "", phone: "" });

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        setProfileForm({
          full_name: data.full_name || "",
          phone: data.phone || "",
        });
      }
      return data;
    },
    enabled: !!user,
  });

  const updateProfile = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: profileForm.full_name, phone: profileForm.phone })
        .eq("user_id", user!.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast({ title: "Profile updated" });
    },
  });

  const { data: hostApps } = useQuery({
    queryKey: ["host-apps", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("host_applications")
        .select("*")
        .eq("user_id", user!.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: enterpriseApps } = useQuery({
    queryKey: ["enterprise-apps", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enterprise_onboarding_requests")
        .select("*")
        .eq("user_id", user!.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  if (loading)
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="py-8">
      <div className="container max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back, {user.user_metadata?.full_name || user.email}
          </p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList>
            <TabsTrigger value="trips">Trips</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="applications">My Applications</TabsTrigger>
          </TabsList>
          <TabsContent value="trips">
            <Trips uid={user.id} />
            <Billing uid={user.id} />
          </TabsContent>

          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="h-5 w-5" /> Account Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4" /> {user.email}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateProfile.mutate();
                  }}
                  className="space-y-3 pt-2"
                >
                  <div>
                    <Label htmlFor="full_name">Full Name</Label>
                    <Input
                      id="full_name"
                      value={profileForm.full_name}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          full_name: e.target.value,
                        })
                      }
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={profileForm.phone}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          phone: e.target.value,
                        })
                      }
                      placeholder="+91 98765 43210"
                    />
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={updateProfile.isPending}
                  >
                    {updateProfile.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="applications" className="space-y-4">
            <h2 className="text-xl font-semibold mb-4">Partner Programs</h2>
            {!hostApps?.length && !enterpriseApps?.length ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-muted-foreground">
                    You haven't submitted any partner applications yet.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {hostApps?.map((app) => (
                  <Card key={app.id}>
                    <div className="px-6 pt-4">
                      <EditApplication app={app} />
                    </div>
                    <CardContent className="py-4 flex justify-between items-center">
                      <div>
                        <h4 className="font-medium">
                          {app.site_name || "ChargeGo Build Application"}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {app.city && app.state
                            ? `${app.city}, ${app.state} · `
                            : ""}
                          Submitted{" "}
                          {format(new Date(app.created_at), "MMM d, yyyy")}
                        </p>
                      </div>
                      <Badge
                        variant={
                          app.status === "approved"
                            ? "default"
                            : app.status === "rejected"
                              ? "destructive"
                              : "secondary"
                        }
                        className="capitalize"
                      >
                        {app.status?.replace("_", " ")}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
                {enterpriseApps?.map((app) => (
                  <Card key={app.id}>
                    <div className="px-6 pt-4">
                      <EditApplication app={app} />
                    </div>
                    <CardContent className="py-4 flex justify-between items-center">
                      <div>
                        <h4 className="font-medium">
                          {app.organization_name || "Enterprise Application"}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {app.contact_name ? `${app.contact_name} · ` : ""}
                          Submitted{" "}
                          {format(new Date(app.created_at), "MMM d, yyyy")}
                        </p>
                      </div>
                      <Badge
                        variant={
                          app.status === "approved" || app.status === "live"
                            ? "default"
                            : app.status === "rejected"
                              ? "destructive"
                              : "secondary"
                        }
                        className="capitalize"
                      >
                        {app.status?.replace("_", " ")}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Dashboard;
