import { StationEditor } from "@/components/Operations";
import { useState, useMemo } from "react";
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
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import {
  Loader2,
  Zap,
  Eye,
  EyeOff,
  Trash2,
  Search,
  X,
  MapPin,
  Filter,
  BarChart3,
} from "lucide-react";
import { format } from "date-fns";

const ALL_VALUE = "__all__";

export const AdminStations = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedState, setSelectedState] = useState(ALL_VALUE);
  const [selectedDistrict, setSelectedDistrict] = useState(ALL_VALUE);
  const [selectedTaluka, setSelectedTaluka] = useState(ALL_VALUE);
  const [selectedAccess, setSelectedAccess] = useState(ALL_VALUE);

  // Fetch all stations with EVSE count
  const { data: stations, isLoading } = useQuery({
    queryKey: ["admin-all-stations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stations")
        .select("*, evses(id)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((s) => ({
        ...s,
        evse_count: Array.isArray(s.evses) ? s.evses.length : 0,
      }));
    },
  });

  // Derive unique filter options from data
  const filterOptions = useMemo(() => {
    if (!stations) return { states: [], districts: [], talukas: [] };

    const states = [
      ...new Set(stations.map((s) => s.state).filter(Boolean)),
    ].sort();

    const filteredByState =
      selectedState !== ALL_VALUE
        ? stations.filter((s) => s.state === selectedState)
        : stations;

    const districts = [
      ...new Set(filteredByState.map((s) => s.district).filter(Boolean)),
    ].sort();

    const filteredByDistrict =
      selectedDistrict !== ALL_VALUE
        ? filteredByState.filter((s) => s.district === selectedDistrict)
        : filteredByState;

    const talukas = [
      ...new Set(filteredByDistrict.map((s) => s.taluka).filter(Boolean)),
    ].sort();

    return { states, districts, talukas };
  }, [stations, selectedState, selectedDistrict]);

  // Apply all filters
  const filteredStations = useMemo(() => {
    if (!stations) return [];
    return stations.filter((s) => {
      if (selectedState !== ALL_VALUE && s.state !== selectedState)
        return false;
      if (selectedDistrict !== ALL_VALUE && s.district !== selectedDistrict)
        return false;
      if (selectedTaluka !== ALL_VALUE && s.taluka !== selectedTaluka)
        return false;
      if (selectedAccess !== ALL_VALUE && s.access_type !== selectedAccess)
        return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const searchable =
          `${s.name} ${s.address} ${s.city} ${s.state} ${s.district || ""} ${s.taluka || ""}`.toLowerCase();
        if (!searchable.includes(q)) return false;
      }
      return true;
    });
  }, [
    stations,
    selectedState,
    selectedDistrict,
    selectedTaluka,
    selectedAccess,
    searchQuery,
  ]);

  // Summary stats
  const stats = useMemo(() => {
    const list = filteredStations || [];
    return {
      total: list.length,
      published: list.filter((s) => s.is_published).length,
      unpublished: list.filter((s) => !s.is_published).length,
      active: list.filter((s) => s.is_active).length,
    };
  }, [filteredStations]);

  // Toggle publish
  const togglePublish = useMutation({
    mutationFn: async ({
      id,
      is_published,
    }: {
      id: string;
      is_published: boolean;
    }) => {
      const { error } = await supabase
        .from("stations")
        .update({ is_published })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["admin-all-stations"] });
      toast({
        title: vars.is_published ? "Station published" : "Station unpublished",
      });
    },
    onError: (err: Error) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  // Toggle active
  const toggleActive = useMutation({
    mutationFn: async ({
      id,
      is_active,
    }: {
      id: string;
      is_active: boolean;
    }) => {
      const { error } = await supabase
        .from("stations")
        .update({ is_active })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-all-stations"] });
      toast({ title: "Station status updated" });
    },
    onError: (err: Error) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  // Delete station
  const deleteStation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("stations")
        .delete()
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-all-stations"] });
      toast({ title: "Station deleted" });
    },
    onError: (err: Error) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const clearFilters = () => {
    setSelectedState(ALL_VALUE);
    setSelectedDistrict(ALL_VALUE);
    setSelectedTaluka(ALL_VALUE);
    setSelectedAccess(ALL_VALUE);
    setSearchQuery("");
  };

  const hasActiveFilters =
    selectedState !== ALL_VALUE ||
    selectedDistrict !== ALL_VALUE ||
    selectedTaluka !== ALL_VALUE ||
    selectedAccess !== ALL_VALUE ||
    searchQuery;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Stations Management
          </h1>
          <StationEditor />
          <p className="text-muted-foreground mt-1">
            Manage all charging stations across the network.
          </p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="py-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <BarChart3 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.total}</p>
              <p className="text-xs text-muted-foreground">Total Stations</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <Eye className="h-5 w-5 text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.published}</p>
              <p className="text-xs text-muted-foreground">Published</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <EyeOff className="h-5 w-5 text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.unpublished}</p>
              <p className="text-xs text-muted-foreground">Unpublished</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Zap className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.active}</p>
              <p className="text-xs text-muted-foreground">Active</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">
              Filter Stations
            </span>
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto text-xs h-7"
                onClick={clearFilters}
              >
                <X className="h-3 w-3 mr-1" /> Clear All
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Search */}
            <div className="relative lg:col-span-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search stations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* State */}
            <Select
              value={selectedState}
              onValueChange={(v) => {
                setSelectedState(v);
                setSelectedDistrict(ALL_VALUE);
                setSelectedTaluka(ALL_VALUE);
              }}
            >
              <SelectTrigger>
                <MapPin className="h-4 w-4 mr-2 text-muted-foreground shrink-0" />
                <SelectValue placeholder="All States" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>All States</SelectItem>
                {filterOptions.states.map((state: string) => (
                  <SelectItem key={state} value={state}>
                    {state}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* District */}
            <Select
              value={selectedDistrict}
              onValueChange={(v) => {
                setSelectedDistrict(v);
                setSelectedTaluka(ALL_VALUE);
              }}
              disabled={
                selectedState === ALL_VALUE ||
                filterOptions.districts.length === 0
              }
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    selectedState === ALL_VALUE
                      ? "Select State first"
                      : filterOptions.districts.length === 0
                        ? "No districts"
                        : "All Districts"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>All Districts</SelectItem>
                {filterOptions.districts.map((d: string) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Taluka */}
            <Select
              value={selectedTaluka}
              onValueChange={setSelectedTaluka}
              disabled={
                selectedDistrict === ALL_VALUE ||
                filterOptions.talukas.length === 0
              }
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    selectedDistrict === ALL_VALUE
                      ? "Select District first"
                      : filterOptions.talukas.length === 0
                        ? "No talukas"
                        : "All Talukas"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>All Talukas</SelectItem>
                {filterOptions.talukas.map((t: string) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Access Type */}
            <Select value={selectedAccess} onValueChange={setSelectedAccess}>
              <SelectTrigger>
                <SelectValue placeholder="All Access" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>All Access Types</SelectItem>
                <SelectItem value="public">Public</SelectItem>
                <SelectItem value="private">Private</SelectItem>
                <SelectItem value="restricted">Restricted</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Stations Table */}
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Station</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Access</TableHead>
              <TableHead>EVSEs</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                </TableCell>
              </TableRow>
            ) : filteredStations.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-32 text-center text-muted-foreground"
                >
                  {hasActiveFilters
                    ? "No stations match your filters."
                    : "No stations found in the database."}
                </TableCell>
              </TableRow>
            ) : (
              filteredStations.map((station) => (
                <TableRow key={station.id}>
                  {/* Station Name */}
                  <TableCell>
                    <div className="font-semibold">{station.name}</div>
                    <StationEditor station={station} />
                    <div
                      className="text-xs text-muted-foreground truncate max-w-[200px]"
                      title={station.address}
                    >
                      {station.address}
                    </div>
                  </TableCell>

                  {/* Location Hierarchy */}
                  <TableCell>
                    <div className="text-sm">
                      {station.city}
                      {station.state ? `, ${station.state}` : ""}
                    </div>
                    {(station.district || station.taluka) && (
                      <div className="text-xs text-muted-foreground">
                        {[station.district, station.taluka]
                          .filter(Boolean)
                          .join(" → ")}
                      </div>
                    )}
                  </TableCell>

                  {/* Access Type */}
                  <TableCell>
                    <Badge variant="outline" className="capitalize text-xs">
                      {station.access_type}
                    </Badge>
                  </TableCell>

                  {/* EVSE Count */}
                  <TableCell>
                    <span className="font-medium">{station.evse_count}</span>
                    <span className="text-xs text-muted-foreground ml-1">
                      EVSEs
                    </span>
                  </TableCell>

                  {/* Status */}
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Badge
                        variant={station.is_published ? "default" : "secondary"}
                        className="text-[10px] w-fit"
                      >
                        {station.is_published ? "Published" : "Unpublished"}
                      </Badge>
                      {!station.is_active && (
                        <Badge
                          variant="destructive"
                          className="text-[10px] w-fit"
                        >
                          Inactive
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  {/* Created */}
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(station.created_at), "MMM d, yyyy")}
                  </TableCell>

                  {/* Actions */}
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={toggleActive.isPending}
                        onClick={() =>
                          toggleActive.mutate({
                            id: station.id,
                            is_active: !station.is_active,
                          })
                        }
                      >
                        {station.is_active ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        size="sm"
                        variant={station.is_published ? "outline" : "default"}
                        className="text-xs h-8"
                        title={station.is_published ? "Unpublish" : "Publish"}
                        onClick={() =>
                          togglePublish.mutate({
                            id: station.id,
                            is_published: !station.is_published,
                          })
                        }
                      >
                        {station.is_published ? (
                          <>
                            <EyeOff className="h-3 w-3 mr-1" /> Unpublish
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3 mr-1" /> Publish
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-xs h-8 text-destructive hover:text-destructive"
                        title="Delete station"
                        onClick={() => {
                          if (
                            confirm(
                              `Delete "${station.name}"? This cannot be undone.`,
                            )
                          ) {
                            deleteStation.mutate(station.id);
                          }
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Footer count */}
      {!isLoading && filteredStations.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          Showing {filteredStations.length} of {stations?.length || 0} stations
        </p>
      )}
    </div>
  );
};

export default AdminStations;
