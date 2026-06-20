import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2, Search, Building2, MapPin, ExternalLink } from "lucide-react";
import { format } from "date-fns";

const AdminOrganizations = () => {
  const [search, setSearch] = useState("");

  const { data: orgs, isLoading } = useQuery({
    queryKey: ["admin-organizations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("operator_organizations")
        .select(`
          *,
          profiles:owner_user_id (full_name, id)
        `)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
  });

  const filteredOrgs = (orgs || []).filter((o: any) => {
    return !search || 
      (o.name?.toLowerCase().includes(search.toLowerCase()) || 
       o.contact_email?.toLowerCase().includes(search.toLowerCase()));
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Operator Organizations</h1>
        <p className="text-muted-foreground mt-1">Manage Charge Point Operators and corporate entities.</p>
      </div>

      <Card>
        <CardContent className="py-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Organization</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                </TableCell>
              </TableRow>
            ) : filteredOrgs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  No organizations found.
                </TableCell>
              </TableRow>
            ) : (
              filteredOrgs.map((org: any) => (
                <TableRow key={org.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div className="font-semibold">{org.name}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">{org.contact_email || '-'}</div>
                    <div className="text-xs text-muted-foreground">{org.contact_phone}</div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-sm">
                      <MapPin className="w-3 h-3 text-muted-foreground" />
                      {org.address ? (
                        <span className="truncate max-w-[150px]" title={org.address}>{org.address}</span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm font-medium">{org.profiles?.full_name || 'Unknown'}</div>
                    <div className="text-xs text-muted-foreground font-mono truncate max-w-[100px]" title={org.profiles?.id}>
                      {org.profiles?.id}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={org.is_verified ? "default" : "secondary"}>
                      {org.is_verified ? "Verified" : "Unverified"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(org.created_at), "MMM d, yyyy")}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      
      {!isLoading && (
        <p className="text-xs text-muted-foreground text-center">
          Showing {filteredOrgs.length} organizations
        </p>
      )}
    </div>
  );
};

export default AdminOrganizations;
