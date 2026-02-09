import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { DbMessage, DbProfile, DbItem, SYSTEM_UUID } from "@/lib/types";
import { Navigate, Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Send, MessageCircle, ArrowLeft, Loader2, Bell } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Conversation {
  item: DbItem;
  otherUser: DbProfile;
  lastMessage: DbMessage;
  otherUserId: string;
}

const renderMessageContent = (content: string) => {
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = linkRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(content.substring(lastIndex, match.index));
    }
    parts.push(
      <Link key={match.index} to={match[2]} className="text-primary underline hover:text-primary/80 font-medium">
        {match[1]}
      </Link>
    );
    lastIndex = linkRegex.lastIndex;
  }
  if (lastIndex < content.length) {
    parts.push(content.substring(lastIndex));
  }
  return parts.length > 0 ? parts : content;
};

const Messages = () => {
  const { user, loading: authLoading } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedConv, setSelectedConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<DbMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    const fetchConversations = async () => {
      // Get all messages involving user
      const { data: msgs } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: false });

      if (!msgs || msgs.length === 0) { setLoading(false); return; }

      const typedMsgs = msgs as unknown as DbMessage[];

      // Group by item_id + other_user - Use JSON key to avoid separator issues with UUIDs
      const convMap = new Map<string, DbMessage>();
      for (const msg of typedMsgs) {
        const otherId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
        const keyObj = { itemId: msg.item_id, otherId };
        const key = JSON.stringify(keyObj);

        // Keep the LATEST message for the conversation
        if (!convMap.has(key)) {
          convMap.set(key, msg);
        } else {
          // Since we iterate ordered by created_at DESC, the first one we see is the latest.
          // But existing code checked !has(key), which keeps the first one met.
          // If msgs are DESC, the first one IS the latest. So this logic is correct.
        }
      }

      // Fetch items and profiles
      const convs: Conversation[] = [];
      const promises = Array.from(convMap).map(async ([key, lastMsg]) => {
        const { itemId, otherId } = JSON.parse(key);

        let profileData: DbProfile | null = null;
        let itemData: DbItem | null = null;

        const itemRes = await supabase.from("items").select("*").eq("id", itemId).single();
        if (itemRes.data) itemData = itemRes.data as unknown as DbItem;

        if (otherId === SYSTEM_UUID) {
          profileData = {
            id: SYSTEM_UUID,
            user_id: SYSTEM_UUID,
            display_name: "System Notification",
            avatar_url: null,
            trust_score: 100,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
        } else {
          const profileRes = await supabase.from("profiles").select("*").eq("user_id", otherId).single();
          if (profileRes.data) profileData = profileRes.data as unknown as DbProfile;
        }

        if (itemData && profileData) {
          return {
            item: itemData,
            otherUser: profileData,
            lastMessage: lastMsg,
            otherUserId: otherId,
          };
        }
        return null;
      });

      const results = await Promise.all(promises);
      const validConvs = results.filter((c): c is Conversation => c !== null);

      setConversations(validConvs);
      setLoading(false);
    };
    fetchConversations();
  }, [user]);

  useEffect(() => {
    if (!selectedConv || !user) return;
    const fetchMessages = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("item_id", selectedConv.item.id)
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: true });
      if (data) {
        // Filter messages to only include those between user and otherUser (to avoid mixing if multiple people talk about same item)
        // Actually, items are usually 1-to-1 or the query already handles it?
        // .or(...) gets all messages for this user.
        // We must filter for the specific other user too.
        const filtered = (data as unknown as DbMessage[]).filter(m =>
          (m.sender_id === user.id && m.receiver_id === selectedConv.otherUserId) ||
          (m.sender_id === selectedConv.otherUserId && m.receiver_id === user.id)
        );
        setMessages(filtered);
      }
    };
    fetchMessages();

    const channel = supabase
      .channel(`conv-${selectedConv.item.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `item_id=eq.${selectedConv.item.id}` }, (payload) => {
        const newMsg = payload.new as unknown as DbMessage;
        // Check if this message belongs to this conversation
        if (
          (newMsg.sender_id === user.id && newMsg.receiver_id === selectedConv.otherUserId) ||
          (newMsg.sender_id === selectedConv.otherUserId && newMsg.receiver_id === user.id)
        ) {
          setMessages((prev) => [...prev, newMsg]);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [selectedConv, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !selectedConv) return;

    // Disable sending to System
    if (selectedConv.otherUserId === SYSTEM_UUID) return;

    setSending(true);
    await supabase.from("messages").insert({
      item_id: selectedConv.item.id,
      sender_id: user.id,
      receiver_id: selectedConv.otherUserId,
      content: newMessage.trim(),
    } as any);
    setNewMessage("");
    setSending(false);
  };

  if (authLoading) return null;
  if (!user) return <Navigate to="/auth" replace />;

  if (selectedConv) {
    const isSystem = selectedConv.otherUserId === SYSTEM_UUID;
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <button onClick={() => setSelectedConv(null)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to conversations
          </button>

          <div className="glass rounded-xl p-4 mb-4 flex items-center gap-3">
            {isSystem ? (
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Bell className="w-5 h-5" />
              </div>
            ) : null}
            <div>
              <p className="font-semibold">{selectedConv.item.name}</p>
              <p className="text-sm text-muted-foreground">
                {isSystem ? "System Notification" : `Chatting with ${selectedConv.otherUser.display_name}`}
              </p>
            </div>
          </div>

          <div className="glass rounded-xl p-4 space-y-3 min-h-[300px] max-h-[500px] overflow-y-auto">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.sender_id === user.id ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] px-4 py-3 rounded-xl text-sm shadow-sm ${msg.sender_id === user.id
                  ? "bg-primary text-primary-foreground"
                  : isSystem
                    ? "bg-card border border-border/50"
                    : "bg-muted"
                  }`}>
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    {renderMessageContent(msg.content)}
                  </div>
                  <p className="text-[10px] opacity-60 mt-1">{new Date(msg.created_at).toLocaleTimeString()}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {!isSystem && (
            <form onSubmit={handleSend} className="flex gap-2 mt-3">
              <Input value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Type a message..." className="bg-muted/50 flex-1" />
              <Button type="submit" size="icon" disabled={sending || !newMessage.trim()}><Send className="w-4 h-4" /></Button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="font-display text-3xl mb-6 flex items-center gap-2">
        <MessageCircle className="w-7 h-7 text-primary" /> Messages
      </h1>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-3">
          {conversations.length === 0 ? (
            <div className="text-center py-12 glass rounded-xl">
              <MessageCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No messages yet.</p>
            </div>
          ) : (
            conversations.map((conv) => {
              const isSystem = conv.otherUserId === SYSTEM_UUID;
              return (
                <ConversationCard
                  key={`${conv.item.id}-${conv.otherUserId}`}
                  conv={conv}
                  onClick={() => setSelectedConv(conv)}
                  isSystem={isSystem}
                />
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

const ConversationCard = ({ conv, onClick, isSystem }: { conv: Conversation; onClick: () => void, isSystem?: boolean }) => (
  <div
    onClick={onClick}
    className={`glass rounded-xl p-4 cursor-pointer hover:glow-sm transition-all border-l-4 ${isSystem ? 'border-l-primary' : 'border-l-transparent'}`}
  >
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        {isSystem && (
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <Bell className="w-4 h-4" />
          </div>
        )}
        <div>
          <p className="font-semibold text-sm">{conv.item.name}</p>
          <p className="text-xs text-muted-foreground">
            {isSystem ? "System Notification" : conv.otherUser.display_name}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-xs text-muted-foreground line-clamp-1 max-w-[200px]">
          {/* Strip links for preview */}
          {conv.lastMessage.content.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')}
        </p>
        <p className="text-[10px] text-muted-foreground mt-1">{new Date(conv.lastMessage.created_at).toLocaleDateString()}</p>
      </div>
    </div>
  </div>
);

export default Messages;

