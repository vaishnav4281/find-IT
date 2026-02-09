import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DbItem, ItemType, ItemCategory, CATEGORY_LABELS } from "@/lib/types";
import ItemCard from "@/components/ItemCard";
import ItemDetailDialog from "@/components/ItemDetailDialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, X, Loader2 } from "lucide-react";

const Browse = () => {
  const [items, setItems] = useState<DbItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<ItemType | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<ItemCategory | "all">("all");
  const [selectedItem, setSelectedItem] = useState<DbItem | null>(null);

  const fetchItems = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("items")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setItems(data as unknown as DbItem[]);
    setLoading(false);
  };

  useEffect(() => { fetchItems(); }, []);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const q = search.toLowerCase();
      const matchesSearch = !search || item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q) || item.location.toLowerCase().includes(q);
      const matchesType = typeFilter === "all" || item.type === typeFilter;
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter;
      return matchesSearch && matchesType && matchesCategory;
    });
  }, [items, search, typeFilter, categoryFilter]);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="font-display text-3xl mb-6">Browse Items</h1>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by name, description, or location..." className="pl-10 bg-muted/50" value={search} onChange={(e) => setSearch(e.target.value)} />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          {(["all", "lost", "found"] as const).map((t) => (
            <Button
              key={t}
              size="sm"
              variant={typeFilter === t ? "default" : "outline"}
              onClick={() => setTypeFilter(t)}
              className={
                t === "lost" && typeFilter === t ? "bg-destructive hover:bg-destructive/90" :
                t === "found" && typeFilter === t ? "bg-success hover:bg-success/90 text-success-foreground" : ""
              }
            >
              {t === "all" ? "All" : t === "lost" ? "Lost" : "Found"}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        <Button size="sm" variant={categoryFilter === "all" ? "secondary" : "ghost"} onClick={() => setCategoryFilter("all")}>All Categories</Button>
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <Button key={key} size="sm" variant={categoryFilter === key ? "secondary" : "ghost"} onClick={() => setCategoryFilter(key as ItemCategory)}>{label}</Button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground mb-4">{filtered.length} item{filtered.length !== 1 ? "s" : ""} found</p>
          {filtered.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground text-lg">No items match your search.</p>
              <p className="text-muted-foreground text-sm mt-1">Try adjusting your filters or report a new item.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item) => (
                <ItemCard key={item.id} item={item} onClick={setSelectedItem} />
              ))}
            </div>
          )}
        </>
      )}

      <ItemDetailDialog
        item={selectedItem}
        open={!!selectedItem}
        onOpenChange={(open) => !open && setSelectedItem(null)}
        onStatusUpdate={fetchItems}
      />
    </div>
  );
};

export default Browse;
