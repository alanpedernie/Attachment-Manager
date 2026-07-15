import { authedFetch } from "@/lib/authed-fetch";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bil } from "@/components/bil";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, FileText, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface Agreement {
  id: number;
  title: string;
  contentHtml: string;
  version: string;
  startDate: string | null;
  endDate: string | null;
  territory: string | null;
  status: string;
  acceptedAt: string | null;
  acceptedName: string | null;
}

export default function AgentAgreement() {
  const qc = useQueryClient();
  const [acceptOpen, setAcceptOpen] = useState(false);
  const [acceptedName, setAcceptedName] = useState("");
  const [nameError, setNameError] = useState("");

  const { data, isLoading } = useQuery<{ agreement: Agreement | null }>({
    queryKey: ["agent-agreement"],
    queryFn: async () => {
      const r = await authedFetch("/api/agent/agreement");
      if (!r.ok) throw new Error("Failed to load");
      return r.json();
    },
  });

  const mutation = useMutation({
    mutationFn: async () => {
      if (!acceptedName.trim()) throw new Error("Please enter your full name.");
      const r = await authedFetch(`/api/agent/agreement/${data?.agreement?.id}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acceptedName: acceptedName.trim() }),
      });
      const body = await r.json();
      if (!r.ok) throw new Error(body.error || "Acceptance failed");
      return body;
    },
    onSuccess: () => {
      toast.success("Heshiiska waa la aqbalay! Agreement accepted.");
      setAcceptOpen(false);
      qc.invalidateQueries({ queryKey: ["agent-agreement"] });
      qc.invalidateQueries({ queryKey: ["agent-dashboard"] });
    },
    onError: (err) => {
      setNameError((err as Error).message);
      toast.error((err as Error).message);
    },
  });

  const agreement = data?.agreement;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <Bil so="Heshiiska Wakiilka" en="Agent Agreement" size="2xl" />

      {isLoading ? (
        <div className="flex h-48 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : !agreement ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">
          <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">Heshiis weli lama sameeyin</p>
          <p className="text-sm">No agreement has been created for your account yet. The admin will create one after your profile is set up.</p>
        </CardContent></Card>
      ) : (
        <>
          {/* Agreement header */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="font-semibold">{agreement.title}</h2>
                  <p className="text-sm text-muted-foreground">Version {agreement.version}</p>
                  {agreement.territory && <p className="text-xs text-muted-foreground">Territory: {agreement.territory}</p>}
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {agreement.startDate && <Badge variant="outline" className="text-[10px]">Start: {agreement.startDate}</Badge>}
                    {agreement.endDate && <Badge variant="outline" className="text-[10px]">Expires: {agreement.endDate}</Badge>}
                    {!agreement.endDate && <Badge variant="outline" className="text-[10px]">Ongoing</Badge>}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  {agreement.status === "accepted" ? (
                    <div className="flex items-center gap-1.5 text-green-600">
                      <CheckCircle2 className="h-5 w-5" />
                      <div className="text-right">
                        <p className="text-sm font-medium">Waa la aqbalay — Accepted</p>
                        <p className="text-xs text-muted-foreground">By: {agreement.acceptedName}</p>
                        {agreement.acceptedAt && <p className="text-xs text-muted-foreground">{new Date(agreement.acceptedAt).toLocaleString()}</p>}
                      </div>
                    </div>
                  ) : agreement.status === "pending" ? (
                    <div className="flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                      <span className="text-sm font-medium text-amber-600">Sugaya ansixintaada — Awaiting acceptance</span>
                    </div>
                  ) : (
                    <Badge variant="outline">{agreement.status}</Badge>
                  )}
                  {agreement.status === "pending" && (
                    <Button size="sm" onClick={() => setAcceptOpen(true)}><Bil so="Aqbal Heshiiska" en="Accept Agreement" size="sm" className="flex-row gap-1" /></Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Agreement content */}
          <Card>
            <CardHeader><CardTitle className="text-sm flex items-center gap-2"><FileText className="h-4 w-4" />Qodobada heshiiska — Agreement Content</CardTitle></CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none text-sm"
                dangerouslySetInnerHTML={{ __html: agreement.contentHtml }}
                style={{ color: "var(--foreground)" }}
              />
            </CardContent>
          </Card>

          {/* Electronic signature notice */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <strong>Saxiixa Elektarooniga ah — Electronic agreement acceptance.</strong> Ansixintu maaha saxiixa xeer-baranteed oo dowladda ansixisay. Maamulku waxa uu kaa codsanayaa saxiixa lagu daro heshiis gaar ah. This is not a government-approved legal signature. The admin may require a separately signed contract.
            </AlertDescription>
          </Alert>
        </>
      )}

      {/* Accept dialog */}
      <Dialog open={acceptOpen} onOpenChange={setAcceptOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle><Bil so="Aqbal Heshiiska" en="Accept Agreement" size="lg" /></DialogTitle>
            <DialogDescription>
              Magacaaga buuxa gali si aad u xaqiijiso inaad heshiiska akhrido oo aad aqbashay. Enter your full name to confirm you have read and accepted this agreement.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label><Bil so="Magacaaga buuxa" en="Your Full Name" size="sm" /></Label>
              <Input
                value={acceptedName}
                onChange={e => { setAcceptedName(e.target.value); setNameError(""); }}
                placeholder="Magacaaga buuxa — Full name"
              />
              {nameError && <p className="text-xs text-destructive">{nameError}</p>}
            </div>
            <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground">
              <CheckCircle2 className="h-4 w-4 inline mr-1 text-primary" />
              "Waxaan akhristay oo aqbalay heshiiskaan." — "I have read and accepted this agreement."
            </div>
            <p className="text-xs text-muted-foreground">Taariikhda: {new Date().toLocaleString()}</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAcceptOpen(false)}>Ka noqo — Cancel</Button>
            <Button onClick={() => mutation.mutate()} disabled={mutation.isPending || !acceptedName.trim()}>
              {mutation.isPending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Waa la xaqiijinayaa…</> : "Xaqiiji oo aqbal — Confirm & Accept"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
