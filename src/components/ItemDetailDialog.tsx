import { useState, useEffect, useRef } from "react";
import { DbItem, DbProfile, DbMessage, CATEGORY_LABELS } from "@/lib/types";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin, Calendar, User, CheckCircle, Send, MessageCircle } from "lucide-react";
import { toast } from "sonner";

interface ItemDetailDialogProps {
  item: DbItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusUpdate?: () => void;
}

const ItemDetailDialog = ({ item, open, onOpenChange, onStatusUpdate }: ItemDetailDialogProps) => {
  const { user } = useAuth();
  const [reporter, setReporter] = useState<DbProfile | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [messages, setMessages] = useState<(DbMessage & { sender_profile?: DbProfile })[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!item) return;
    // fetch reporter profile
    supabase.from("profiles").select("*").eq("user_id", item.user_id).single()
      .then(({ data }) => { if (data) setReporter(data as unknown as DbProfile); });
  }, [item]);

  useEffect(() => {
    if (!showChat || !item || !user) return;
    // fetch messages for this item between current user and reporter
    const fetchMessages = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("item_id", item.id)
        .order("created_at", { ascending: true });
      if (data) setMessages(data as unknown as (DbMessage & { sender_profile?: DbProfile })[]);
    };
    fetchMessages();

    // realtime subscription
    const channel = supabase
      .channel(`messages-${item.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `item_id=eq.${item.id}` }, (payload) => {
        setMessages((prev) => [...prev, payload.new as unknown as DbMessage]);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [showChat, item, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!item) return null;

  const isOwner = user?.id === item.user_id;

  const handleMarkReturned = async () => {
    // 1. Mark item as returned
    const { error: itemError } = await supabase
      .from("items")
      .update({ status: "returned" } as any)
      .eq("id", item.id);

    if (itemError) {
      toast.error("Failed to update status");
      return;
    }

    // 2. Increment Trust Score for the Finder (Reporter)
    // We fetch current score first to be safe, or use RPC if available. For simplicity:
    if (reporter) {
      const newScore = (reporter.trust_score || 0) + 10;
      const { error: scoreError } = await supabase
        .from("profiles")
        .update({ trust_score: newScore } as any)
        .eq("user_id", reporter.user_id);

      if (!scoreError) {
        toast.success(`Item returned! Finder earned +10 Trust Points!`);
      }
    } else {
      toast.success("Item marked as returned!");
    }

    onStatusUpdate?.();
    onOpenChange(false);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;
    setSending(true);
    const { error } = await supabase.from("messages").insert({
      item_id: item.id,
      sender_id: user.id,
      receiver_id: item.user_id,
      content: newMessage.trim(),
    } as any);
    if (error) { toast.error("Failed to send message"); }
    else { setNewMessage(""); }
    setSending(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); setShowChat(false); }}>
      <DialogContent className="sm:max-w-lg glass border-border/50">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge
              variant={item.type === "lost" ? "destructive" : "default"}
              className={item.type === "found" ? "bg-success text-success-foreground" : ""}
            >
              {item.type === "lost" ? "Lost" : "Found"}
            </Badge>
            {item.status === "returned" && (
              <Badge variant="outline" className="border-success text-success">Returned ✓</Badge>
            )}
          </div>
          <DialogTitle className="font-display text-2xl">{item.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {item.image_url && (
            <div className="rounded-xl overflow-hidden max-h-48">
              <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
            </div>
          )}
          <p className="text-muted-foreground">{item.description}</p>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="w-4 h-4 text-primary" />
              <span>{item.location}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="w-4 h-4 text-primary" />
              <span>{item.date_lost_found}</span>
            </div>
          </div>

          <div className="px-3 py-2 rounded-lg bg-muted/50 text-sm">
            Category: <span className="font-medium">{CATEGORY_LABELS[item.category]}</span>
          </div>

          <div className="border-t border-border/50 pt-4 space-y-3">
            <p className="text-sm font-medium flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              Reported by: {reporter?.display_name || "Unknown"}
              {(reporter?.trust_score ?? 0) > 0 && (
                <span className="text-xs text-primary">⭐ {reporter?.trust_score}</span>
              )}
            </p>

            {user && !isOwner && !showChat && (
              <Button onClick={() => setShowChat(true)} className="w-full gap-2">
                <MessageCircle className="w-4 h-4" />
                Contact Reporter
              </Button>
            )}

            {!user && (
              <p className="text-xs text-muted-foreground text-center">Sign in to contact the reporter</p>
            )}

            {showChat && (
              <div className="rounded-lg bg-muted/30 p-3 space-y-3">
                <div className="max-h-40 overflow-y-auto space-y-2">
                  {messages.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-4">No messages yet. Start the conversation!</p>
                  )}
                  {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.sender_id === user?.id ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[80%] px-3 py-1.5 rounded-lg text-sm ${msg.sender_id === user?.id ? "bg-primary text-primary-foreground" : "bg-muted"
                        }`}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <Input
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    className="bg-background/50 flex-1"
                  />
                  <Button type="submit" size="icon" disabled={sending || !newMessage.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </div>
            )}

            {isOwner && item.status === "pending" && (
              <Button variant="outline" className="w-full border-success text-success hover:bg-success/10" onClick={handleMarkReturned}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Mark as Returned
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ItemDetailDialog;
