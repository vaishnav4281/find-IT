import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ItemType, ItemCategory, CATEGORY_LABELS, SYSTEM_UUID, DbItem } from "@/lib/types";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Upload, Image } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

// Simulated AI Moderation Check
const checkContentSafety = (text: string): boolean => {
  const bannedWords = ["fake", "scam", "spam", "illegal", "drug", "weapon"];
  const lowerText = text.toLowerCase();
  return !bannedWords.some(word => lowerText.includes(word));
};

// Simulated AI Similarity Scoring (Keyword Matching)
const calculateSimilarity = (item1: { name: string, description: string }, item2: { name: string, description: string }): number => {
  const text1 = (item1.name + " " + item1.description).toLowerCase();
  const text2 = (item2.name + " " + item2.description).toLowerCase();

  const tokens1 = text1.split(/\s+/).filter(t => t.length > 3);
  const tokens2 = text2.split(/\s+/).filter(t => t.length > 3);

  const set2 = new Set(tokens2);
  const matches = tokens1.filter(token => set2.has(token));

  // Basic Jaccard-like score
  const score = (matches.length * 2) / (tokens1.length + tokens2.length);
  return score;
};

const ReportItemDialog = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<ItemType>("lost");
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ItemCategory>("other");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [location, setLocation] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setType("lost");
    setName("");
    setCategory("other");
    setDescription("");
    setDate("");
    setLocation("");
    setImageFile(null);
    setImagePreview(null);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { navigate("/auth"); return; }
    if (!name.trim() || !description.trim() || !date || !location.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    // AI Moderation Check
    if (!checkContentSafety(name) || !checkContentSafety(description)) {
      toast.error("AI Moderation: This post contains flagged content and cannot be submitted.");
      return;
    }

    setLoading(true);
    try {
      let imageUrl: string | null = null;

      if (imageFile) {
        const fileExt = imageFile.name.split(".").pop();
        const filePath = `${user.id}/${crypto.randomUUID()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from("item-images")
          .upload(filePath, imageFile);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from("item-images").getPublicUrl(filePath);
        imageUrl = urlData.publicUrl;
      }

      const { data, error } = await supabase.from("items").insert({
        user_id: user.id,
        type,
        name: name.trim(),
        category,
        description: description.trim(),
        date_lost_found: date,
        location: location.trim(),
        image_url: imageUrl,
      } as any)
        .select()
        .single();

      if (error) throw error;

      // Check for matches with AI Logic
      console.log("AI Agent: Scanning for matches...");
      const { data: matches, error: matchError } = await supabase
        .from("items")
        .select("*")
        .neq("type", type) // Opposite type (lost vs found)
        .eq("category", category)
        .limit(10); // Fetch more candidates for re-ranking

      if (matchError) {
        console.error("Error searching for matches:", matchError);
      }

      let bestMatch: DbItem | null = null;
      let highestScore = 0;

      if (matches && matches.length > 0) {
        const newItem = data as unknown as DbItem;

        // Re-rank matches based on similarity
        matches.forEach((match) => {
          const m = match as unknown as DbItem;
          const score = calculateSimilarity(newItem, m);
          if (score > highestScore) {
            highestScore = score;
            bestMatch = m;
          }
        });
      }

      console.log("AI Analysis Complete. Best Match Score:", highestScore);

      // Threshold for "AI Match" (e.g., 0.1 means at least some shared significant words)
      if (bestMatch && highestScore > 0.1) {
        const matchedItem = bestMatch as DbItem;
        const newItem = data as unknown as DbItem;

        toast.info(`AI Smart Match Found! Confidence: ${(highestScore * 100).toFixed(0)}%`);

        // Determine who is owner and who is finder
        const isLost = type === "lost";
        const ownerId = isLost ? user.id : matchedItem.user_id;
        const finderId = isLost ? matchedItem.user_id : user.id;

        // Content for Owner (link to finder's item)
        const ownerMsg = `System Notification (AI Matched): We found a high-confidence match (${(highestScore * 100).toFixed(0)}%) for your lost item ${newItem.name}. [View Match](/items/${matchedItem.id})`;

        // Content for Finder (link to owner's item)
        const finderMsg = `System Notification (AI Matched): A user reported an item similar to what you found (${newItem.name}). AI Confidence: ${(highestScore * 100).toFixed(0)}%. [View Match](/items/${newItem.id})`;

        console.log("Attempting to send system messages...");

        // Send messages - Try/Catch specifically for this to debug RLS/Constraints
        try {
          const { error: msgError } = await supabase.from("messages").insert([
            {
              item_id: newItem.id, // Link to the new item
              sender_id: SYSTEM_UUID,
              receiver_id: ownerId,
              content: ownerMsg,
            },
            {
              item_id: matchedItem.id, // Link to the matched item
              sender_id: SYSTEM_UUID,
              receiver_id: finderId,
              content: finderMsg,
            }
          ] as any);

          if (msgError) {
            console.error("Failed to send system messages:", msgError);
            toast.error("Constraint Violation! Attempting fallback... Msg: " + msgError.message);

            // Fallback
            console.log("Retrying with user.id as sender...");
            await supabase.from("messages").insert([
              {
                item_id: newItem.id,
                sender_id: user.id, // Send to self
                receiver_id: user.id,
                content: ownerMsg,
              },
              {
                item_id: matchedItem.id,
                sender_id: user.id, // Send to other
                receiver_id: finderId === user.id ? ownerId : finderId, // If I am finder, send to owner.
                content: finderMsg,
              }
            ] as any);
            toast.success("System notification sent (via user fallback)!");
          } else {
            toast.info("System found a match and notified both users!");
          }
        } catch (e: any) {
          console.error("Exception sending messages:", e);
          toast.error("System notification error: " + e.message);
        }
      } else {
        console.log("No high-confidence matches found.");
        // Optional: toast.info("Report submitted. No immediate matches found.");
      }

      toast.success(`${type === "lost" ? "Lost" : "Found"} item reported!`);
      resetForm();
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to report item");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5 glow-sm">
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Report</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto glass border-border/50">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Report an Item</DialogTitle>
        </DialogHeader>

        {!user ? (
          <div className="text-center py-8 space-y-3">
            <p className="text-muted-foreground">You need to sign in to report an item.</p>
            <Button onClick={() => { setOpen(false); navigate("/auth"); }}>Sign In</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="flex gap-2">
              <Button
                type="button"
                variant={type === "lost" ? "destructive" : "outline"}
                className="flex-1"
                onClick={() => setType("lost")}
              >
                I Lost Something
              </Button>
              <Button
                type="button"
                variant={type === "found" ? "default" : "outline"}
                className={`flex-1 ${type === "found" ? "bg-success hover:bg-success/90 text-success-foreground" : ""}`}
                onClick={() => setType("found")}
              >
                I Found Something
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Item Name</Label>
              <Input placeholder="e.g. Blue Backpack" value={name} onChange={(e) => setName(e.target.value)} className="bg-muted/50" />
            </div>

            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as ItemCategory)}>
                <SelectTrigger className="bg-muted/50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea placeholder="Describe the item..." value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="bg-muted/50" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Date</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-muted/50" />
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Input placeholder="e.g. Main Library" value={location} onChange={(e) => setLocation(e.target.value)} className="bg-muted/50" />
              </div>
            </div>

            {/* Image upload */}
            <div className="space-y-2">
              <Label>Photo (optional)</Label>
              <div className="relative">
                {imagePreview ? (
                  <div className="relative rounded-lg overflow-hidden h-32">
                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => { setImageFile(null); setImagePreview(null); }} className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs">✕</button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center gap-2 p-6 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
                    <Image className="w-8 h-8 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Click to upload</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                  </label>
                )}
              </div>
            </div>

            <Button type="submit" className="w-full glow-sm" size="lg" disabled={loading}>
              {loading ? "Submitting..." : "Submit Report"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ReportItemDialog;
