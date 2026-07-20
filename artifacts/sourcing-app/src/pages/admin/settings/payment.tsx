import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useGetPaymentSettings, useUpdatePaymentSettings, getGetPaymentSettingsQueryKey } from "@workspace/api-client-react";
import type { UpdatePaymentSettingsBody } from "@workspace/api-client-react";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { Loader2, Save, RefreshCw, AlertTriangle, BadgeDollarSign, Smartphone, MessageCircle, Phone, ExternalLink, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export default function PaymentSettingsPage() {
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useGetPaymentSettings();
  const updateMutation = useUpdatePaymentSettings();

  const [form, setForm] = useState<UpdatePaymentSettingsBody & { whatsappNumber?: string | null }>({});
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Sync form with loaded settings
  useEffect(() => {
    if (!settings) return;
    setForm({
      privateZaadEnabled: settings.privateZaadEnabled,
      privateZaadName: settings.privateZaadName ?? "",
      privateZaadNumber: settings.privateZaadNumber ?? "",
      privateZaadUsdCode: settings.privateZaadUsdCode ?? "",
      privateZaadSlsCode: settings.privateZaadSlsCode ?? "",
      businessZaadEnabled: settings.businessZaadEnabled,
      businessZaadName: settings.businessZaadName ?? "",
      businessZaadNumber: settings.businessZaadNumber ?? "",
      businessZaadUsdCode: settings.businessZaadUsdCode ?? "",
      businessZaadSlsCode: settings.businessZaadSlsCode ?? "",
      whatsappNumber: (settings as any).whatsappNumber ?? "",
      usdToSlsRate: settings.usdToSlsRate ?? undefined,
      exchangeFee: settings.exchangeFee ?? 0,
      roundingRule: (settings.roundingRule as any) ?? "none",
      instructionsEn: settings.instructionsEn ?? "",
      instructionsSo: settings.instructionsSo ?? "",
    });
    setIsDirty(false);
  }, [settings]);

  const set = (key: keyof UpdatePaymentSettingsBody, value: any) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateMutation.mutateAsync({ data: form });
      queryClient.invalidateQueries({ queryKey: getGetPaymentSettingsQueryKey() });
      setIsDirty(false);
      toast.success("Payment settings saved.");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const rateWarning = !form.usdToSlsRate || form.usdToSlsRate <= 0;

  return (
    <div className="max-w-4xl">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payment Methods</h1>
          <p className="text-muted-foreground mt-1">
            Configure ZAAD accounts, exchange rates, and payment instructions.
          </p>
        </div>
        <Button
          disabled={!isDirty || isSaving}
          onClick={handleSave}
          className="gap-2"
          size="lg"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isSaving ? "Saving…" : "Save Changes"}
        </Button>
      </div>

      <div className="space-y-6">
        {/* ── WhatsApp Support Number ── */}
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-emerald-100 flex items-center justify-center">
                <MessageCircle className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <CardTitle>WhatsApp Support Number</CardTitle>
                <CardDescription>
                  Used by every "Ask for Price / Weydii Qiimaha" button on the site. Change it here — no code deployment needed.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="max-w-sm space-y-1.5">
              <Label>WhatsApp Number (digits only, no + or spaces)</Label>
              <Input
                value={(form as any).whatsappNumber ?? ""}
                onChange={e => set("whatsappNumber" as any, e.target.value.replace(/\D/g, ""))}
                placeholder="e.g. 252633873279"
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Enter in international format without the + sign.{" "}
                {(form as any).whatsappNumber
                  ? <>Preview: <a href={`https://wa.me/${(form as any).whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="text-emerald-600 underline">wa.me/{(form as any).whatsappNumber}</a></>
                  : "e.g. 252633873279 for +252 63 3873279"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* ── Private ZAAD ── */}
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Smartphone className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle>Private ZAAD</CardTitle>
                  <CardDescription>Personal mobile money account (code 220)</CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="privateEnabled" className="text-sm text-muted-foreground">
                  {form.privateZaadEnabled ? "Enabled" : "Disabled"}
                </Label>
                <Switch
                  id="privateEnabled"
                  checked={!!form.privateZaadEnabled}
                  onCheckedChange={v => set("privateZaadEnabled", v)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Recipient Name</Label>
                <Input
                  value={form.privateZaadName ?? ""}
                  onChange={e => set("privateZaadName", e.target.value)}
                  placeholder="e.g. Cabdirisaaq Maxamed Caadur"
                />
              </div>
              <div className="space-y-1.5">
                <Label>ZAAD Number</Label>
                <Input
                  value={form.privateZaadNumber ?? ""}
                  onChange={e => set("privateZaadNumber", e.target.value)}
                  placeholder="e.g. 3842995"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>USD USSD Code</Label>
                <Input
                  value={form.privateZaadUsdCode ?? ""}
                  onChange={e => set("privateZaadUsdCode", e.target.value)}
                  placeholder="*880*<number>#"
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">Code customers dial to send USD</p>
              </div>
              <div className="space-y-1.5">
                <Label>Somaliland Shilling USSD Code</Label>
                <Input
                  value={form.privateZaadSlsCode ?? ""}
                  onChange={e => set("privateZaadSlsCode", e.target.value)}
                  placeholder="*220*<number>#"
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">Code customers dial to send SLS</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Business ZAAD ── */}
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                  <BadgeDollarSign className="h-5 w-5 text-amber-700 dark:text-amber-400" />
                </div>
                <div>
                  <CardTitle>Business ZAAD</CardTitle>
                  <CardDescription>Business account (code 223)</CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="businessEnabled" className="text-sm text-muted-foreground">
                  {form.businessZaadEnabled ? "Enabled" : "Disabled"}
                </Label>
                <Switch
                  id="businessEnabled"
                  checked={!!form.businessZaadEnabled}
                  onCheckedChange={v => set("businessZaadEnabled", v)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Recipient Name</Label>
                <Input
                  value={form.businessZaadName ?? ""}
                  onChange={e => set("businessZaadName", e.target.value)}
                  placeholder="Business name"
                />
              </div>
              <div className="space-y-1.5">
                <Label>ZAAD Number</Label>
                <Input
                  value={form.businessZaadNumber ?? ""}
                  onChange={e => set("businessZaadNumber", e.target.value)}
                  placeholder="Business ZAAD number"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>USD USSD Code</Label>
                <Input
                  value={form.businessZaadUsdCode ?? ""}
                  onChange={e => set("businessZaadUsdCode", e.target.value)}
                  placeholder="*880*<number>#"
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Somaliland Shilling USSD Code</Label>
                <Input
                  value={form.businessZaadSlsCode ?? ""}
                  onChange={e => set("businessZaadSlsCode", e.target.value)}
                  placeholder="*223*<number>#"
                  className="font-mono"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Exchange Rate ── */}
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Exchange Rate & Conversion</CardTitle>
                <CardDescription>
                  Used to convert USD quotation totals to Somaliland Shillings.
                  {settings?.rateUpdatedAt && (
                    <span className="ml-2 text-xs">
                      Last updated: {format(new Date(settings.rateUpdatedAt), "MMM d, yyyy HH:mm")}
                    </span>
                  )}
                </CardDescription>
              </div>
              {rateWarning && (
                <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50 gap-1.5">
                  <AlertTriangle className="h-3 w-3" />
                  Rate not set
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-5">
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>USD → SLS Rate</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">1 USD =</span>
                  <Input
                    type="number"
                    min="1"
                    step="any"
                    value={form.usdToSlsRate ?? ""}
                    onChange={e => set("usdToSlsRate", e.target.value ? Number(e.target.value) : null)}
                    placeholder="e.g. 10500"
                    className="pl-16 font-mono"
                  />
                </div>
                <p className="text-xs text-muted-foreground">Somaliland Shillings per 1 USD</p>
              </div>
              <div className="space-y-1.5">
                <Label>Exchange Fee / Adjustment (SLS)</Label>
                <Input
                  type="number"
                  min="0"
                  step="any"
                  value={form.exchangeFee ?? ""}
                  onChange={e => set("exchangeFee", e.target.value ? Number(e.target.value) : 0)}
                  placeholder="0"
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground">Added to the converted amount</p>
              </div>
              <div className="space-y-1.5">
                <Label>Rounding Rule</Label>
                <Select
                  value={form.roundingRule ?? "none"}
                  onValueChange={v => set("roundingRule", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No rounding</SelectItem>
                    <SelectItem value="nearest_100">Nearest 100</SelectItem>
                    <SelectItem value="nearest_1000">Nearest 1,000</SelectItem>
                    <SelectItem value="up_100">Round up to 100</SelectItem>
                    <SelectItem value="up_1000">Round up to 1,000</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Live preview */}
            {form.usdToSlsRate && form.usdToSlsRate > 0 && (
              <div className="bg-muted/40 border rounded-lg p-4 text-sm space-y-2">
                <p className="font-medium text-muted-foreground text-xs uppercase tracking-wide">Conversion Preview (example: $32.50)</p>
                {(() => {
                  const raw = 32.5 * form.usdToSlsRate! + (form.exchangeFee ?? 0);
                  const rounded = applyRounding(raw, form.roundingRule ?? "none");
                  return (
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Exact amount</span>
                        <span className="font-mono">{raw.toLocaleString()} SLS</span>
                      </div>
                      {rounded !== raw && (
                        <div className="flex justify-between font-semibold">
                          <span>Payable (rounded)</span>
                          <span className="font-mono text-primary">{rounded.toLocaleString()} SLS</span>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Instructions ── */}
        <Card>
          <CardHeader className="border-b">
            <CardTitle>Payment Instructions</CardTitle>
            <CardDescription>
              Shown to customers on the payment screen. Keep it clear and concise.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-1.5">
              <Label>English Instructions</Label>
              <Textarea
                rows={4}
                value={form.instructionsEn ?? ""}
                onChange={e => set("instructionsEn", e.target.value)}
                placeholder="e.g. Send the exact amount shown in the app. After payment, take a screenshot of the ZAAD confirmation and upload it below."
              />
            </div>
            <div className="space-y-1.5">
              <Label>Somali Instructions (Af-Soomaali)</Label>
              <Textarea
                rows={4}
                value={form.instructionsSo ?? ""}
                onChange={e => set("instructionsSo", e.target.value)}
                placeholder="e.g. Dir lacagta saxda ah ee aad ku aragto abka. Ka dib lacag-bixinta, qaado sawir shaashadda xaqiijinta ZAAD oo soo rar."
              />
            </div>
          </CardContent>
        </Card>

        <Separator />

        <div className="flex justify-end pb-8">
          <Button
            disabled={!isDirty || isSaving}
            onClick={handleSave}
            size="lg"
            className="gap-2 min-w-40"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isSaving ? "Saving…" : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function applyRounding(value: number, rule: string): number {
  switch (rule) {
    case "nearest_100": return Math.round(value / 100) * 100;
    case "nearest_1000": return Math.round(value / 1000) * 1000;
    case "up_100": return Math.ceil(value / 100) * 100;
    case "up_1000": return Math.ceil(value / 1000) * 1000;
    default: return value;
  }
}
