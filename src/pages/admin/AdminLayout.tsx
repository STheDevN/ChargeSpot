import { Outlet, Link, useLocation } from "react-router-dom";
import { LayoutDashboard, FileText, Zap, ShieldAlert, Settings, Users, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

const adminNavLinks = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/organizations", label: "Organizations", icon: Building2 },
  { to: "/admin/applications", label: "Applications", icon: FileText },
  { to: "/admin/stations", label: "Stations", icon: Zap },
  { to: "/admin/moderation", label: "Moderation", icon: ShieldAlert },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export const AdminLayout = () => {
  const location = useLocation();

  return (
    <div className="flex h-[calc(100vh-4rem)]">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-card hidden md:block">
        <div className="p-4">
          <h2 className="text-lg font-semibold tracking-tight text-foreground mb-4 px-2">
            Admin Panel
          </h2>
          <nav className="space-y-1">
            {adminNavLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                  location.pathname === link.to
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-muted-foreground hover:bg-primary/10 hover:text-foreground"
                )}
              >
                <link.icon className="h-4 w-4" />
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-ev-surface p-6">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
