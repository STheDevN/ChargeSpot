import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Search, Users, Shield, UserCog, User } from "lucide-react";
import { format } from "date-fns";

const AdminUsers = () => {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const {
    data: users,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      // Fetch profiles with their roles
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      const roles = await supabase
        .from("user_roles")
        .select("user_id,role")
        .throwOnError();
      return data.map((p) => ({
        ...p,
        user_roles: roles.data.filter((r) => r.user_id === p.user_id),
      }));
    },
  });

  const filteredUsers = (users || []).filter((u) => {
    // Search filter
    const searchMatch =
      !search ||
      u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      u.id.toLowerCase().includes(search.toLowerCase());

    // Role filter
    let roleMatch = true;
    if (roleFilter !== "all") {
      const userRoles = u.user_roles?.map((r) => r.role) || [];
      if (roleFilter === "none") {
        roleMatch = userRoles.length === 0;
      } else {
        roleMatch = userRoles.some((r) => r === roleFilter);
      }
    }

    return searchMatch && roleMatch;
  });

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "admin":
        return <Shield className="w-3 h-3 mr-1" />;
      case "operator":
        return <UserCog className="w-3 h-3 mr-1" />;
      case "host":
        return <User className="w-3 h-3 mr-1" />;
      default:
        return <User className="w-3 h-3 mr-1" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "admin":
        return "default";
      case "operator":
        return "secondary";
      case "host":
        return "outline";
      default:
        return "secondary";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          User Management
        </h1>
        <p className="text-muted-foreground mt-1">
          View and manage platform users and roles.
        </p>
      </div>

      <Card>
        <CardContent className="py-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filter by Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="admin">Admins</SelectItem>
                <SelectItem value="operator">Operators</SelectItem>
                <SelectItem value="host">Hosts</SelectItem>
                <SelectItem value="driver">Drivers</SelectItem>
                <SelectItem value="none">No Explicit Role</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>User ID</TableHead>
              <TableHead>Roles</TableHead>
              <TableHead>Joined</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="h-32 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                </TableCell>
              </TableRow>
            ) : filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="h-32 text-center text-muted-foreground"
                >
                  No users found matching your criteria.
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => {
                const roles = user.user_roles?.map((r) => r.role) || [];
                // If no specific role in user_roles, they are a driver implicitly
                const displayRoles = roles.length > 0 ? roles : ["driver"];

                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs uppercase shrink-0">
                          {user.full_name?.charAt(0) || (
                            <Users className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <div className="font-semibold">
                            {user.full_name || "Unknown User"}
                          </div>
                          {user.avatar_url && (
                            <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                              {user.avatar_url}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {user.id}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(["host", "operator"] as const).map((role) => (
                          <button
                            key={role}
                            className="underline text-xs"
                            onClick={async () => {
                              const { error } = roles.includes(role)
                                ? await supabase
                                    .from("user_roles")
                                    .delete()
                                    .eq("user_id", user.user_id)
                                    .eq("role", role)
                                    .select()
                                    .single()
                                : await supabase
                                    .from("user_roles")
                                    .insert({ user_id: user.user_id, role })
                                    .select()
                                    .single();
                              if (error) return alert(error.message);
                              refetch();
                            }}
                          >
                            {roles.includes(role) ? "Remove" : "Grant"} {role}
                          </button>
                        ))}
                        {displayRoles.map((role: string) => (
                          <Badge
                            key={role}
                            variant={getRoleColor(role)}
                            className="capitalize text-xs"
                          >
                            {getRoleIcon(role)}
                            {role}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(user.created_at), "MMM d, yyyy")}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {!isLoading && (
        <p className="text-xs text-muted-foreground text-center">
          Showing {filteredUsers.length} users
        </p>
      )}
    </div>
  );
};

export default AdminUsers;
