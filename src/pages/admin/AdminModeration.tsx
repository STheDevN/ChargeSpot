import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Loader2,
  AlertTriangle,
  MessageSquare,
  Trash2,
  CheckCircle,
  Star,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";

const AdminModeration = () => {
  const {
    data: reports,
    refetch: refetchReports,
    isLoading: loadingReports,
  } = useQuery({
    queryKey: ["admin-reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("station_reports")
        .select(
          `
          *,
          stations(name)
        `,
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const {
    data: reviews,
    refetch: refetchReviews,
    isLoading: loadingReviews,
  } = useQuery({
    queryKey: ["admin-reviews"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("station_reviews")
        .select(
          `
          *,
          stations(name)
        `,
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const updateReportStatus = async (
    id: string,
    status: "resolved" | "dismissed",
  ) => {
    try {
      await supabase
        .from("station_reports")
        .update({ status })
        .eq("id", id)
        .select()
        .single()
        .throwOnError();
      toast({ title: `Report marked as ${status}` });
      refetchReports();
    } catch (cause) {
      const e = cause instanceof Error ? cause : new Error(String(cause));
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const deleteReview = async (id: string) => {
    if (!confirm("Are you sure you want to delete this review?")) return;
    try {
      await supabase
        .from("station_reviews")
        .delete()
        .eq("id", id)
        .select()
        .single()
        .throwOnError();
      toast({ title: "Review deleted" });
      refetchReviews();
    } catch (cause) {
      const e = cause instanceof Error ? cause : new Error(String(cause));
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Moderation
        </h1>
        <p className="text-muted-foreground mt-1">
          Manage user reports and reviews.
        </p>
      </div>

      <Tabs defaultValue="reports" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="reports" className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Issue Reports
            {reports?.filter((r) => r.status === "open").length ? (
              <Badge
                variant="destructive"
                className="ml-1 px-1.5 py-0.5 text-[10px]"
              >
                {reports.filter((r) => r.status === "open").length}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="reviews" className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4" /> Station Reviews
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="space-y-4">
          {loadingReports ? (
            <div className="flex justify-center p-8">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : reports?.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                No reports found.
              </CardContent>
            </Card>
          ) : (
            reports?.map((report) => (
              <Card
                key={report.id}
                className={
                  report.status === "open"
                    ? "border-l-4 border-l-amber-500"
                    : "opacity-75"
                }
              >
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Badge
                          variant={
                            report.status === "open"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {report.status.toUpperCase()}
                        </Badge>
                        <Badge variant="outline" className="capitalize">
                          {report.issue_type}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          {format(
                            new Date(report.created_at),
                            "MMM d, yyyy HH:mm",
                          )}
                        </span>
                      </div>
                      <h3 className="font-semibold text-foreground">
                        {report.stations?.name || "Unknown Station"}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Reported by: {"Driver"}
                      </p>
                      {report.description && (
                        <p className="mt-3 text-sm bg-muted/30 p-3 rounded-md border text-foreground/90">
                          {report.description}
                        </p>
                      )}
                    </div>
                    {report.status === "open" && (
                      <div className="flex sm:flex-col gap-2 shrink-0">
                        <Button
                          size="sm"
                          onClick={() =>
                            updateReportStatus(report.id, "resolved")
                          }
                        >
                          <CheckCircle className="w-4 h-4 mr-2" /> Resolve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            updateReportStatus(report.id, "dismissed")
                          }
                        >
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="reviews" className="space-y-4">
          {loadingReviews ? (
            <div className="flex justify-center p-8">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : reviews?.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                No reviews found.
              </CardContent>
            </Card>
          ) : (
            reviews?.map((review) => (
              <Card key={review.id}>
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex text-amber-500">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${i < review.rating ? "fill-amber-500" : "fill-muted text-muted"}`}
                            />
                          ))}
                        </div>
                        <span className="text-sm font-medium text-foreground">
                          {review.stations?.name || "Unknown Station"}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        By: {"Driver"} •{" "}
                        {format(new Date(review.created_at), "MMM d, yyyy")}
                      </p>
                      {review.review_text && (
                        <p className="mt-3 text-sm text-foreground/90">
                          {review.review_text}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteReview(review.id)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" /> Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminModeration;
