import { Link, useLocation } from "react-router-dom";
import { Zap, Menu, X, LogOut, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { lazy, Suspense, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import ChatBot from "@/components/ChatBot";
import { useAuth } from "@/contexts/useAuth";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/stations", label: "Find Stations" },
  { to: "/partner", label: "Partner Program" },
  { to: "/build", label: "ChargeGo Build" },
];

const Layout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-background w-full overflow-x-hidden">
      <header className="sticky top-0 z-50 glass border-b">
        <div className="container flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2 font-bold text-xl">
            <Zap className="h-6 w-6 text-primary" />
            <span className="text-gradient">ChargeGo</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  location.pathname === link.to
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/dashboard">
                    <LayoutDashboard className="h-4 w-4 mr-1" /> Dashboard
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" onClick={signOut}>
                  <LogOut className="h-4 w-4 mr-1" /> Sign Out
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link to="/signup">Get Started</Link>
                </Button>
              </>
            )}
          </div>

          <button
            className="md:hidden p-2"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t bg-background p-4 space-y-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`block px-4 py-2 rounded-lg text-sm font-medium ${
                  location.pathname === link.to
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="flex gap-2 pt-2">
              {user ? (
                <>
                  <Button variant="ghost" size="sm" className="flex-1" asChild>
                    <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                      <LayoutDashboard className="h-4 w-4 mr-1" /> Dashboard
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      signOut();
                      setMobileOpen(false);
                    }}
                  >
                    <LogOut className="h-4 w-4 mr-1" /> Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="ghost" size="sm" className="flex-1" asChild>
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      Sign In
                    </Link>
                  </Button>
                  <Button size="sm" className="flex-1" asChild>
                    <Link to="/signup" onClick={() => setMobileOpen(false)}>
                      Get Started
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>
      <Suspense fallback={null}>
        {location.pathname !== "/stations" && (
          <ChatBot key={user?.id || "guest"} />
        )}
      </Suspense>

      <footer className="border-t bg-ev-dark text-gray-400">
        <div className="container py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 font-bold text-lg text-white mb-3">
              <Zap className="h-5 w-5 text-primary" />
              ChargeGo
            </div>
            <p className="text-sm">
              Find, book, and charge your EV with ease. The future of electric
              mobility.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-3 text-sm">Product</h4>
            <div className="space-y-2 text-sm">
              <Link
                to="/stations"
                className="block hover:text-primary transition-colors"
              >
                Find Stations
              </Link>
              <Link
                to="/partner"
                className="block hover:text-primary transition-colors"
              >
                Partner Program
              </Link>
              <Link
                to="/build"
                className="block hover:text-primary transition-colors"
              >
                ChargeGo Build
              </Link>
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-3 text-sm">Company</h4>
            <div className="space-y-2 text-sm">
              <Link
                to="/about"
                className="block hover:text-primary transition-colors"
              >
                About Us
              </Link>
              <Link
                to="/contact"
                className="block hover:text-primary transition-colors"
              >
                Contact
              </Link>
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-3 text-sm">Support</h4>
            <div className="space-y-2 text-sm">
              <Link
                to="/help"
                className="block hover:text-primary transition-colors"
              >
                Help Center
              </Link>
              <Link
                to="/privacy"
                className="block hover:text-primary transition-colors"
              >
                Privacy Policy
              </Link>
              <Link
                to="/terms"
                className="block hover:text-primary transition-colors"
              >
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-border/30">
          <div className="container py-4 text-sm text-center">
            © 2026 ChargeGo. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
