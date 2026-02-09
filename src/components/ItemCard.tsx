import { DbItem, CATEGORY_LABELS } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { MapPin, Calendar, Smartphone, FileText, Watch, Shirt, Key, Briefcase, Package } from "lucide-react";

const CATEGORY_ICON_MAP: Record<string, React.ElementType> = {
  electronics: Smartphone,
  documents: FileText,
  accessories: Watch,
  clothing: Shirt,
  keys: Key,
  bags: Briefcase,
  other: Package,
};

interface ItemCardProps {
  item: DbItem;
  onClick: (item: DbItem) => void;
}

const ItemCard = ({ item, onClick }: ItemCardProps) => {
  const Icon = CATEGORY_ICON_MAP[item.category] || Package;

  return (
    <div
      className="group cursor-pointer glass rounded-xl p-5 transition-all duration-300 hover:glow-sm hover:-translate-y-1"
      onClick={() => onClick(item)}
    >
      <div className="flex items-start gap-4">
        {item.image_url ? (
          <div className="flex-shrink-0 w-14 h-14 rounded-xl overflow-hidden">
            <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
          </div>
        ) : (
          <div className="flex-shrink-0 w-14 h-14 rounded-xl bg-accent flex items-center justify-center">
            <Icon className="w-6 h-6 text-accent-foreground" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <Badge
              variant={item.type === "lost" ? "destructive" : "default"}
              className={
                item.type === "found"
                  ? "bg-success text-success-foreground hover:bg-success/90"
                  : ""
              }
            >
              {item.type === "lost" ? "Lost" : "Found"}
            </Badge>
            {item.status === "returned" && (
              <Badge variant="outline" className="border-success text-success">
                Returned ✓
              </Badge>
            )}
          </div>
          <h3 className="font-semibold text-base truncate group-hover:text-primary transition-colors">
            {item.name}
          </h3>
          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{item.description}</p>
          <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-primary/70" />
              {item.location}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3 text-primary/70" />
              {item.date_lost_found}
            </span>
          </div>
          <div className="mt-2">
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
              {CATEGORY_LABELS[item.category]}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemCard;
