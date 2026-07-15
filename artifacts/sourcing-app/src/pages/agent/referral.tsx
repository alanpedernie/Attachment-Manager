import { authedFetch } from "@/lib/authed-fetch";
import { useQuery } from "@tanstack/react-query";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Copy, Check, Share2, QrCode, Users } from "lucide-react";
import { useState } from "react";

interface ReferralData {
  agentId: string;
  referralCode: string;
  referralLink: string;
  referrals: Array<{ id: number; referredUserId: string; createdAt: string; email: string | null }>;
}

export default function AgentReferral() {
  const [copied, setCopied] = useState(false);

  const { data, isLoading } = useQuery<ReferralData>({
    queryKey: ["agent-referral"],
    queryFn: async () => {
      const r = await authedFetch("/api/agent/referral");
      if (!r.ok) throw new Error("Failed to load");
      return r.json();
    },
  });

  function copyLink() {
    if (!data?.referralLink) return;
    navigator.clipboard.writeText(data.referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function shareLink() {
    if (!data?.referralLink) return;
    if (navigator.share) {
      navigator.share({ title: "Dalbo iyo Faa'iido", url: data.referralLink });
    } else {
      copyLink();
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <Bil so="Xiriirinta Macaamiisha" en="Referral" size="2xl" />
      <p className="text-sm text-muted-foreground">U dir xiriirkaas macaamiisha cusub si ay ugu diiwaangeliyaan — Share this link so new customers can register through your agent code.</p>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : !data ? null : (
        <>
          {/* Agent ID */}
          <Card>
            <CardContent className="p-4 flex items-center justify-between flex-wrap gap-4">
              <div>
                <p className="text-xs text-muted-foreground mb-1"><Bil so="Aqoonsiga Wakiilka" en="Agent ID" size="xs" /></p>
                <p className="font-mono font-bold text-2xl tracking-widest text-primary">{data.agentId}</p>
              </div>
              <Badge variant="outline" className="text-sm font-mono px-3 py-1">{data.referralCode}</Badge>
            </CardContent>
          </Card>

          {/* QR Code */}
          <Card>
            <CardHeader><CardTitle className="text-sm flex items-center gap-2"><QrCode className="h-4 w-4" /><Bil so="QR Koodhka" en="QR Code" size="sm" /></CardTitle></CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(data.referralLink)}`}
                alt="Referral QR Code"
                className="rounded-lg border"
                width={200} height={200}
              />
              <p className="text-xs text-muted-foreground text-center">Macaamiishaada ka dir ama daabac QR-kan. Share or print this QR code for your customers.</p>
            </CardContent>
          </Card>

          {/* Referral link */}
          <Card>
            <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Share2 className="h-4 w-4" /><Bil so="Xiriirka Xoojinta" en="Referral Link" size="sm" /></CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2">
                <code className="text-xs flex-1 break-all text-muted-foreground">{data.referralLink}</code>
              </div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={copyLink}>
                  {copied ? <><Check className="h-4 w-4 mr-1" />La koobiyay!</> : <><Copy className="h-4 w-4 mr-1" />Koobiye — Copy Link</>}
                </Button>
                <Button variant="outline" onClick={shareLink}><Share2 className="h-4 w-4 mr-1" />Wadaag — Share</Button>
              </div>
            </CardContent>
          </Card>

          {/* Referred customers */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="h-4 w-4" />
                <Bil so="Macaamiisha la Xoojiyay" en="Referred Customers" size="sm" />
                <Badge variant="secondary" className="ml-auto">{data.referrals.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.referrals.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">Wali macmiil kama xoojiyo. No referred customers yet.</p>
              ) : (
                <div className="space-y-2">
                  {data.referrals.map(ref => (
                    <div key={ref.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-primary text-xs font-bold">{(ref.email?.[0] ?? "?").toUpperCase()}</span>
                        </div>
                        <p className="text-sm">{ref.email ?? ref.referredUserId.slice(0, 8) + "..."}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">{new Date(ref.createdAt).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
