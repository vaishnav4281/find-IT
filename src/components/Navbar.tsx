import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Search, Home, MessageCircle, LogOut, User, Shield } from "lucide-react";
import ReportItemDialog from "./ReportItemDialog";

const Navbar = () => {
  const location = useLocation();
  const { user, signOut } = useAuth();

  const navLink = (to: string, label: string, icon: React.ElementType) => {
    const Icon = icon;
    const active = location.pathname === to;
    return (
      <Link
        to={to}
        className={`text-sm font-medium transition-colors hover:text-primary flex items-center gap-1.5 ${active ? "text-primary" : "text-muted-foreground"
          }`}
      >
        <Icon className="w-4 h-4" />
        <span className="hidden sm:inline">{label}</span>
      </Link>
    );
  };

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-background/70 border-b border-border/50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center glow-sm transition-all group-hover:scale-105">
            <Search className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-display text-xl font-bold">FindIt</span>
        </Link>

        <div className="flex items-center gap-4">
          {navLink("/", "Home", Home)}
          {navLink("/browse", "Browse", Search)}
          {user && navLink("/messages", "Messages", MessageCircle)}
          {user?.email === "admin@admin.com" && navLink("/admin", "Admin", Shield)}

          {user ? (
            <div className="flex items-center gap-3">
              <ReportItemDialog />
              <Button variant="ghost" size="icon" onClick={signOut} title="Sign out">
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Link to="/auth">
              <Button size="sm" className="gap-1.5">
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">Sign In</span>
              </Button>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
