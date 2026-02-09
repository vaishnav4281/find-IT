import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DbItem } from "@/lib/types";
import ItemCard from "@/components/ItemCard";
import ItemDetailDialog from "@/components/ItemDetailDialog";
import { Button } from "@/components/ui/button";
import { ArrowRight, Search, MapPin, MessageCircle, Shield, Zap } from "lucide-react";

const Index = () => {
  const [recentItems, setRecentItems] = useState<DbItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<DbItem | null>(null);
  const [stats, setStats] = useState({ total: 0, returned: 0, lost: 0, found: 0 });

  useEffect(() => {
    const fetchRecent = async () => {
      const { data } = await supabase.from("items").select("*").order("created_at", { ascending: false }).limit(6);
      if (data) setRecentItems(data as unknown as DbItem[]);
    };
    const fetchStats = async () => {
      const { count: total } = await supabase.from("items").select("*", { count: "exact", head: true });
      const { count: returned } = await supabase.from("items").select("*", { count: "exact", head: true }).eq("status", "returned");
      const { count: lost } = await supabase.from("items").select("*", { count: "exact", head: true }).eq("type", "lost");
      const { count: found } = await supabase.from("items").select("*", { count: "exact", head: true }).eq("type", "found");
      setStats({ total: total || 0, returned: returned || 0, lost: lost || 0, found: found || 0 });
    };
    fetchRecent();
    fetchStats();
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <div className="absolute inset-0" style={{ background: "var(--gradient-hero)" }} />
        <div className="absolute top-20 left-1/4 w-72 h-72 bg-primary/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-10 right-1/4 w-64 h-64 bg-secondary/10 rounded-full blur-[100px]" />
        <div className="container mx-auto px-4 relative">
          <div className="max-w-2xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm mb-6 animate-pulse-glow">
              <Zap className="w-3 h-3" /> Smart Lost & Found Platform
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-tight mb-6">
              Lost something?{" "}
              <span className="text-gradient">Let's find it.</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-lg mx-auto">
              A smart digital solution that actively reconnects owners and finders using intelligent matching and secure communication.
            </p>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <Link to="/browse">
                <Button size="lg" className="gap-2 glow-primary">
                  <Search className="w-4 h-4" /> Browse Items
                </Button>
              </Link>
              <Link to="/auth">
                <Button variant="outline" size="lg" className="gap-2">
                  Get Started <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-16 max-w-2xl mx-auto">
            {[
              { label: "Total Reports", value: stats.total, color: "text-foreground" },
              { label: "Lost Items", value: stats.lost, color: "text-destructive" },
              { label: "Found Items", value: stats.found, color: "text-success" },
              { label: "Returned", value: stats.returned, color: "text-primary" },
            ].map(({ label, value, color }) => (
              <div key={label} className="glass rounded-xl p-4 text-center">
                <p className={`font-display text-2xl font-bold ${color}`}>{value}</p>
                <p className="text-xs text-muted-foreground mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="font-display text-2xl sm:text-3xl text-center mb-12">How It Works</h2>
          <div className="grid sm:grid-cols-3 gap-8 max-w-3xl mx-auto">
            {[
              { icon: Search, title: "Report", desc: "Describe the item you lost or found with details, location, and optional photo." },
              { icon: MapPin, title: "Match", desc: "Smart matching connects lost and found items by type, location, and date." },
              { icon: MessageCircle, title: "Connect", desc: "Secure in-app messaging lets you coordinate the return safely." },
            ].map(({ icon: Icon, title, desc }, i) => (
              <div key={title} className="text-center group" style={{ animationDelay: `${i * 100}ms` }}>
                <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-4 group-hover:glow-sm transition-all">
                  <Icon className="w-7 h-7 text-accent-foreground" />
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-muted/20">
        <div className="container mx-auto px-4">
          <h2 className="font-display text-2xl sm:text-3xl text-center mb-10">Key Features</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {[
              { icon: Shield, title: "Secure Chat", desc: "Anonymous messaging — no personal info shared" },
              { icon: Search, title: "Smart Search", desc: "Filter by category, location, date, and status" },
              { icon: Zap, title: "Image Upload", desc: "Attach photos for better item identification" },
              { icon: MapPin, title: "Location Tags", desc: "Campus, events, or public place tagging" },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="glass rounded-xl p-5 hover:glow-sm transition-all">
                <Icon className="w-5 h-5 text-primary mb-3" />
                <h4 className="font-semibold text-sm mb-1">{title}</h4>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent items */}
      {recentItems.length > 0 && (
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-8">
              <h2 className="font-display text-2xl sm:text-3xl">Recent Listings</h2>
              <Link to="/browse">
                <Button variant="ghost" className="gap-1 text-primary">
                  View all <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recentItems.map((item) => (
                <ItemCard key={item.id} item={item} onClick={setSelectedItem} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="glass rounded-2xl p-10 text-center max-w-2xl mx-auto glow-primary">
            <h2 className="font-display text-2xl sm:text-3xl mb-4">Ready to find what's lost?</h2>
            <p className="text-muted-foreground mb-6">Join our community and help lost items find their way back home.</p>
            <Link to="/auth">
              <Button size="lg" className="gap-2">Get Started <ArrowRight className="w-4 h-4" /></Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">
            © 2026 FindIt — A simple digital solution to help lost items find their way back home.
          </p>
        </div>
      </footer>

      <ItemDetailDialog
        item={selectedItem}
        open={!!selectedItem}
        onOpenChange={(open) => !open && setSelectedItem(null)}
      />
    </div>
  );
};

export default Index;
