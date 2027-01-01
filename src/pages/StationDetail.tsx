import { osmDetail } from "@/lib/catalog";
import { detail } from "@/lib/catalog";
import { SlotEstimate, StationActions } from "@/components/Operations";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Star,
  MapPin,
  Clock,
  Zap,
  ExternalLink,
  AlertTriangle,
  MessageSquare,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/contexts/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  type ChargingStation,
  type EVSE,
  type Connector,
} from "@/types/station";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import StationMap from "@/components/StationMap";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

const statusColors: Record<string, string> = {
  available: "bg-primary text-primary-foreground",
  occupied: "bg-accent text-accent-foreground",
  charging: "bg-blue-500 text-white",
  offline: "bg-destructive text-destructive-foreground",
  faulted: "bg-destructive text-destructive-foreground",
  unknown: "bg-muted text-muted-foreground",
};

// Map the deep nested DB structure to our UI interface
import { displayAddress, mapStation } from "@/lib/stations";

const StationDetail = () => {
  const { id } = useParams();
  const external =
    /^osm-(node|way|relation)-[0-9]+$/.test(id || "") ||
    /^ocm-\d+$/.test(id || "");
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    data: station,
    isLoading,
    error: loadError,
  } = useQuery({
    queryKey: ["station-detail", id],
    refetchInterval: external ? false : 60000,
    queryFn: async () => {
      if (id.startsWith("osm-")) return osmDetail(id);
      if (external) return detail(id);
      const { data, error } = await supabase
        .from("stations")
        .select(
          `
          *,
          station_reviews(rating), evses (
            *,
            connectors (*)
          )
        `,
        )
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return data ? mapStation(data) : null;
    },
    enabled:
      !!id &&
      (external || /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)),
  });

  // Reviews query
  const {
    data: reviews,
    error: reviewError,
    refetch: refetchReviews,
  } = useQuery({
    queryKey: ["station-reviews", station?.id],
    queryFn: async () => {
      if (!station?.id) return [];
      const { data, error } = await supabase
        .from("station_reviews")
        .select(
          `
          id,
          rating,
          review_text,
          created_at
        `,
        )
        .eq("station_id", station?.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!station?.id && !external,
  });

  const avgRating = reviews?.length
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(
        1,
      )
    : "Unrated";
  const reviewCount = reviews?.length || 0;

  if (isLoading)
    return (
      <div className="container py-20 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
      </div>
    );
  if (!station)
    return (
      <div className="container py-20 text-center">
        <h2 className="text-2xl font-bold">
          {loadError
            ? "Station could not be loaded"
            : external
              ? "External listing unavailable"
              : "Station not found"}
        </h2>
      </div>
    );

  return (
    <div className="py-8">
      <div className="container max-w-4xl mx-auto">
        <Button variant="ghost" size="sm" asChild className="mb-6">
          <Link to="/stations">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Link>
        </Button>

        <div className="space-y-8">
          {external && (
            <aside className="rounded-2xl border p-5 bg-muted/30 space-y-2">
              <span className="text-xs font-semibold tracking-widest uppercase text-primary">
                Directory listing
              </span>
              <h2 className="text-xl font-semibold">
                {station.network || station.country}
              </h2>
              <p>
                {station.accessLabel} ·{" "}
                {station.operational || "Operating status unknown"}{" "}
                {station.checked && " · Last verified " + station.checked}
              </p>
              <p className="text-sm text-muted-foreground">
                Availability is unconfirmed. Check access and pricing before
                departure.
              </p>
              <a
                className="underline text-sm"
                href={station.sourceUrl}
                target="_blank"
                rel="noreferrer"
              >
                {id.startsWith("osm-") ? "OpenStreetMap" : "Open Charge Map"} ·{" "}
                {station.provider || "View source"} ↗
              </a>
            </aside>
          )}
          <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h1 className="text-3xl font-bold text-foreground">
                {station.name}
              </h1>
              {!external && <ReportIssueDialog stationId={station.id} />}
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-3 text-muted-foreground text-sm">
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {displayAddress(station)}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {station.openHours}
              </span>
              <span className="flex items-center gap-1 text-foreground font-medium">
                <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                {avgRating}{" "}
                <span className="text-muted-foreground font-normal">
                  ({reviewCount} reviews)
                </span>
              </span>
            </div>

            <div className="flex gap-2 mt-6">
              <Button variant="outline" asChild>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-4 w-4 mr-2" /> Open in Google Maps
                </a>
              </Button>
            </div>
          </div>

          {user && (
            <StationActions key={station.id} station={station} uid={user.id} />
          )}
          <div className="rounded-xl overflow-hidden border border-border h-[400px]">
            <StationMap
              key={station.id}
              stations={[station]}
              navigateTo={station}
              singleStation
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Charging Units (EVSEs)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {station.evses && station.evses.length > 0 ? (
                  station.evses.map((evse) => (
                    <div
                      key={evse.id}
                      className="p-5 rounded-lg border border-border bg-card"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="font-semibold text-lg">
                            {evse.display_name ||
                              `EVSE ${evse.external_evse_id || evse.id.slice(0, 6)}`}
                          </h4>
                          <div className="text-sm text-muted-foreground flex gap-3 mt-1">
                            {evse.floor_level && (
                              <span>Level: {evse.floor_level}</span>
                            )}
                            {evse.parking_bay_label && (
                              <span>Bay: {evse.parking_bay_label}</span>
                            )}
                          </div>
                        </div>
                        <Badge
                          className={
                            statusColors[evse.status] || statusColors.unknown
                          }
                          variant="outline"
                        >
                          {evse.status}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {evse.connectors &&
                          evse.connectors.map((conn) => (
                            <div
                              key={conn.id}
                              className="flex items-center justify-between p-3 rounded-md bg-muted/50 border border-border"
                            >
                              <div className="flex items-center gap-3">
                                <Zap
                                  className={`h-5 w-5 ${conn.status === "available" ? "text-primary" : "text-muted-foreground"}`}
                                />
                                <div>
                                  <div className="font-medium text-sm">
                                    {conn.quantity > 1
                                      ? conn.quantity + " × "
                                      : ""}
                                    {conn.connector_type}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {conn.power_kw
                                      ? conn.power_kw + " kW"
                                      : "Power unknown"}{" "}
                                    {conn.current_type}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <Badge
                                  variant="secondary"
                                  className="text-[10px] uppercase mb-1 block w-fit ml-auto"
                                >
                                  {conn.status}
                                </Badge>
                                {!external && <SlotEstimate port={conn.id} />}
                                {conn.pricing_display && (
                                  <span className="text-xs font-medium">
                                    {conn.pricing_display}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground">
                    No charging units found for this station.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {station.amenities && station.amenities.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Amenities</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {station.amenities.map((a) => (
                    <Badge
                      key={a}
                      variant="secondary"
                      className="text-sm py-1.5 px-3"
                    >
                      {a}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Reviews Section */}
          <div className="space-y-4 pt-6 border-t mt-8">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">Reviews</h3>
              {user && !external && (
                <WriteReviewDialog
                  stationId={station.id}
                  onReviewed={refetchReviews}
                />
              )}
            </div>
            {external ? (
              <p>External listing · Reviews unavailable</p>
            ) : reviewError ? (
              <p role="alert">Could not load reviews</p>
            ) : reviews?.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No reviews yet. Be the first to review!
              </p>
            ) : (
              <div className="space-y-4">
                {reviews?.map((r) => (
                  <div key={r.id} className="p-4 rounded-lg bg-muted/30 border">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs uppercase">
                          {"D"}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{"Driver"}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(r.created_at), "MMM d, yyyy")}
                          </p>
                        </div>
                      </div>
                      <div className="flex text-amber-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${i < r.rating ? "fill-amber-500" : "fill-muted text-muted"}`}
                          />
                        ))}
                      </div>
                    </div>
                    {r.review_text && (
                      <p className="text-sm text-foreground/80 mt-2">
                        {r.review_text}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const ReportIssueDialog = ({ stationId }: { stationId: string }) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [issueType, setIssueType] = useState("");
  const [desc, setDesc] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!stationId) return null;

  const handleSubmit = async () => {
    if (!user) {
      toast({ title: "Login required", variant: "destructive" });
      return;
    }
    if (!issueType) {
      toast({ title: "Select issue type", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      await supabase
        .from("station_reports")
        .insert({
          station_id: stationId,
          user_id: user.id,
          issue_type:
            issueType as import("@/integrations/supabase/types").Database["public"]["Enums"]["report_issue_type"],
          description: desc,
        })
        .throwOnError();
      toast({
        title: "Report Submitted",
        description: "Our team will look into this.",
      });
      setOpen(false);
    } catch (cause) {
      const e = cause instanceof Error ? cause : new Error(String(cause));
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="text-destructive hover:text-destructive"
        >
          <AlertTriangle className="w-4 h-4 mr-1" /> Report Issue
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report an Issue</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Issue Type</Label>
            <Select value={issueType} onValueChange={setIssueType}>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="offline">
                  Charger Offline / Network Error
                </SelectItem>
                <SelectItem value="damaged">Physical Damage</SelectItem>
                <SelectItem value="occupied">Blocked by Non-EV</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Additional Details (Optional)</Label>
            <Textarea
              placeholder="Describe the issue..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>
          <Button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full"
          >
            {submitting ? "Submitting..." : "Submit Report"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const WriteReviewDialog = ({
  stationId,
  onReviewed,
}: {
  stationId: string;
  onReviewed: () => void;
}) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!user) return;
    setSubmitting(true);
    try {
      await supabase
        .from("station_reviews")
        .upsert(
          {
            station_id: stationId,
            user_id: user.id,
            rating,
            review_text: text,
          },
          { onConflict: "station_id,user_id" },
        )
        .select()
        .single()
        .throwOnError();
      toast({ title: "Review Submitted" });
      onReviewed();
      setOpen(false);
    } catch (cause) {
      const e = cause instanceof Error ? cause : new Error(String(cause));
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <MessageSquare className="w-4 h-4 mr-1" /> Write a Review
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rate this Station</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <button key={i} onClick={() => setRating(i)}>
                <Star
                  className={`w-8 h-8 ${i <= rating ? "fill-amber-500 text-amber-500" : "fill-muted text-muted"}`}
                />
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <Label>Review (Optional)</Label>
            <Textarea
              placeholder="How was your charging experience?"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <Button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full"
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StationDetail;
