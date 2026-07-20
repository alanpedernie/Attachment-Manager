import { useQuery } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { MessageCircle } from "lucide-react";

const BASE = import.meta.env.BASE_URL;

export interface WaContact {
  id: number;
  nameSo: string;
  nameEn: string;
  number: string;
  enabled: boolean;
  isDefault: boolean;
  region: string | null;
  sortOrder: number;
}

export function useWaContacts() {
  return useQuery<WaContact[]>({
    queryKey: ["public-wa-contacts"],
    queryFn: async () => {
      const res = await fetch(`${BASE}api/settings/whatsapp-contacts`);
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });
}

const FLAG: Record<string, string> = {
  somaliland: "🇸🇴",
  denmark: "🇩🇰",
  global: "🌍",
};

export function formatWaDisplay(digits: string) {
  const d = digits.replace(/\D/g, "");
  if (d.startsWith("252") && d.length >= 12) return `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5)}`;
  if (d.startsWith("45")) return `+${d.slice(0, 2)} ${d.slice(2)}`;
  return `+${d}`;
}

export function WhatsAppPicker({
  open,
  onOpenChange,
  message,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** Pre-filled WhatsApp message (plain text, NOT encoded) */
  message: string;
}) {
  const { data: contacts = [], isLoading } = useWaContacts();
  const enabled = contacts.filter((c) => c.enabled).sort((a, b) => a.sortOrder - b.sortOrder);

  const handleContact = (number: string) => {
    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/${number}?text=${encoded}`, "_blank");
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl pb-safe-area-inset-bottom pb-8 max-h-[85dvh] overflow-y-auto">
        <SheetTitle className="sr-only">Dooro WhatsApp contact</SheetTitle>

        <div className="pt-1">
          {/* Drag handle */}
          <div className="mx-auto w-10 h-1 rounded-full bg-muted mb-5" />

          <div className="flex items-center gap-2 mb-1 px-1">
            <div className="h-8 w-8 rounded-xl bg-emerald-100 flex items-center justify-center">
              <MessageCircle className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="font-bold text-base">WhatsApp — Dooro xiriiriye</p>
          </div>
          <p className="text-xs text-muted-foreground mb-5 px-1">Choose which team to message / Kooxda aad rabto dooro</p>

          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-[72px] rounded-2xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : enabled.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Ma jiraan xiriiriyeyaal / No contacts available</p>
          ) : (
            <div className="space-y-2.5">
              {enabled.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleContact(c.number)}
                  className="w-full flex items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 active:scale-[0.98] transition-all px-4 py-3.5 text-left"
                >
                  <span className="text-2xl leading-none shrink-0">{FLAG[c.region ?? "global"] ?? "📞"}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-emerald-900 leading-tight">{c.nameSo}</p>
                    <p className="text-xs text-emerald-700">{c.nameEn}</p>
                    <p className="text-xs text-emerald-600 font-mono mt-0.5">{formatWaDisplay(c.number)}</p>
                  </div>
                  <div className="h-9 w-9 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0">
                    <MessageCircle className="h-4 w-4 text-white" />
                  </div>
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="mt-4 w-full text-xs text-muted-foreground py-2 hover:text-foreground transition-colors"
          >
            Ka bax / Cancel
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
