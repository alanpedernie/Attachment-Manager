import { authedFetch } from "@/lib/authed-fetch";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Search, Users, ShoppingBag, ArrowRight } from "lucide-react";
import { useState } from "react";

interface Customer {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  linkedAt: string;
  orderCount: number;
}

export default function AgentCustomers() {
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery<{ customers: Customer[] }>({
    queryKey: ["agent-customers"],
    queryFn: async () => {
      const r = await authedFetch("/api/agent/customers");
      if (!r.ok) throw new Error("Failed to load");
      return r.json();
    },
  });

  const customers = (data?.customers ?? []).filter(c =>
    !search || c.email?.toLowerCase().includes(search.toLowerCase()) ||
    c.firstName?.toLowerCase().includes(search.toLowerCase()) ||
    c.lastName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Bil so="Macaamiishayda" en="My Customers" size="2xl" />
        <Link href="/agent/orders/new"><Button size="sm"><Bil so="Dalab cusub" en="New Assisted Order" size="sm" className="flex-row gap-1" /><ArrowRight className="h-4 w-4 ml-1" /></Button></Link>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Raadi macmiil — Search customer..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : customers.length === 0 ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">Wali macmiil lama xidhiidhiyo</p>
          <p className="text-sm">No customers linked to your account yet.</p>
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {customers.map(c => (
            <Card key={c.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-primary font-bold text-sm">{(c.firstName?.[0] ?? c.email?.[0] ?? "?").toUpperCase()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">
                    {c.firstName ? `${c.firstName} ${c.lastName ?? ""}`.trim() : c.email}
                  </p>
                  {c.firstName && <p className="text-xs text-muted-foreground truncate">{c.email}</p>}
                  <div className="flex items-center gap-2 mt-1">
                    <ShoppingBag className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{c.orderCount} dalab — {c.orderCount} orders</span>
                  </div>
                </div>
                <Badge variant="outline" className="text-[10px] ml-auto shrink-0">
                  {new Date(c.linkedAt).toLocaleDateString()}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
