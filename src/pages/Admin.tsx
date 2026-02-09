import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DbItem, DbProfile, DbMessage, SYSTEM_UUID, CATEGORY_LABELS } from "@/lib/types";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Trash2, Shield, UserX, CheckCircle, BarChart3, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const Admin = () => {
    const { user, loading: authLoading } = useAuth();
    const [items, setItems] = useState<DbItem[]>([]);
    const [profiles, setProfiles] = useState<DbProfile[]>([]);
    const [messages, setMessages] = useState<DbMessage[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [itemsRes, profilesRes, messagesRes] = await Promise.all([
                supabase.from("items").select("*").order("created_at", { ascending: false }),
                supabase.from("profiles").select("*"),
                // Get system messages specifically to track matches
                supabase.from("messages").select("*").or(`sender_id.eq.${SYSTEM_UUID},content.ilike.%System Notification%`).order("created_at", { ascending: false }).limit(50)
            ]);

            if (itemsRes.data) setItems(itemsRes.data as unknown as DbItem[]);
            if (profilesRes.data) setProfiles(profilesRes.data as unknown as DbProfile[]);
            if (messagesRes.data) setMessages(messagesRes.data as unknown as DbMessage[]);

        } catch (error) {
            console.error("Error fetching admin data:", error);
            toast.error("Failed to load admin dashboard");
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteItem = async (id: string) => {
        if (!confirm("Are you sure you want to delete this item report?")) return;
        const { error } = await supabase.from("items").delete().eq("id", id);
        if (error) {
            toast.error("Failed to delete item");
        } else {
            toast.success("Item report removed");
            setItems(items.filter(i => i.id !== id));
        }
    };

    const calculateUserStats = () => {
        const stats = profiles.map(profile => {
            const userItems = items.filter(i => i.user_id === profile.user_id);
            return {
                ...profile,
                itemCount: userItems.length,
                spamRisk: userItems.length > 5 ? "High" : userItems.length > 2 ? "Medium" : "Low"
            };
        });
        return stats.sort((a, b) => b.itemCount - a.itemCount);
    };

    const calculateCategoryStats = () => {
        const counts: Record<string, number> = {};
        items.forEach(item => {
            const cat = CATEGORY_LABELS[item.category] || item.category;
            counts[cat] = (counts[cat] || 0) + 1;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    };

    const calculateStatusStats = () => {
        const returned = items.filter(i => i.status === "returned").length;
        const lost = items.filter(i => i.type === "lost").length;
        const found = items.filter(i => i.type === "found").length;
        return { returned, lost, found, total: items.length };
    };

    if (authLoading) return null;
    if (!user || user.email !== "admin@admin.com") {
        return <Navigate to="/" replace />;
    }

    const userStats = calculateUserStats();
    const categoryData = calculateCategoryStats();
    const statusStats = calculateStatusStats();

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="font-display text-3xl flex items-center gap-2">
                        <Shield className="w-8 h-8 text-primary" />
                        Admin Dashboard
                    </h1>
                    <p className="text-muted-foreground">Monitor reports, users, and system health.</p>
                </div>
                <Button onClick={fetchData} variant="outline" size="sm" className="gap-2">
                    <Loader2 className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh Data
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-2xl">{statusStats.total}</CardTitle></CardHeader>
                    <CardContent><p className="text-sm text-muted-foreground">Total Reports</p></CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-2xl text-success">{statusStats.returned}</CardTitle></CardHeader>
                    <CardContent><p className="text-sm text-muted-foreground">Items Returned</p></CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-2xl text-primary">{statusStats.found}</CardTitle></CardHeader>
                    <CardContent><p className="text-sm text-muted-foreground">Active Found Items</p></CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-2xl text-destructive">{statusStats.lost}</CardTitle></CardHeader>
                    <CardContent><p className="text-sm text-muted-foreground">Active Lost Items</p></CardContent>
                </Card>
            </div>

            <Tabs defaultValue="reports" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="reports">Monitor Reports</TabsTrigger>
                    <TabsTrigger value="users">User Management</TabsTrigger>
                    <TabsTrigger value="analytics">Analytics</TabsTrigger>
                    <TabsTrigger value="matches">System Matches</TabsTrigger>
                </TabsList>

                <TabsContent value="reports" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Recent Reports</CardTitle>
                            <CardDescription>Review and manage user submitted items.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Type</TableHead>
                                        <TableHead>Item Name</TableHead>
                                        <TableHead>Category</TableHead>
                                        <TableHead>Location</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {items.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell>{new Date(item.created_at).toLocaleDateString()}</TableCell>
                                            <TableCell>
                                                <Badge variant={item.type === 'lost' ? 'destructive' : 'default'}>
                                                    {item.type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="font-medium">{item.name}</TableCell>
                                            <TableCell>{CATEGORY_LABELS[item.category]}</TableCell>
                                            <TableCell>{item.location}</TableCell>
                                            <TableCell>
                                                {item.status === 'returned' ? (
                                                    <Badge variant="outline" className="border-success text-success">Returned</Badge>
                                                ) : (
                                                    <Badge variant="secondary">Pending</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-destructive hover:bg-destructive/10"
                                                    onClick={() => handleDeleteItem(item.id)}
                                                    title="Delete Log"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="users" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Fake User Detection</CardTitle>
                            <CardDescription>Monitor users with unusually high activity or low trust scores.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>User Name</TableHead>
                                        <TableHead>Items Reported</TableHead>
                                        <TableHead>Trust Score</TableHead>
                                        <TableHead>Spam Risk</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {userStats.map((stat) => (
                                        <TableRow key={stat.id}>
                                            <TableCell className="font-medium">{stat.display_name}</TableCell>
                                            <TableCell>{stat.itemCount}</TableCell>
                                            <TableCell>{stat.trust_score}</TableCell>
                                            <TableCell>
                                                {stat.spamRisk === 'High' && <Badge variant="destructive">High Risk</Badge>}
                                                {stat.spamRisk === 'Medium' && <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600 border-yellow-200">Medium</Badge>}
                                                {stat.spamRisk === 'Low' && <Badge variant="outline" className="text-muted-foreground">Low</Badge>}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="outline" size="sm" className="text-destructive border-destructive/20 hover:bg-destructive/10">
                                                    <UserX className="w-4 h-4 mr-1" /> Block
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="analytics" className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Items by Category</CardTitle>
                                <CardDescription>Distribution of lost and found items.</CardDescription>
                            </CardHeader>
                            <CardContent className="h-[300px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={categoryData}>
                                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                                        <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                                        <YAxis fontSize={12} tickLine={false} axisLine={false} />
                                        <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px' }} />
                                        <Bar dataKey="value" fill="#8884d8" radius={[4, 4, 0, 0]} barSize={40} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Recovery Insights</CardTitle>
                                <CardDescription>Metrics on platform effectiveness.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/20">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-success/10 rounded-full text-success"><CheckCircle className="w-5 h-5" /></div>
                                        <div>
                                            <p className="font-medium">Recovery Rate</p>
                                            <p className="text-xs text-muted-foreground">Items returned / Total items</p>
                                        </div>
                                    </div>
                                    <span className="text-2xl font-bold">
                                        {statusStats.total > 0
                                            ? ((statusStats.returned / statusStats.total) * 100).toFixed(1)
                                            : 0}%
                                    </span>
                                </div>

                                <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/20">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-yellow-500/10 rounded-full text-yellow-600"><AlertTriangle className="w-5 h-5" /></div>
                                        <div>
                                            <p className="font-medium">Unclaimed Items</p>
                                            <p className="text-xs text-muted-foreground">Items older than 30 days</p>
                                        </div>
                                    </div>
                                    <span className="text-2xl font-bold">
                                        {items.filter(i => {
                                            const d = new Date(i.created_at);
                                            const now = new Date();
                                            const diff = now.getTime() - d.getTime();
                                            return diff > (30 * 24 * 60 * 60 * 1000) && i.status !== 'returned';
                                        }).length}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="matches" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Auto-Generated Match Suggestions</CardTitle>
                            <CardDescription>History of system-detected matches and notifications.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Time</TableHead>
                                        <TableHead>Match Detail</TableHead>
                                        <TableHead>Confidence</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {messages.map((msg) => (
                                        <TableRow key={msg.id}>
                                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                                                {new Date(msg.created_at).toLocaleString()}
                                            </TableCell>
                                            <TableCell>
                                                <p className="text-sm line-clamp-2">{msg.content.replace(/\[View Match\].*/, '')}</p>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="bg-success/5 text-success border-success/20">
                                                    High
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
                                                    View Details
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {messages.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                                No recent matches found.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default Admin;
