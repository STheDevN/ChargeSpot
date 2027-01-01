import { DocumentLink } from "@/components/Operations";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/hooks/use-toast";
import {
  Loader2,
  Check,
  X,
  Eye,
  Building,
  Network,
  Map as MapIcon,
  List,
} from "lucide-react";
import { format } from "date-fns";
import AdminApplicationMap from "@/components/admin/AdminApplicationMap";

export const HostApplicationsQueue = () => {
  const queryClient = useQueryClient();

  const { data: hostApps, isLoading: loadingHostApps } = useQuery({
    queryKey: ["admin-host-applications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("host_applications")
        .select("*")
        .neq("status", "draft")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: enterpriseApps, isLoading: loadingEnterpriseApps } = useQuery({
    queryKey: ["admin-enterprise-applications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enterprise_onboarding_requests")
        .select("*")
        .neq("status", "draft")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const updateHostStatus = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: "approved" | "rejected";
    }) => {
      const reason =
        status === "rejected" ? prompt("Reason to share with applicant") : null;
      if (status === "rejected" && !reason?.trim())
        throw Error("A reason is required");
      const { error } = await supabase
        .from("host_applications")
        .update({ status, review_notes: reason })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
    },
    onError: (err) =>
      toast({
        title: "Update failed",
        description: err.message,
        variant: "destructive",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-host-applications"] });
      toast({ title: "Status updated" });
    },
  });

  const updateEnterpriseStatus = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: "approved" | "rejected";
    }) => {
      const reason =
        status === "rejected" ? prompt("Reason to share with applicant") : null;
      if (status === "rejected" && !reason?.trim())
        throw Error("A reason is required");
      const { error } = await supabase
        .from("enterprise_onboarding_requests")
        .update({ status, review_notes: reason })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
    },
    onError: (err) =>
      toast({
        title: "Update failed",
        description: err.message,
        variant: "destructive",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin-enterprise-applications"],
      });
      toast({ title: "Status updated" });
    },
  });

  const [viewMode, setViewMode] = useState<"list" | "map">("list");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Partner Applications
          </h1>
          <p className="text-muted-foreground mt-1">
            Review and manage onboarding requests.
          </p>
        </div>
        <div className="flex rounded-lg border border-border overflow-hidden bg-card">
          <Button
            variant={viewMode === "list" ? "default" : "ghost"}
            size="sm"
            className="rounded-none px-4"
            onClick={() => setViewMode("list")}
          >
            <List className="h-4 w-4 mr-2" /> List
          </Button>
          <Button
            variant={viewMode === "map" ? "default" : "ghost"}
            size="sm"
            className="rounded-none px-4"
            onClick={() => setViewMode("map")}
          >
            <MapIcon className="h-4 w-4 mr-2" /> Map Verification
          </Button>
        </div>
      </div>

      {viewMode === "map" ? (
        <div className="mt-4">
          <AdminApplicationMap
            locations={[
              ...(hostApps || []).map((app) => {
                const latMatch = app.notes?.match(/Lat:\s*([0-9.-]+)/);
                const lngMatch = app.notes?.match(/Lng:\s*([0-9.-]+)/);
                return {
                  id: app.id,
                  lat:
                    ("latitude" in app ? Number(app.latitude ?? NaN) : NaN) ||
                    (latMatch ? Number(latMatch[1]) : NaN),
                  lng:
                    ("longitude" in app ? Number(app.longitude ?? NaN) : NaN) ||
                    (lngMatch ? Number(lngMatch[1]) : NaN),
                  title: app.site_name || "Host Application",
                  subtitle: `${app.city}, ${app.state} - ${app.property_type}`,
                  status: app.status,
                };
              }),
              ...(enterpriseApps || []).map((app) => {
                const latMatch = app.notes?.match(/Lat:\s*([0-9.-]+)/);
                const lngMatch = app.notes?.match(/Lng:\s*([0-9.-]+)/);
                return {
                  id: app.id,
                  lat:
                    ("latitude" in app ? Number(app.latitude ?? NaN) : NaN) ||
                    (latMatch ? Number(latMatch[1]) : NaN),
                  lng:
                    ("longitude" in app ? Number(app.longitude ?? NaN) : NaN) ||
                    (lngMatch ? Number(lngMatch[1]) : NaN),
                  title: app.organization_name,
                  subtitle: `${app.site_count || 0} Sites, ${app.charger_count || 0} Chargers`,
                  status: app.status,
                };
              }),
            ]}
          />
        </div>
      ) : (
        <Tabs defaultValue="host" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="host" className="flex items-center gap-2">
              <Building className="w-4 h-4" /> ChargeGo Build
              {hostApps?.filter((a) => a.status === "submitted").length ? (
                <Badge
                  variant="destructive"
                  className="ml-1 px-1.5 py-0.5 text-[10px]"
                >
                  {hostApps.filter((a) => a.status === "submitted").length}
                </Badge>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="enterprise" className="flex items-center gap-2">
              <Network className="w-4 h-4" /> Enterprise Networks
              {enterpriseApps?.filter((a) => a.status === "submitted")
                .length ? (
                <Badge
                  variant="destructive"
                  className="ml-1 px-1.5 py-0.5 text-[10px]"
                >
                  {
                    enterpriseApps.filter((a) => a.status === "submitted")
                      .length
                  }
                </Badge>
              ) : null}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="host" className="space-y-4">
            <div className="rounded-md border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Property Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingHostApps ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                      </TableCell>
                    </TableRow>
                  ) : !hostApps?.length ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-24 text-center text-muted-foreground"
                      >
                        No applications found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    hostApps.map((app) => (
                      <TableRow key={app.id}>
                        <TableCell className="font-medium">
                          {format(new Date(app.created_at), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold">
                            {app.site_name || "Host Application"}
                          </div>
                          <p>Feasibility {app.feasibility_score ?? "—"}/100</p>
                          {app.document_path && (
                            <DocumentLink path={app.document_path} />
                          )}
                          <div className="text-xs text-muted-foreground">
                            {app.city}, {app.state}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="capitalize">{app.property_type}</div>
                          {app.notes && (
                            <div
                              className="text-[10px] text-muted-foreground mt-1 max-w-[200px] truncate"
                              title={app.notes}
                            >
                              {app.notes}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              app.status === "approved"
                                ? "default"
                                : app.status === "rejected"
                                  ? "destructive"
                                  : app.status === "under_review"
                                    ? "secondary"
                                    : "outline"
                            }
                            className="capitalize"
                          >
                            {app.status.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {app.status !== "approved" &&
                              app.status !== "rejected" && (
                                <>
                                  <Button
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                    title="Approve"
                                    onClick={() =>
                                      updateHostStatus.mutate({
                                        id: app.id,
                                        status: "approved",
                                      })
                                    }
                                  >
                                    <Check className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    title="Reject"
                                    onClick={() =>
                                      updateHostStatus.mutate({
                                        id: app.id,
                                        status: "rejected",
                                      })
                                    }
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="enterprise" className="space-y-4">
            <div className="rounded-md border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingEnterpriseApps ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                      </TableCell>
                    </TableRow>
                  ) : !enterpriseApps?.length ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-24 text-center text-muted-foreground"
                      >
                        No applications found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    enterpriseApps.map((app) => (
                      <TableRow key={app.id}>
                        <TableCell className="font-medium">
                          {format(new Date(app.created_at), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold">
                            {app.organization_name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {app.contact_name}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {app.site_count || 0} Sites
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {app.charger_count || 0} Chargers
                          </div>
                          {app.notes && (
                            <div
                              className="text-[10px] text-muted-foreground mt-1 max-w-[200px] truncate"
                              title={app.notes}
                            >
                              {app.notes}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              app.status === "approved"
                                ? "default"
                                : app.status === "rejected"
                                  ? "destructive"
                                  : app.status === "technical_review"
                                    ? "secondary"
                                    : "outline"
                            }
                            className="capitalize"
                          >
                            {app.status.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {app.status !== "approved" &&
                              app.status !== "rejected" && (
                                <>
                                  <Button
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                    title="Approve"
                                    onClick={() =>
                                      updateEnterpriseStatus.mutate({
                                        id: app.id,
                                        status: "approved",
                                      })
                                    }
                                  >
                                    <Check className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    title="Reject"
                                    onClick={() =>
                                      updateEnterpriseStatus.mutate({
                                        id: app.id,
                                        status: "rejected",
                                      })
                                    }
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};

export default HostApplicationsQueue;
