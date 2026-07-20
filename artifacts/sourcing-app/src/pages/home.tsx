import { useAuth } from "@/hooks/useAuth";
import { usePageMeta } from "@/hooks/usePageMeta";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useCallback, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { WhatsAppPicker } from "@/components/WhatsAppPicker";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { authedFetch } from "@/lib/authed-fetch";
import {
  Package, Plane, Ship, Zap, TrendingDown, CheckCircle2, ShieldCheck,
  ChevronRight, Shirt, Footprints, BriefcaseBusiness, Tv, Sofa,
  CircleDollarSign, Cog, BrickWall, Sparkles, LayoutGrid, HelpCircle,
  Search, BadgeCheck, Wallet, Truck, Globe, Users, Star, HeadphonesIcon,
  PackageCheck, Menu, X, Camera, Loader2, Heart, Phone, Mail, Gift, Bell, MessageCircle,
  ClipboardList, BookmarkCheck, History, Zap as ZapIcon, Tag,
  ArrowRight,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL;

const imgUrl = (path: string | null | undefined): string | null => {
  if (!path) return null;
  if (path.startsWith("/objects/")) return `${BASE}api/gallery/image${path}`;
  return path;
};

// ─── Build a register link that preserves context ─────────────────────────
const registerHref = (returnTo?: string) =>
  returnTo ? `/register?returnTo=${encodeURIComponent(returnTo)}` : "/register";

// ─── Constants ───────────────────────────────────────────────────────────────

const PLATFORMS = [
  { name: "Alibaba",       color: "#FF6A00", bg: "#FF6A0018", letter: "A" },
  { name: "AliExpress",    color: "#FF6A00", bg: "#FF6A0018", letter: "AE" },
  { name: "Amazon",        color: "#FF9900", bg: "#FF990018", letter: "a" },
  { name: "SHEIN",         color: "#1a1a1a", bg: "#1a1a1a10", letter: "S" },
  { name: "Other Website", color: "#6366f1", bg: "#6366f118", letter: "?" },
];

const CATEGORY_ROW = [
  { so: "Alaab Cusub",     en: "New Arrivals",    emoji: "✨", slug: "new_arrivals",   grad: "from-amber-400 to-yellow-300",    text: "text-amber-900" },
  { so: "Aroos & Meher",   en: "Wedding & Bridal", emoji: "💍", slug: "wedding",        grad: "from-pink-400 to-rose-400",       text: "text-white" },
  { so: "Xidho Dumar",     en: "Women's Fashion",  emoji: "👗", slug: "womens_fashion", grad: "from-purple-500 to-violet-400",   text: "text-white" },
  { so: "Xidho Rag",       en: "Men's Fashion",    emoji: "👔", slug: "mens_fashion",   grad: "from-blue-600 to-indigo-500",     text: "text-white" },
  { so: "Qurxin",          en: "Beauty",            emoji: "💄", slug: "beauty",         grad: "from-fuchsia-400 to-pink-400",    text: "text-white" },
  { so: "Kabo",            en: "Shoes",             emoji: "👟", slug: "shoes",          grad: "from-emerald-500 to-teal-400",    text: "text-white" },
  { so: "Elektiroonig",    en: "Electronics",       emoji: "📱", slug: "electronics",    grad: "from-cyan-500 to-sky-400",        text: "text-white" },
  { so: "Guryaha",         en: "Home & Living",     emoji: "🏠", slug: "furniture",      grad: "from-orange-400 to-amber-400",    text: "text-white" },
];

const SHIPPING = [
  { en: "Air Freight",     so: "Diyaaradda",            desc_so: "Dhaqso u gaarsiinta diyaaradda",       icon: Plane,       color: "text-sky-600",     bg: "bg-sky-50",     border: "border-sky-200" },
  { en: "Sea Freight",     so: "Markabka",              desc_so: "Rakaab jaban oo badda ah",              icon: Ship,        color: "text-blue-600",    bg: "bg-blue-50",    border: "border-blue-200" },
  { en: "Cheapest Option", so: "Xulashada ugu jaban",   desc_so: "Wadada ugu jaban baan dooranaa",        icon: TrendingDown, color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200" },
  { en: "Fastest Option",  so: "Ugu Dhaqsaha badan",    desc_so: "Wadada ugu dhaqsaha badan baan dooranaa", icon: Zap,       color: "text-amber-600",   bg: "bg-amber-50",   border: "border-amber-200" },
];

const PAYMENTS = [
  { name: "Zaad",       color: "#e53935", logo: "Z" },
  { name: "eDahab",     color: "#1e88e5", logo: "eD" },
  { name: "EVC Plus",   color: "#43a047", logo: "EVC" },
  { name: "Visa",       color: "#1a1f71", logo: "VISA" },
  { name: "Mastercard", color: "#eb001b", logo: "MC" },
];

const SERVICES = [
  { icon: Search,     so: "Alaab Raadinta",        en: "Product Sourcing",   desc_so: "Waxaan kaa caawinnaa helitaanka alaabta saxda ah iyo iibiyeyaasha lagu kalsoon yahay.",    desc_en: "We help you find exactly the right products from verified, trusted suppliers." },
  { icon: BadgeCheck, so: "Hubinta Dalabka",        en: "Order Verification", desc_so: "Waxaan xaqiijinnaa faahfaahinta, qiimaha iyo iibiyaha ka hor lacag-bixinta.",            desc_en: "We verify details, pricing and the supplier before you pay a single shilling." },
  { icon: Wallet,     so: "Lacag-bixin Ammaan ah",  en: "Secure Payment",     desc_so: "Waxaan kuu fududeynaa nidaam lacag-bixin oo cad oo ammaan ah.",                          desc_en: "We facilitate a transparent, secure payment process with no hidden surprises." },
  { icon: Truck,      so: "Gaarsiin Lagu Kalsoonaan Karo", en: "Reliable Delivery", desc_so: "Waxaan isku dubbaridnaa raridda iyo gaarsiinta alaabtaada Somaliland.",             desc_en: "We coordinate shipping and local delivery of your goods straight to Somaliland." },
];

const STEPS = [
  { n: "01", so: "Soo dir sawirka ama faahfaahinta alaabta.",                 en: "Send us the product photo or full description." },
  { n: "02", so: "Wakiilkayagu wuxuu raadiyaa iibiyeyaasha lagu kalsoon yahay.", en: "Our team sources from verified suppliers and checks quality." },
  { n: "03", so: "Hel qiimaha guud oo cad — kharash qarsoon ma jiro.",          en: "Receive a transparent quote — no hidden costs." },
  { n: "04", so: "Oggolow, bixi lacagta si ammaan ah.",                         en: "Approve and pay securely via your preferred method." },
  { n: "05", so: "Nala soco gaarsiinta — ilaa albaabkaaga la gaarsiiyaa.",      en: "Track delivery every step of the way, straight to your door." },
];

const WHY_US = [
  { icon: BadgeCheck,     so: "Qiime cad — kharash qarsoon ma jiro",    en: "Transparent pricing — no hidden costs" },
  { icon: ShieldCheck,    so: "Iibiyeyaal xaqiijisan",                   en: "Verified, trusted suppliers" },
  { icon: HeadphonesIcon, so: "Taageero Soomaali iyo Ingiriisi",         en: "Somali and English customer support" },
  { icon: PackageCheck,   so: "Raadraac dalabka — talaabba talaabba",    en: "Order tracking from purchase to door" },
  { icon: Users,          so: "Wakiillo maxalliga ah",                    en: "Local agents across Somaliland" },
  { icon: Star,           so: "Kaalmo buuxda — dalabka ilaa gaarsiinta", en: "Full assistance from request to delivery" },
];

const CITIES = [
  "Hargeisa","Berbera","Burao","Borama","Erigavo","Zeila","Las Anod",
  "Sheikh","Odweyne","Gabiley","Lughaye","Baki","Arabsiyo","Other",
];

// Carousel sections (after the Recommended grid)
const GALLERY_SECTIONS: Array<{
  key: string; titleSo: string; titleEn: string; emoji: string;
  params: Record<string, string>; viewAllHref: string;
  accent: string; accentLight: string; accentBorder: string; accentText: string;
}> = [
  { key: "new_arrivals",   titleSo: "Alaab Cusub",         titleEn: "New Arrivals",       emoji: "✨", params: { category: "new_arrivals" },  viewAllHref: "/gallery?category=new_arrivals",   accent: "from-amber-500 to-yellow-400",   accentLight: "bg-amber-50",  accentBorder: "border-amber-200",  accentText: "text-amber-700" },
  { key: "wedding",        titleSo: "Aroos & Meher",        titleEn: "Wedding & Bridal",   emoji: "💍", params: { category: "wedding" },        viewAllHref: "/gallery?category=wedding",         accent: "from-pink-500 to-rose-400",      accentLight: "bg-rose-50",   accentBorder: "border-rose-200",   accentText: "text-rose-700" },
  { key: "womens_fashion", titleSo: "Xidhada Dumarka",      titleEn: "Women's Fashion",    emoji: "👗", params: { category: "womens_fashion" }, viewAllHref: "/gallery?category=womens_fashion",  accent: "from-purple-500 to-violet-400",  accentLight: "bg-purple-50", accentBorder: "border-purple-200", accentText: "text-purple-700" },
  { key: "trending",       titleSo: "Alaabta Caanka ah",    titleEn: "Trending Now",       emoji: "🔥", params: { tag: "trending" },            viewAllHref: "/gallery",                          accent: "from-orange-500 to-amber-400",   accentLight: "bg-orange-50", accentBorder: "border-orange-200", accentText: "text-orange-700" },
  { key: "premium",        titleSo: "Xulasho Premium ah",   titleEn: "Premium Collection", emoji: "💎", params: { featured: "true" },           viewAllHref: "/gallery",                          accent: "from-[#1e2d5a] to-indigo-600",  accentLight: "bg-indigo-50", accentBorder: "border-indigo-200", accentText: "text-indigo-700" },
];

const TAG_BADGES: Record<string, { emoji: string; label: string; bg: string }> = {
  trending:      { emoji: "🔥", label: "Trending",      bg: "bg-orange-500" },
  best_seller:   { emoji: "⭐", label: "Best Seller",   bg: "bg-amber-500" },
  new_arrival:   { emoji: "🆕", label: "New",           bg: "bg-blue-500" },
  premium:       { emoji: "💎", label: "Premium",       bg: "bg-purple-600" },
  flash_deal:    { emoji: "⚡", label: "Flash Deal",    bg: "bg-red-500" },
  most_ordered:  { emoji: "❤️", label: "Popular",       bg: "bg-pink-500" },
  fast_shipping: { emoji: "🚚", label: "Fast Ship",     bg: "bg-emerald-500" },
  limited_offer: { emoji: "🎁", label: "Limited",       bg: "bg-teal-500" },
};

const SOURCING_BADGES = [
  { flag: "🇨🇳", label: "China" },
  { flag: "🇹🇷", label: "Türkiye" },
  { flag: "🇦🇪", label: "Dubai" },
  { flag: "🇸🇱", label: "Somaliland" },
  { flag: "🌍", label: "Global Sourcing" },
];

const POPUP_BENEFITS = [
  { icon: ClipboardList,  so: "La soco codsiyada qiimaha",       en: "Track price requests" },
  { icon: Bell,           so: "Hel qiimeyaasha iyo jawaabaha",   en: "Receive quotations and replies" },
  { icon: BookmarkCheck,  so: "Kaydi alaabta aad jeceshahay",    en: "Save favourite products" },
  { icon: History,        so: "Arag taariikhda dalabyada",       en: "View your order history" },
  { icon: ZapIcon,        so: "Dalbo si dhakhso leh marka xigta", en: "Order faster next time" },
  { icon: Tag,            so: "Hel dalabyo gaar u ah xubnaha",   en: "Receive member-only offers" },
];

// ─── Image compression ────────────────────────────────────────────────────────

async function compressImage(file: File, maxPx = 1400, quality = 0.82): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width  = Math.round(img.width  * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => resolve(blob ?? file), "image/jpeg", quality);
    };
    img.onerror = () => resolve(file);
    img.src = URL.createObjectURL(file);
  });
}

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface HomeProduct {
  id: string;
  slug: string;
  name?: string | null;
  nameSo?: string | null;
  coverImage?: string | null;
  price?: number | null;
  tags?: string[];
  isFavorited?: boolean;
}

interface PreviewFile {
  id: string;
  preview: string;
  file: File;
}

// ─── Session favourites (guest) ──────────────────────────────────────────────

function useSessionFavorites() {
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    try {
      const stored = sessionStorage.getItem("guest_favorites");
      return stored ? new Set<string>(JSON.parse(stored)) : new Set<string>();
    } catch { return new Set<string>(); }
  });

  const toggle = useCallback((slug: string) => {
    setFavorites((prev) => {
      const next = new Set<string>(prev);
      if (next.has(slug)) next.delete(slug); else next.add(slug);
      try { sessionStorage.setItem("guest_favorites", JSON.stringify([...next])); } catch {}
      return next;
    });
  }, []);

  return { favorites, toggle };
}

// ─── Quick Inquiry Modal ──────────────────────────────────────────────────────

function QuickInquiryModal({ product, open, onClose }: {
  product: HomeProduct | null; open: boolean; onClose: () => void;
}) {
  const { user } = useAuth();
  const isLoggedIn = !!user;
  const [phone,    setPhone]    = useState((user as any)?.phoneNumber ?? "");
  const [email,    setEmail]    = useState(user?.email ?? "");
  const [preferredContact, setPreferredContact] = useState<"phone"|"email"|"inbox">(isLoggedIn ? "inbox" : "phone");
  const [quantity, setQuantity] = useState("1");
  const [size,     setSize]     = useState("");
  const [color,    setColor]    = useState("");
  const [message,  setMessage]  = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done,     setDone]     = useState(false);
  const [ref,      setRef]      = useState("");
  const [contactConfirmation, setContactConfirmation] = useState("");
  const [waPickerOpen, setWaPickerOpen] = useState(false);

  // Sync when user logs in mid-session
  useEffect(() => {
    if (user) { setEmail(user.email ?? ""); setPreferredContact("inbox"); }
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) setTimeout(() => {
      setDone(false); setRef(""); setMessage(""); setQuantity("1");
      setSize(""); setColor(""); setContactConfirmation("");
    }, 300);
  }, [open]);

  const displayName = product?.name?.trim() || product?.nameSo?.trim() || null;
  const cover = imgUrl(product?.coverImage);

  // Auto-update preferredContact when guest toggles phone/email fields
  const handlePhoneChange = (v: string) => {
    setPhone(v);
    if (!isLoggedIn && !email.trim()) setPreferredContact("phone");
  };
  const handleEmailChange = (v: string) => {
    setEmail(v);
    if (!isLoggedIn && !phone.trim()) setPreferredContact("email");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!isLoggedIn && !phone.trim() && !email.trim()) {
      toast.error("Fadlan geli lambarka telefoonka ama iimaylka si aan kuugu soo dirno qiimaha. / Please enter a phone number or email so we can send you the quotation.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${BASE}api/gallery/${product.slug}/inquiry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerPhone: phone.trim() || undefined,
          customerEmail: email.trim() || undefined,
          preferredContact,
          quantity: Math.max(1, parseInt(quantity) || 1),
          size: size.trim() || undefined,
          color: color.trim() || undefined,
          customerNotes: message.trim() || undefined,
        }),
      });
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error((e as any).error ?? "Failed"); }
      const data = await res.json();
      setRef(data.ref ?? "");
      setContactConfirmation(data.contactConfirmation ?? "");
      setDone(true);
    } catch (err: any) {
      toast.error(err.message ?? "Khalad ayaa dhacay / Something went wrong");
    } finally { setSubmitting(false); }
  };

  const bothFilled = !isLoggedIn && phone.trim().length > 0 && email.trim().length > 0;

  const waMsg = `Salaan!\nCodsigayga / My request: ${ref || ""}\nAlaabta: ${displayName || ""}\nXiriirka: ${typeof window !== "undefined" ? window.location.origin : ""}${BASE}gallery/${product?.slug || ""}`;

  return (
    <>
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm rounded-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            {done ? "✅ Codsigaaga la helay!" : "Weydii Qiimaha / Ask for Price"}
          </DialogTitle>
        </DialogHeader>

        {done ? (
          <div className="space-y-4 py-2 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7 text-emerald-600" />
            </div>
            <div>
              <p className="font-bold text-emerald-800">Codsigaaga la helay!</p>
              <p className="text-sm text-muted-foreground">Your inquiry has been received.</p>
            </div>
            {ref && <p className="text-sm bg-gray-100 rounded-xl px-4 py-2 font-mono font-bold tracking-wider">{ref}</p>}
            {contactConfirmation && (
              <p className="text-xs text-muted-foreground px-2">{contactConfirmation}</p>
            )}
            {!isLoggedIn && (
              <div className="bg-blue-50 border border-blue-100 rounded-2xl px-4 py-3 text-left space-y-1.5">
                <p className="text-xs text-blue-900 font-semibold">Samee akoon bilaash ah</p>
                <p className="text-xs text-blue-700">si aad ula socoto codsigan iyo jawaabaha.</p>
                <p className="text-xs text-blue-600">Create a free account to track this request and receive replies in your Dalbo Inbox.</p>
                <Link href="/auth/register">
                  <Button size="sm" variant="outline" className="mt-1 rounded-full border-blue-300 text-blue-700 hover:bg-blue-50 text-xs">
                    Samee Akoon / Create Account
                  </Button>
                </Link>
              </div>
            )}
            {/* WhatsApp follow-up: let customer choose which team to contact */}
            <Button
              type="button"
              variant="outline"
              className="w-full rounded-full border-emerald-300 text-emerald-700 hover:bg-emerald-50"
              onClick={() => setWaPickerOpen(true)}
            >
              <MessageCircle className="mr-2 h-4 w-4" />
              WhatsApp — Xiriiri / Contact Us
            </Button>
            <Button className="w-full rounded-full" onClick={onClose}>Xidh / Close</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Product preview */}
            {product && (
              <div className="flex items-center gap-3 bg-gray-50 rounded-2xl p-3">
                <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-gray-200">
                  {cover
                    ? <img src={cover} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center"><Package className="w-6 h-6 text-gray-400" /></div>}
                </div>
                <div className="flex-1 min-w-0">
                  {displayName
                    ? <p className="font-semibold text-sm line-clamp-2">{displayName}</p>
                    : <p className="text-sm italic text-muted-foreground">Alaab Cusub / New Arrival</p>}
                  <p className="text-xs text-amber-600 font-semibold mt-0.5">Qiimaha Weydii / Price on Request</p>
                </div>
              </div>
            )}

            {/* Contact — logged-in users see their account info */}
            {isLoggedIn ? (
              <div className="bg-emerald-50 rounded-2xl px-4 py-3 space-y-0.5">
                <p className="text-xs text-emerald-800 font-semibold">Koontadaada / Signed in account</p>
                {user?.email && <p className="text-xs text-emerald-700">✉️ {user.email}</p>}
                <p className="text-xs text-emerald-500 mt-1">Jawaabta waxaad ku hesho Dalbo Inbox-kaaga / Reply will appear in your Dalbo Inbox.</p>
              </div>
            ) : (
              /* Guest contact fields — at least one required */
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">Xiriir / Contact — geli mid ama labada / provide at least one</p>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input type="tel" placeholder="Taleefan / Phone: +252 63 000 0000"
                    value={phone} onChange={(e) => handlePhoneChange(e.target.value)}
                    className="pl-9 rounded-full text-sm" />
                </div>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input type="email" placeholder="Iimayl / Email: name@example.com"
                    value={email} onChange={(e) => handleEmailChange(e.target.value)}
                    className="pl-9 rounded-full text-sm" />
                </div>
                {/* Preferred contact selector — only shown when both are filled */}
                {bothFilled && (
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Sida ugu wanaagsana / Preferred reply method</p>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => setPreferredContact("phone")}
                        className={`flex-1 py-1.5 rounded-full text-xs font-semibold border transition-colors ${preferredContact === "phone" ? "bg-[#1e2d5a] text-white border-[#1e2d5a]" : "border-gray-300 text-gray-600 hover:border-gray-400"}`}>
                        📞 Phone
                      </button>
                      <button type="button" onClick={() => setPreferredContact("email")}
                        className={`flex-1 py-1.5 rounded-full text-xs font-semibold border transition-colors ${preferredContact === "email" ? "bg-[#1e2d5a] text-white border-[#1e2d5a]" : "border-gray-300 text-gray-600 hover:border-gray-400"}`}>
                        ✉️ Email
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quantity + Size + Color */}
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-muted-foreground">Qty</Label>
                <Input type="number" min="1" value={quantity}
                  onChange={(e) => setQuantity(e.target.value)} className="rounded-full text-sm h-9" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-muted-foreground">Xajmi / Size</Label>
                <Input placeholder="e.g. M, L" value={size}
                  onChange={(e) => setSize(e.target.value)} className="rounded-full text-sm h-9" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold text-muted-foreground">Midab / Color</Label>
                <Input placeholder="e.g. Red" value={color}
                  onChange={(e) => setColor(e.target.value)} className="rounded-full text-sm h-9" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-semibold">Farriin / Message <span className="text-muted-foreground font-normal text-xs">(ikhtiyaari / optional)</span></Label>
              <Textarea rows={2} placeholder="Xagga midabka, xajmiga, ama wax kale… / Any other details…"
                value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-xl resize-none text-sm" />
            </div>

            <Button type="submit"
              className="w-full bg-[#1e2d5a] hover:bg-[#16234a] text-white rounded-full font-bold py-5 text-sm"
              disabled={submitting}>
              {submitting ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Soo dir…</> : "📩 Weydii Qiimaha / Ask for Price"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
    <WhatsAppPicker open={waPickerOpen} onOpenChange={setWaPickerOpen} message={waMsg} />
    </>
  );
}

// ─── Product Card ─────────────────────────────────────────────────────────────

function HomeProductCardSkeleton() {
  return (
    <div className="flex-shrink-0 w-36 sm:w-40">
      <Skeleton className="w-full aspect-[3/4] rounded-2xl" />
      <div className="mt-2 space-y-1.5 px-0.5">
        <Skeleton className="h-3 w-3/4 rounded" />
        <Skeleton className="h-7 w-full rounded-full" />
      </div>
    </div>
  );
}

function HomeProductCard({
  product, onAskPrice, onFavorite, isFavorited,
}: {
  product: HomeProduct;
  onAskPrice: (p: HomeProduct) => void;
  onFavorite: (p: HomeProduct) => void;
  isFavorited: boolean;
}) {
  const primaryTag = product.tags?.[0];
  const badge = primaryTag ? TAG_BADGES[primaryTag] : null;
  const displayName = product.name?.trim() || null;
  const src = imgUrl(product.coverImage);

  return (
    <div className="flex-shrink-0 w-36 sm:w-40 group">
      <div className="relative overflow-hidden rounded-2xl aspect-[3/4] bg-white shadow-sm group-hover:shadow-md transition-shadow border border-gray-100">
        {src ? (
          <Link href={`/gallery/${product.slug}`}>
            <img src={src} alt={displayName ?? "Alaab Cusub"}
              className="w-full h-full object-contain transition-opacity duration-300 group-hover:opacity-90"
              loading="lazy" />
          </Link>
        ) : (
          <Link href={`/gallery/${product.slug}`}>
            <div className="w-full h-full flex items-center justify-center p-4 bg-gradient-to-br from-gray-700 to-gray-900">
              <span className="text-white/90 font-semibold text-center text-xs leading-snug text-pretty">
                {displayName ?? "Alaab Cusub"}
              </span>
            </div>
          </Link>
        )}

        {/* Tag badge */}
        {badge && (
          <span className={`absolute top-2 left-2 ${badge.bg} text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 pointer-events-none`}>
            {badge.emoji}
          </span>
        )}

        {/* Heart */}
        <button
          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-sm transition-transform hover:scale-110 active:scale-95"
          onClick={(e) => { e.preventDefault(); onFavorite(product); }}
          aria-label="Favourite"
        >
          <Heart className={`w-3.5 h-3.5 transition-colors ${isFavorited ? "fill-red-500 text-red-500" : "text-gray-500"}`} />
        </button>

        {/* Bottom gradient overlay */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
      </div>

      <div className="mt-2 px-0.5 space-y-1.5">
        {displayName
          ? <p className="font-semibold text-xs leading-snug line-clamp-2 text-foreground">{displayName}</p>
          : <p className="text-xs italic text-muted-foreground">Alaab Cusub / New Arrival</p>}
        <button
          onClick={() => onAskPrice(product)}
          className="w-full text-xs font-bold py-1.5 px-2 rounded-full bg-[#1e2d5a] hover:bg-[#16234a] text-white transition-colors active:scale-95"
        >
          Weydii Qiimaha
        </button>
      </div>
    </div>
  );
}

// ─── Product Section ──────────────────────────────────────────────────────────

function ProductSection({
  titleSo, titleEn, emoji, params, viewAllHref, accent, accentLight, accentBorder, accentText,
  onAskPrice, onFavorite, sessionFavs, isAuthenticated,
}: {
  titleSo: string; titleEn: string; emoji: string;
  params: Record<string, string>; viewAllHref: string;
  accent: string; accentLight: string; accentBorder: string; accentText: string;
  onAskPrice: (p: HomeProduct) => void;
  onFavorite: (p: HomeProduct) => void;
  sessionFavs: Set<string>;
  isAuthenticated: boolean;
}) {
  const queryParams = new URLSearchParams({ limit: "8", ...params });
  const { data, isLoading } = useQuery<HomeProduct[]>({
    queryKey: ["home-section", params],
    queryFn: async () => {
      const res = await fetch(`${BASE}api/gallery?${queryParams}`);
      if (!res.ok) return [];
      return ((await res.json()).products ?? []) as HomeProduct[];
    },
    staleTime: 5 * 60_000,
  });

  const products = data ?? [];
  if (!isLoading && products.length === 0) return null;

  return (
    <section className="pb-8">
      {/* Coloured section header */}
      <div className={`${accentLight} ${accentBorder} border-b px-4 sm:px-6 py-3 flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <span className={`text-sm font-extrabold bg-gradient-to-r ${accent} bg-clip-text text-transparent`}>
            {emoji} {titleSo}
          </span>
          <span className={`hidden sm:inline text-xs font-medium ${accentText} opacity-70`}>/ {titleEn}</span>
        </div>
        <Link href={viewAllHref}
          className={`text-xs font-bold ${accentText} hover:opacity-80 flex items-center gap-0.5 shrink-0`}>
          Dhammaan <ChevronRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Carousel */}
      <div className="overflow-x-auto scrollbar-hide -mx-0 px-4 sm:px-6 pt-4">
        <div className="flex gap-3 w-max">
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => <HomeProductCardSkeleton key={i} />)
            : products.map((p) => (
                <HomeProductCard
                  key={p.id}
                  product={p}
                  onAskPrice={onAskPrice}
                  onFavorite={onFavorite}
                  isFavorited={isAuthenticated ? !!p.isFavorited : sessionFavs.has(p.slug)}
                />
              ))}
        </div>
      </div>
    </section>
  );
}

// ─── Compact Category Chips (secondary nav, shown BELOW recommended section) ──

function CompactCategoryChips() {
  return (
    <div className="bg-white border-b border-border/60">
      <div className="overflow-x-auto scrollbar-hide py-3 px-4 sm:px-6">
        <div className="flex gap-2 w-max items-center">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 mr-1 shrink-0">Qaybaha /</span>
          {CATEGORY_ROW.map((cat) => (
            <Link key={cat.slug} href={`/gallery?category=${cat.slug}`}>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all hover:shadow-sm active:scale-95 whitespace-nowrap bg-gradient-to-r ${cat.grad} text-white border-transparent`}>
                <span className="text-sm leading-none">{cat.emoji}</span>
                {cat.so}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Recommended Section (2-column grid, primary homepage section) ────────────
// Shows products marked "Show on Homepage" by admin, with fallback to featured.

function RecommendedSection({
  onAskPrice, onFavorite, sessionFavs, isAuthenticated,
}: {
  onAskPrice: (p: HomeProduct) => void;
  onFavorite: (p: HomeProduct) => void;
  sessionFavs: Set<string>;
  isAuthenticated: boolean;
}) {
  // Primary: products admin explicitly placed on homepage
  const { data: homepageProducts, isLoading: loadingHomepage } = useQuery<HomeProduct[]>({
    queryKey: ["home-recommended-homepage"],
    queryFn: async () => {
      const res = await fetch(`${BASE}api/gallery?showOnHomepage=true&limit=12&sort=display_order`);
      if (!res.ok) return [];
      return ((await res.json()).products ?? []) as HomeProduct[];
    },
    staleTime: 3 * 60_000,
  });

  // Fallback: newest products (always available so section always renders)
  const { data: newestProducts, isLoading: loadingNewest } = useQuery<HomeProduct[]>({
    queryKey: ["home-recommended-newest"],
    queryFn: async () => {
      const res = await fetch(`${BASE}api/gallery?sort=newest&limit=12`);
      if (!res.ok) return [];
      return ((await res.json()).products ?? []) as HomeProduct[];
    },
    staleTime: 5 * 60_000,
  });

  const isLoading = loadingHomepage && loadingNewest;
  const products = (homepageProducts?.length ?? 0) > 0
    ? (homepageProducts ?? [])
    : (newestProducts ?? []);

  if (!isLoading && products.length === 0) return null;

  return (
    <section className="bg-[#faf7f2] pt-5 pb-4">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="flex items-end justify-between mb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-600 mb-0.5">Kuu Gaar ah</p>
            <h2 className="text-lg sm:text-xl font-extrabold text-foreground leading-tight">
              Adiga Ayaa Loo Doortay
            </h2>
            <p className="text-xs text-muted-foreground font-medium">Recommended for You</p>
          </div>
          <Button asChild variant="outline" size="sm" className="rounded-full text-xs h-8 shrink-0">
            <Link href="/gallery">Dhammaan / View All <ChevronRight className="ml-1 h-3 w-3" /></Link>
          </Button>
        </div>

        {/* 2-column product grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex flex-col gap-2">
                  <Skeleton className="w-full aspect-[3/4] rounded-2xl" />
                  <Skeleton className="h-3 w-3/4 rounded" />
                  <Skeleton className="h-7 w-full rounded-full" />
                </div>
              ))
            : products.map((p) => (
                <HomeProductCard
                  key={p.id}
                  product={p}
                  onAskPrice={onAskPrice}
                  onFavorite={onFavorite}
                  isFavorited={isAuthenticated ? !!p.isFavorited : sessionFavs.has(p.slug)}
                />
              ))}
        </div>
      </div>
    </section>
  );
}

// ─── Member Benefit Banner ────────────────────────────────────────────────────

function MemberBenefitBanner({ returnTo }: { returnTo: string }) {
  const BANNER_BENEFITS = [
    { icon: ClipboardList, so: "La soco codsiyada",     en: "Track requests" },
    { icon: BookmarkCheck, so: "Kaydi alaabta",          en: "Save favourites" },
    { icon: Bell,          so: "Hel qiimeyaasha",        en: "Receive replies" },
    { icon: History,       so: "Taariikhda dalabyada",   en: "Order history" },
  ];

  return (
    <section className="py-0">
      <div className="relative overflow-hidden bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute -top-8 -right-8 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-8 -left-8 w-32 h-32 rounded-full bg-white/10 blur-2xl" />

        <div className="relative container mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            {/* Icon + text */}
            <div className="flex items-start gap-4 flex-1">
              <div className="h-12 w-12 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
                <Gift className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-white font-extrabold text-base leading-tight">
                  Samee akoon bilaash ah si aad ula socoto qiimeyaasha, fariimaha iyo dalabyada.
                </p>
                <p className="text-white/70 text-xs font-medium mt-0.5">
                  Create a free account to track quotations, messages, and orders.
                </p>
                {/* 4 icon benefits */}
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3">
                  {BANNER_BENEFITS.map((b) => {
                    const Icon = b.icon;
                    return (
                      <div key={b.en} className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center">
                          <Icon className="w-2.5 h-2.5 text-white" />
                        </div>
                        <span className="text-white/85 text-xs font-medium">{b.so}</span>
                        <span className="text-white/50 text-[10px]">/ {b.en}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col gap-2 shrink-0 sm:min-w-48">
              <Button asChild size="sm"
                className="bg-white text-emerald-700 hover:bg-white/90 font-bold rounded-full shadow-lg shadow-black/10">
                <Link href={registerHref(returnTo)}>
                  Samee Akoon Bilaash ah<br />
                  <span className="text-[10px] font-medium opacity-70">Create Free Account</span>
                </Link>
              </Button>
              <Button asChild size="sm" variant="ghost"
                className="text-white/80 hover:text-white hover:bg-white/15 rounded-full text-xs">
                <Link href="/customers">Wax Badan Baro / Learn More</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Member Benefit Popup ─────────────────────────────────────────────────────

function MemberBenefitPopup({ returnTo }: { returnTo: string }) {
  const [visible,   setVisible]   = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem("member_popup_shown")) return;
    const delay = 8000 + Math.random() * 4000; // 8–12 s
    const t = setTimeout(() => {
      setVisible(true);
      sessionStorage.setItem("member_popup_shown", "1");
    }, delay);
    return () => clearTimeout(t);
  }, []);

  const dismiss = () => {
    setDismissed(true);
    setTimeout(() => setVisible(false), 350);
  };

  if (!visible) return null;

  return (
    <div className={`fixed inset-x-0 bottom-0 z-50 transition-transform duration-350 ease-out
        ${dismissed ? "translate-y-full" : "translate-y-0"}`}>
      {/* Scrim */}
      <div className="h-8 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />

      <div className="relative bg-white rounded-t-3xl shadow-2xl shadow-black/20 overflow-hidden max-w-md mx-auto">
        {/* Gradient accent bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-emerald-400 to-purple-500" />

        {/* Decorative glow blobs */}
        <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-amber-200/40 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-6 -left-6  w-24 h-24 rounded-full bg-emerald-200/40 blur-2xl" />

        <div className="relative px-5 pt-5 pb-safe-bottom pb-6">
          {/* Close */}
          <button onClick={dismiss}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors z-10">
            <X className="w-4 h-4 text-gray-600" />
          </button>

          {/* Header */}
          <div className="flex items-start gap-3 mb-5 pr-10">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-amber-400 to-yellow-300 flex items-center justify-center shrink-0 shadow-lg shadow-amber-200">
              <Gift className="h-6 w-6 text-amber-900" />
            </div>
            <div>
              <p className="font-extrabold text-[15px] text-foreground leading-tight">
                Xubin noqo oo dalabkaaga fududee
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
                Create a free account and make ordering easier
              </p>
              <p className="text-[11px] text-muted-foreground/70 mt-1 leading-snug">
                Samee akoon bilaash ah si aad dalabkaaga, fariimahaaga iyo qiimeyaashaada hal meel uga maamusho.
                <br />
                <span className="italic opacity-70">Create a free account to manage your requests, messages, and quotations in one place.</span>
              </p>
            </div>
          </div>

          {/* Benefits — each row is fully bilingual */}
          <div className="grid grid-cols-2 gap-2 mb-5">
            {POPUP_BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.en}
                  className="flex items-start gap-2 rounded-xl bg-gray-50 border border-gray-100 px-2.5 py-2">
                  <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-3 h-3 text-white" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-foreground leading-tight">{b.so}</p>
                    <p className="text-[10px] text-muted-foreground leading-tight italic">{b.en}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* CTAs */}
          <div className="flex flex-col gap-2">
            <Link href={registerHref(returnTo)}>
              <button
                onClick={dismiss}
                className="w-full rounded-full bg-gradient-to-r from-[#1e2d5a] to-indigo-600 text-white font-bold py-3 text-sm
                  shadow-lg shadow-indigo-200 hover:opacity-90 active:scale-[0.98] transition-all"
              >
                Samee Akoon Bilaash ah
                <span className="block text-[10px] font-normal opacity-75">Create Free Account</span>
              </button>
            </Link>
            <button onClick={dismiss}
              className="text-xs text-muted-foreground hover:text-foreground py-1.5 font-medium transition-colors text-center">
              Sii Wad Daawashada / Continue Browsing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Image Request Section ────────────────────────────────────────────────────

function ImageRequestSection({
  open: externalOpen,
  onOpenChange,
}: {
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = externalOpen !== undefined;
  const open = isControlled ? externalOpen : internalOpen;
  const setOpen = (o: boolean) => {
    if (!isControlled) setInternalOpen(o);
    onOpenChange?.(o);
  };
  const [submitted, setSubmitted] = useState<{ ref: string } | null>(null);
  const [previews, setPreviews] = useState<PreviewFile[]>([]);
  const [phone, setPhone]           = useState("");
  const [message, setMessage]       = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    Array.from(files).slice(0, 10 - previews.length).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => setPreviews((prev) => {
        if (prev.length >= 10) return prev;
        return [...prev, { id: crypto.randomUUID(), preview: e.target!.result as string, file }];
      });
      reader.readAsDataURL(file);
    });
  }, [previews.length]);

  function removeImage(id: string) { setPreviews((p) => p.filter((x) => x.id !== id)); }

  function resetForm() {
    setPreviews([]); setPhone(""); setMessage(""); setSubmitted(null);
  }

  async function uploadFile(file: File): Promise<string> {
    const compressed = await compressImage(file);
    const res = await fetch(`${BASE}api/orders/upload-url`, { method: "POST", headers: { "Content-Type": "application/json" } });
    if (!res.ok) throw new Error("Failed to get upload URL");
    const { uploadURL, objectPath } = await res.json();
    const up = await fetch(uploadURL, { method: "PUT", headers: { "Content-Type": "image/jpeg" }, body: compressed });
    if (!up.ok) throw new Error("Failed to upload image");
    return objectPath as string;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (previews.length === 0) { toast.error("Sawir ku dar / Add at least one image"); return; }
    setIsSubmitting(true);
    try {
      const objectPaths = await Promise.all(previews.map((p) => uploadFile(p.file)));
      const res = await fetch(`${BASE}api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: "image",
          customerPhone: phone.trim() || undefined,
          customerNotes: message.trim() || undefined,
          objectPaths,
        }),
      });
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error((e as any).error || "Submission failed"); }
      const { ref } = await res.json();
      setSubmitted({ ref });
    } catch (err: any) {
      toast.error(err?.message || "Khalad ayaa dhacay / Something went wrong. Please try again.");
    } finally { setIsSubmitting(false); }
  }

  return (
    <section className="py-10 sm:py-14 relative overflow-hidden bg-gradient-to-br from-[#1e2d5a] via-[#1e3a6e] to-indigo-900">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-48 w-48 rounded-full bg-emerald-400/10 blur-3xl" />
        <svg className="absolute inset-0 w-full h-full opacity-[0.03]" xmlns="http://www.w3.org/2000/svg">
          <defs><pattern id="dots2" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.5" fill="white" />
          </pattern></defs>
          <rect width="100%" height="100%" fill="url(#dots2)" />
        </svg>
      </div>

      <div className="relative container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 md:gap-10">
          <div className="flex-1 text-white">
            <div className="flex items-center gap-2 mb-3">
              <Camera className="h-5 w-5 text-amber-400" />
              <span className="text-amber-400 text-xs font-bold uppercase tracking-widest">Soo Gudbi Sawir</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight mb-2">
              Sawirka alaabta aad raadinayso soo geli
            </h2>
            <p className="text-white/70 text-sm sm:text-base font-medium leading-relaxed mb-1">
              Upload a picture of what you are looking for
            </p>
            <p className="text-white/50 text-sm leading-relaxed hidden sm:block">
              Sawir noo soo dir, annaguna waxaan kuu raadinaynaa qiimaha, helitaanka iyo waqtiga diyaarinta.
            </p>
          </div>

          <div className="flex flex-col items-start md:items-center gap-3 shrink-0">
            <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
              <SheetTrigger asChild>
                <button className="group relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-white/30 bg-white/10 hover:bg-white/15 hover:border-amber-400/60 transition-all cursor-pointer px-10 py-8 w-full md:w-64 text-white">
                  <div className="h-16 w-16 rounded-2xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center group-hover:bg-amber-400/30 transition-colors">
                    <Camera className="h-8 w-8 text-amber-400" />
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-base">Soo Gudbi Sawir</p>
                    <p className="text-white/60 text-xs mt-0.5">Upload Product Image</p>
                  </div>
                </button>
              </SheetTrigger>

              <SheetContent side="bottom" className="h-[95dvh] sm:h-[90vh] rounded-t-3xl overflow-y-auto p-0 flex flex-col">
                <SheetTitle className="sr-only">Upload Product Image</SheetTitle>
                {submitted ? (
                  <div className="flex flex-col items-center justify-center flex-1 p-8 text-center gap-6">
                    <div className="h-20 w-20 rounded-full bg-emerald-100 flex items-center justify-center">
                      <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xl font-bold text-foreground mb-1">Codsigaaga waan helnay</p>
                      <p className="text-muted-foreground text-sm">We received your request. Our team will contact you.</p>
                    </div>
                    <div className="bg-[#1e2d5a] text-white rounded-2xl px-8 py-4 text-center">
                      <p className="text-xs text-white/60 mb-1">Lambarka Codsiga / Reference Number</p>
                      <p className="text-3xl font-black tracking-wider text-amber-400">{submitted.ref}</p>
                      <p className="text-xs text-white/50 mt-1">Keep this number to track your request</p>
                    </div>
                    <Button onClick={() => { resetForm(); setOpen(false); }} className="w-full max-w-xs">Xidh / Done</Button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="flex flex-col flex-1">
                    <div className="px-6 pt-6 pb-4 border-b shrink-0">
                      <h2 className="text-lg font-bold">Sawirka alaabta soo geli</h2>
                      {/* Simple bilingual instruction */}
                      <p className="text-sm text-foreground mt-2 leading-relaxed">
                        Soo geli hal sawir oo alaabta ah. Haddii aad rabto waxaad ku dari kartaa lambarka telefoonka ama fariin gaaban.
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Upload one product photo. You may optionally add your phone number or a short message.
                      </p>
                    </div>

                    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                      {/* Image picker */}
                      <div>
                        <input id="ir-file" type="file" accept="image/*" multiple className="sr-only"
                          onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                        {previews.length > 0 ? (
                          <div className="grid grid-cols-3 gap-2 mb-3">
                            {previews.map((p) => (
                              <div key={p.id} className="relative aspect-square rounded-xl overflow-hidden border bg-muted">
                                <img src={p.preview} alt="" className="w-full h-full object-cover" />
                                <button type="button" onClick={() => removeImage(p.id)}
                                  className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors">
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                            {previews.length < 10 && (
                              <label htmlFor="ir-file" className="aspect-square rounded-xl border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 flex flex-col items-center justify-center gap-1 text-muted-foreground cursor-pointer transition-colors">
                                <Camera className="h-5 w-5" /><span className="text-[10px] font-medium">Add more</span>
                              </label>
                            )}
                          </div>
                        ) : (
                          <label htmlFor="ir-file" className="w-full rounded-2xl border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30 transition-colors py-12 flex flex-col items-center justify-center gap-3 text-muted-foreground cursor-pointer">
                            <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                              <Camera className="h-8 w-8 text-primary" />
                            </div>
                            <div className="text-center">
                              <p className="font-semibold text-sm text-foreground">Sawirka Soo Geli — Tap to Upload</p>
                              <p className="text-xs text-muted-foreground mt-1">Use camera or choose from gallery</p>
                            </div>
                          </label>
                        )}
                      </div>

                      {/* Phone — optional */}
                      <div>
                        <Label htmlFor="ir-phone" className="text-sm font-semibold mb-1 block">
                          Lambarka Telefoonka
                          <span className="font-normal text-muted-foreground ml-1">— Phone Number</span>
                          <span className="text-muted-foreground font-normal text-xs ml-1">(ikhtiyaari / optional)</span>
                        </Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input id="ir-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                            placeholder="e.g. 063 400 0000" className="h-11 text-base pl-10" autoComplete="tel" inputMode="tel" />
                        </div>
                      </div>

                      {/* Message — optional */}
                      <div>
                        <Label htmlFor="ir-msg" className="text-sm font-semibold mb-1 block">
                          Fariin Gaaban
                          <span className="font-normal text-muted-foreground ml-1">— Short Message</span>
                          <span className="text-muted-foreground font-normal text-xs ml-1">(ikhtiyaari / optional)</span>
                        </Label>
                        <Textarea id="ir-msg" value={message} onChange={(e) => setMessage(e.target.value)}
                          placeholder="Midabka, xajmiga, ama wax kale… / Color, size, or any other detail…"
                          className="resize-none h-20 text-sm" />
                      </div>
                    </div>

                    <div className="p-5 border-t bg-background shrink-0">
                      <Button type="submit"
                        className="w-full h-12 text-base font-bold bg-amber-500 hover:bg-amber-400 text-[#1e2d5a] shadow-lg"
                        disabled={isSubmitting || previews.length === 0}>
                        {isSubmitting
                          ? <><Loader2 className="h-5 w-5 animate-spin mr-2" />Uploading…</>
                          : <><Camera className="h-5 w-5 mr-2" />Soo Dir Sawirka — Send Request</>}
                      </Button>
                      <p className="text-center text-xs text-muted-foreground mt-2">Koonto ma u baahna · No account needed</p>
                    </div>
                  </form>
                )}
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─── Main Home ────────────────────────────────────────────────────────────────

export default function Home() {
  usePageMeta({ title: "Alaabta & Gaarsiin — Global Sourcing" });
  const { isAuthenticated, isLoading, user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { favorites: sessionFavs, toggle: toggleSessionFav } = useSessionFavorites();

  // Inquiry modal
  const [inquiryProduct, setInquiryProduct] = useState<HomeProduct | null>(null);
  const [inquiryOpen, setInquiryOpen] = useState(false);

  // Image-request sheet trigger exposed to Hero
  const [imgReqOpen, setImgReqOpen] = useState(false);

  // Authenticated favourite toggle
  const favMutation = useMutation({
    mutationFn: async ({ id, isFav }: { id: string; isFav: boolean }) => {
      const res = await authedFetch(`${BASE}api/gallery/${id}/favorite`, { method: isFav ? "DELETE" : "POST" });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["home-section"] }),
    onError:   () => toast.error("Khalad ayaa dhacay / Something went wrong"),
  });

  const handleAskPrice = useCallback((p: HomeProduct) => {
    setInquiryProduct(p);
    setInquiryOpen(true);
  }, []);

  const handleFavorite = useCallback((p: HomeProduct) => {
    if (!isAuthenticated) {
      toggleSessionFav(p.slug);
      const nowFav = !sessionFavs.has(p.slug);
      if (nowFav) {
        toast("Samee akoon bilaash ah si aad alaabtan si joogto ah u kaydiso.", {
          description: "Create a free account to save this product permanently.",
          action: { label: "Samee Akoon / Register", onClick: () => setLocation(registerHref("/")) },
          duration: 5000,
        });
      }
      return;
    }
    favMutation.mutate({ id: p.id, isFav: !!p.isFavorited });
  }, [isAuthenticated, sessionFavs, toggleSessionFav, favMutation, setLocation]);

  if (isLoading) return <div className="min-h-screen bg-background" />;

  const returnTo = "/";

  return (
    <div className="min-h-screen bg-[#faf7f2] flex flex-col">

      {/* ── HEADER ────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-border shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 h-14 flex items-center justify-between max-w-6xl">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center justify-center bg-[#1e2d5a] rounded-xl p-1.5 shadow-sm">
              <img src="/dalbo-logo.png" alt="" className="h-7 w-7 object-contain" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-extrabold text-sm tracking-tight text-foreground">Dalbo iyo Faa'iido</span>
              <span className="text-[9px] text-muted-foreground font-medium">Gaarsiin Bilaash Ah · Free Delivery</span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-0.5 text-sm font-medium">
            {[
              ["/gallery",             "Alaabta"],
              ["/orders/new",          "Codso"],
              ["/start-your-business", "Bilow Ganacsiga"],
              ["/customers",           "Macaamiisha"],
              ["/agents-programme",    "Wakiillada"],
              ["/about",               "Naga Saabsan"],
              ["/faq",                 "Su'aalaha"],
              ["/contact",             "Xiriir"],
            ].map(([href, label]) => (
              <Link key={href} href={href}
                className="px-2.5 py-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors whitespace-nowrap">
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <Button asChild size="sm" variant="outline"
                  className="font-semibold hidden sm:inline-flex rounded-full text-xs h-8 border-amber-300 text-amber-700 hover:bg-amber-50">
                  <Link href="/dashboard">Dashboard</Link>
                </Button>
                <Button size="sm" variant="ghost"
                  className="font-semibold hidden sm:inline-flex rounded-full text-xs h-8 text-muted-foreground hover:text-foreground"
                  onClick={() => logout().then(() => setLocation("/"))}>
                  Bixi / Log out
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="outline" size="sm" className="font-semibold hidden sm:inline-flex rounded-full text-xs h-8">
                  <Link href="/login">Gal / Log in</Link>
                </Button>
                <Button asChild size="sm"
                  className="font-bold rounded-full text-xs h-8 bg-amber-400 hover:bg-amber-300 text-[#1e2d5a] shadow-sm hidden sm:inline-flex">
                  <Link href={registerHref(returnTo)}>Samee Akoon / Register</Link>
                </Button>
              </>
            )}
            {/* Mobile hamburger */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden h-9 w-9">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 pt-8 flex flex-col">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <div className="flex items-center gap-3 mb-6 px-1">
                  <div className="flex items-center justify-center bg-[#1e2d5a] rounded-xl p-1.5">
                    <img src="/dalbo-logo.png" alt="" className="h-7 w-7 object-contain" />
                  </div>
                  <div className="flex flex-col leading-none">
                    <span className="font-bold text-sm">Dalbo iyo Faa'iido</span>
                    <span className="text-[10px] text-muted-foreground">Gaarsiin Bilaash Ah</span>
                  </div>
                </div>
                <nav className="flex flex-col gap-1 flex-1 overflow-y-auto">
                  {[
                    ["/",                    "Hoyga",               "Home"],
                    ["/gallery",             "Alaabta",             "Products"],
                    ["/gallery",             "Alaabta Raadi",       "Browse Products"],
                    ["/start-your-business", "Bilow Ganacsigaaga",  "Start Your Business"],
                    ["/customers",           "Macaamiisha",         "For Customers"],
                    ["/agents-programme",    "Wakiillada",          "Agents Programme"],
                    ["/about",               "Naga Saabsan",        "About Us"],
                    ["/#how-it-works",       "Sida Ay U Shaqeyso",  "How It Works"],
                    ["/faq",                 "Su'aalaha",           "FAQ"],
                    ["/contact",             "Xiriir",              "Contact"],
                  ].map(([href, so, en]) => (
                    <Link key={href} href={href}
                      className="flex flex-col px-3 py-2.5 rounded-md hover:bg-secondary transition-colors">
                      <span className="text-sm font-semibold">{so}</span>
                      <span className="text-xs text-muted-foreground">{en}</span>
                    </Link>
                  ))}
                  {isAuthenticated && (
                    <Link href="/dashboard"
                      className="flex flex-col px-3 py-2.5 rounded-md hover:bg-secondary transition-colors border-t mt-1 pt-3">
                      <span className="text-sm font-semibold text-primary">Guddi</span>
                      <span className="text-xs text-muted-foreground">My Dashboard</span>
                    </Link>
                  )}
                </nav>
                <div className="border-t pt-4 mt-auto space-y-2">
                  {isAuthenticated ? (
                    <Button
                      className="w-full font-bold"
                      variant="outline"
                      onClick={() => logout().then(() => setLocation("/"))}>
                      Bixi / Log out
                    </Button>
                  ) : (
                    <>
                      <Button asChild className="w-full font-bold bg-amber-400 hover:bg-amber-300 text-[#1e2d5a]">
                        <Link href={registerHref(returnTo)}>Samee Akoon / Create Account</Link>
                      </Button>
                      <Button asChild variant="outline" className="w-full font-semibold">
                        <Link href="/login">Gal / Log in</Link>
                      </Button>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">

        {/* ── HERO ──────────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden bg-[#1e2d5a] text-white">
          {/* Background pattern + blobs */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-20 -right-20 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
            <div className="absolute top-1/2 -left-16 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl" />
            <div className="absolute bottom-0 right-1/3 h-40 w-40 rounded-full bg-emerald-400/10 blur-2xl" />
            <svg className="absolute inset-0 w-full h-full opacity-[0.05]">
              <defs><pattern id="hp" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="1.5" fill="white" />
              </pattern></defs>
              <rect width="100%" height="100%" fill="url(#hp)" />
            </svg>
          </div>

          <div className="relative container mx-auto px-4 sm:px-6 max-w-5xl pt-10 pb-12 sm:pt-14 sm:pb-16">
            <div className="flex flex-col lg:flex-row lg:items-center lg:gap-12">
              {/* Left: copy */}
              <div className="flex-1">

                {/* ── Top row on mobile: badges (left) + flag (right) ─────────── */}
                <div className="flex items-start gap-3 mb-5">
                  {/* Sourcing badges */}
                  <div className="flex flex-wrap gap-2 flex-1">
                    {SOURCING_BADGES.map((b) => (
                      <span key={b.label}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${
                          b.label === "Somaliland"
                            ? "bg-amber-400/20 border-amber-400/60 text-amber-300 font-bold"
                            : "bg-white/10 border-white/15 text-white/85"
                        }`}>
                        <span className="text-sm">{b.flag}</span>{b.label}
                      </span>
                    ))}
                  </div>

                  {/* Somaliland flag — mobile only (desktop shows in right column) */}
                  <div className="lg:hidden shrink-0 w-[160px] rounded-xl overflow-hidden border-2 border-white/25 shadow-2xl shadow-black/50">
                    <div className="h-[50px] bg-[#4daa4d] flex items-center justify-center px-2">
                      <span className="text-white text-[9px] font-bold leading-tight select-none text-center" dir="rtl">
                        لا إله إلا الله محمد رسول الله
                      </span>
                    </div>
                    <div className="h-[58px] bg-white flex items-center justify-center">
                      <span className="text-black font-black leading-none select-none" style={{ fontSize: 50 }}>★</span>
                    </div>
                    <div className="h-[50px] bg-[#ce1126]" />
                  </div>
                </div>

                {/* ── Headline ──────────────────────────────────────────────── */}
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.1] tracking-tight mb-2">
                  Adduunka Ka Dalbo —<br />
                  <span className="text-amber-400">Si Fudud oo Ammaan ah</span>
                </h1>
                <p className="text-sm sm:text-base font-semibold text-white/60 mb-1">
                  Order from Around the World — Simply and Safely
                </p>
                <p className="text-white/70 text-sm leading-relaxed mb-1 mt-3">
                  Ka hel alaab Shiinaha, Turkiga, Dubai, <span className="text-amber-400 font-semibold">Somaliland</span> iyo suuqyo kale.
                </p>
                <p className="text-white/45 text-xs leading-relaxed mb-7">
                  Find products from China, Türkiye, Dubai, <span className="text-amber-400">Somaliland</span>, and other global markets.
                </p>

                {/* ── Buttons — always stacked, full-width ──────────────────── */}
                <div className="flex flex-col gap-3">
                  {/* Primary: browse products */}
                  <Button asChild size="lg"
                    className="w-full bg-amber-400 hover:bg-amber-300 text-[#1e2d5a] font-extrabold h-12 px-6 rounded-2xl shadow-lg shadow-amber-400/25 hover:scale-[1.01] transition-transform text-sm justify-center">
                    <Link href="/gallery">
                      <Package className="mr-2 h-4 w-4" />
                      Daawo Alaabta / Browse Products
                    </Link>
                  </Button>

                  {/* Secondary: upload image */}
                  <Button
                    size="lg"
                    type="button"
                    onClick={() => setImgReqOpen(true)}
                    className="w-full bg-transparent border border-white/30 text-white hover:bg-white/10 font-semibold h-12 px-6 rounded-2xl text-sm justify-center"
                  >
                    <Camera className="mr-2 h-4 w-4" />
                    Soo Gudbi Sawir / Upload Image
                  </Button>
                </div>

                <div className="flex items-center gap-3 mt-5 pt-4 border-t border-white/10 text-white/45 text-[11px]">
                  <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />Qiime cad / Transparent pricing</span>
                  <span className="text-white/20">|</span>
                  <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />Kharash qarsoon ma jiro / No hidden costs</span>
                </div>
              </div>

              {/* Right: Somaliland flag + stat cards (desktop only) */}
              <div className="hidden lg:flex flex-col gap-3 shrink-0 w-72 items-center">
                {/* Somaliland flag — large on desktop */}
                <div className="w-full rounded-2xl overflow-hidden border-2 border-white/25 shadow-2xl shadow-black/50">
                  <div className="h-[72px] bg-[#4daa4d] flex items-center justify-center px-3">
                    <span className="text-white text-sm font-bold leading-tight select-none text-center" dir="rtl">
                      لا إله إلا الله محمد رسول الله
                    </span>
                  </div>
                  <div className="h-[88px] bg-white flex items-center justify-center">
                    <span className="text-black font-black leading-none select-none" style={{ fontSize: 76 }}>★</span>
                  </div>
                  <div className="h-[72px] bg-[#ce1126]" />
                </div>

                {/* Stat cards */}
                {[
                  { emoji: "📦", label: "Dalabyo la qabtay", sub: "Orders completed", val: "500+" },
                  { emoji: "🌍", label: "Dal iibiyeyaasha ka ah", sub: "Supplier countries", val: "12+" },
                  { emoji: "⭐", label: "Macaamiil raalli ah", sub: "Satisfied customers", val: "98%" },
                ].map((s) => (
                  <div key={s.val}
                    className="flex items-center gap-3 bg-white/10 border border-white/15 rounded-2xl px-4 py-3 backdrop-blur-sm w-full">
                    <span className="text-2xl">{s.emoji}</span>
                    <div>
                      <p className="text-white font-extrabold text-lg leading-none">{s.val}</p>
                      <p className="text-white/70 text-[11px] font-medium">{s.label}</p>
                      <p className="text-white/40 text-[10px]">{s.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── RECOMMENDED (2-col grid, immediately after hero) ──────────────── */}
        <RecommendedSection
          onAskPrice={handleAskPrice}
          onFavorite={handleFavorite}
          sessionFavs={sessionFavs}
          isAuthenticated={isAuthenticated}
        />

        {/* ── COMPACT CATEGORY CHIPS (secondary nav, below recommended) ─────── */}
        <CompactCategoryChips />

        {/* ── CAROUSEL SECTIONS ─────────────────────────────────────────────── */}
        <div className="bg-[#faf7f2]">
          {/* Section label */}
          <div className="container mx-auto max-w-6xl px-4 sm:px-6 pt-5 pb-1 flex items-end justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-600 mb-0.5">Qaybaha Alaabta</p>
              <h2 className="text-base sm:text-lg font-extrabold text-foreground">Soo Gal Qaybta Aad Jeceshahay</h2>
              <p className="text-xs text-muted-foreground">Browse by Category</p>
            </div>
            <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex rounded-full text-xs h-8">
              <Link href="/gallery">Dhammaan / View All <ChevronRight className="ml-1 h-3 w-3" /></Link>
            </Button>
          </div>

          {GALLERY_SECTIONS.map((sec) => (
            <ProductSection
              key={sec.key}
              titleSo={sec.titleSo}
              titleEn={sec.titleEn}
              emoji={sec.emoji}
              params={sec.params}
              viewAllHref={sec.viewAllHref}
              accent={sec.accent}
              accentLight={sec.accentLight}
              accentBorder={sec.accentBorder}
              accentText={sec.accentText}
              onAskPrice={handleAskPrice}
              onFavorite={handleFavorite}
              sessionFavs={sessionFavs}
              isAuthenticated={isAuthenticated}
            />
          ))}

          {/* Mobile view-all */}
          <div className="px-4 pb-6 sm:hidden">
            <Button asChild variant="outline" className="w-full rounded-full text-sm">
              <Link href="/gallery">Dhammaan Alaabta — View Full Gallery <ChevronRight className="ml-1 h-4 w-4" /></Link>
            </Button>
          </div>
        </div>

        {/* ── IMAGE REQUEST ──────────────────────────────────────────────────── */}
        <ImageRequestSection open={imgReqOpen} onOpenChange={setImgReqOpen} />

        {/* ── MEMBER BENEFIT BANNER ─────────────────────────────────────────── */}
        <MemberBenefitBanner returnTo={returnTo} />

        {/* ── WHAT WE DO ────────────────────────────────────────────────────── */}
        <section className="py-14 sm:py-18 bg-white border-y border-border/50">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-10">
              <p className="text-xs font-bold uppercase tracking-widest text-amber-600 mb-1">Adeegyadeenna</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Waxaan Kuu Qabannaa</h2>
              <p className="text-base font-semibold text-muted-foreground mt-0.5">What We Do For You</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SERVICES.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.en}
                    className="group rounded-2xl border border-border bg-[#faf7f2] hover:bg-white p-5 hover:shadow-md hover:border-amber-200 transition-all">
                    <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-300 flex items-center justify-center mb-4 shadow-sm shadow-amber-200">
                      <Icon className="h-5 w-5 text-amber-900" />
                    </div>
                    <h3 className="font-extrabold text-sm text-foreground mb-0.5">{s.so}</h3>
                    <p className="text-[11px] font-semibold text-amber-600 mb-2">{s.en}</p>
                    <p className="text-xs text-foreground/70 leading-relaxed mb-1">{s.desc_so}</p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">{s.desc_en}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── HOW IT WORKS ──────────────────────────────────────────────────── */}
        <section id="how-it-works" className="py-14 sm:py-18 bg-gradient-to-b from-[#faf7f2] to-white">
          <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
            <div className="text-center mb-10">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-1">Habka Hawsha</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Sida Ay U Shaqeyso</h2>
              <p className="text-base font-semibold text-muted-foreground mt-0.5">How It Works — 5 Simple Steps</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-2 relative">
              {STEPS.map((step, i) => (
                <div key={i} className="flex-1 flex flex-col sm:items-center sm:text-center px-0 sm:px-3 relative">
                  <div className="flex sm:flex-col items-start sm:items-center gap-4 sm:gap-3">
                    <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-br from-[#1e2d5a] to-indigo-600 text-white flex items-center justify-center text-base sm:text-lg font-black shrink-0 shadow-lg shadow-indigo-200">
                      {step.n}
                    </div>
                    <div>
                      <p className="text-xs sm:text-[13px] font-semibold text-foreground leading-snug mb-0.5">{step.so}</p>
                      <p className="text-[11px] text-muted-foreground leading-snug">{step.en}</p>
                    </div>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className="hidden sm:flex items-center justify-end absolute -right-2 top-4 text-muted-foreground/40">
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-center mt-10">
              <Button asChild size="lg"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-8 h-12 rounded-full shadow-lg shadow-emerald-200">
                <Link href={registerHref(returnTo)}>
                  Bilow Hadda — Get Started <ChevronRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ── WHY CHOOSE US ─────────────────────────────────────────────────── */}
        <section className="py-12 sm:py-16 bg-white border-y border-border/50">
          <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
            <div className="text-center mb-8">
              <p className="text-xs font-bold uppercase tracking-widest text-purple-600 mb-1">Faa'iidooyinka</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Maxaad Noogu Dooranaysaa?</h2>
              <p className="text-base font-semibold text-muted-foreground mt-0.5">Why Choose Dalbo iyo Faa'iido</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {WHY_US.map((item, i) => {
                const Icon = item.icon;
                const accents = [
                  "from-amber-400 to-yellow-300 shadow-amber-200",
                  "from-emerald-400 to-teal-300 shadow-emerald-200",
                  "from-blue-400 to-indigo-400 shadow-indigo-200",
                  "from-purple-400 to-violet-400 shadow-purple-200",
                  "from-pink-400 to-rose-400 shadow-rose-200",
                  "from-orange-400 to-amber-400 shadow-orange-200",
                ];
                return (
                  <div key={item.en} className="flex items-start gap-3.5 rounded-2xl border border-border bg-[#faf7f2] px-4 py-4 hover:shadow-sm transition-shadow">
                    <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${accents[i]} flex items-center justify-center shrink-0 shadow-sm`}>
                      <Icon className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-foreground leading-snug">{item.so}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.en}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── PLATFORMS ─────────────────────────────────────────────────────── */}
        <section className="py-12 sm:py-16 bg-[#faf7f2]">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-7">
              <h2 className="text-xl sm:text-2xl font-extrabold">Goobaha Dalashada</h2>
              <p className="text-sm font-medium text-muted-foreground mt-0.5">Shopping Platforms We Support</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {PLATFORMS.map((p) => (
                <div key={p.name} className="flex flex-col items-center gap-2.5 rounded-2xl border bg-white p-4 hover:shadow-md transition-shadow">
                  <div className="h-11 w-11 rounded-xl flex items-center justify-center text-xs font-black" style={{ backgroundColor: p.bg, color: p.color }}>{p.letter}</div>
                  <span className="text-xs font-semibold">{p.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── SHIPPING OPTIONS ──────────────────────────────────────────────── */}
        <section className="py-12 sm:py-14 bg-white border-t border-border/50">
          <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
            <div className="text-center mb-7">
              <h2 className="text-xl sm:text-2xl font-extrabold">Qaababka Rakaabka</h2>
              <p className="text-sm font-medium text-muted-foreground mt-0.5">Shipping Options</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SHIPPING.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.en} className={`rounded-2xl border p-4 ${s.bg} ${s.border}`}>
                    <div className={`h-10 w-10 rounded-xl bg-white/80 flex items-center justify-center mb-3 ${s.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="font-bold text-sm">{s.so}</p>
                    <p className="text-xs text-muted-foreground font-medium mb-2">{s.en}</p>
                    <p className="text-xs text-muted-foreground leading-snug">{s.desc_so}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── PAYMENT METHODS ───────────────────────────────────────────────── */}
        <section className="py-12 bg-[#faf7f2] border-t border-border/50">
          <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
            <div className="text-center mb-6">
              <h2 className="text-xl sm:text-2xl font-extrabold">Qaababka Lacag-bixinta</h2>
              <p className="text-sm font-medium text-muted-foreground mt-0.5">Accepted Payment Methods</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {PAYMENTS.map((pay) => (
                <div key={pay.name} className="flex items-center gap-2.5 rounded-xl border bg-white px-4 py-2.5 shadow-sm hover:shadow-md transition-shadow">
                  <div className="h-8 w-8 rounded-lg flex items-center justify-center text-white text-[10px] font-black" style={{ backgroundColor: pay.color }}>{pay.logo}</div>
                  <span className="font-semibold text-sm">{pay.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FINAL CTA ─────────────────────────────────────────────────────── */}
        <section className="py-16 sm:py-20 bg-gradient-to-br from-[#1e2d5a] via-[#1e3a6e] to-indigo-900 text-white">
          <div className="container mx-auto px-4 sm:px-6 max-w-2xl text-center">
            <div className="flex justify-center mb-5">
              <div className="h-16 w-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
                <img src="/dalbo-logo.png" alt="" className="h-10 w-10 object-contain" />
              </div>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">Bilow Dalabtaadii Maanta</h2>
            <p className="text-base font-semibold text-white/60 mt-1">Start Your Order Today</p>
            <p className="mt-4 text-sm text-white/65 leading-relaxed">
              Dalbo alaab adduunka meel kasta — si fudud, ammaan ah, oo aan waqti badan qaadin.
              <br /><span className="text-white/40 text-xs">Order from anywhere in the world — easily, safely and quickly.</span>
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
              <Button asChild size="lg"
                className="bg-amber-400 hover:bg-amber-300 text-[#1e2d5a] font-extrabold h-12 px-8 rounded-full shadow-lg shadow-amber-400/20 hover:scale-[1.02] transition-transform">
                <Link href={registerHref(returnTo)}>
                  <Gift className="mr-2 h-4 w-4" />Bilow Hadda / Get Started
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline"
                className="bg-white/10 border-white/25 text-white hover:bg-white/20 font-semibold h-12 px-8 rounded-full">
                <Link href="/gallery">Daawo Alaabta / Browse Products <ChevronRight className="ml-1 h-4 w-4" /></Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ── FOOTER ────────────────────────────────────────────────────────── */}
        <footer className="bg-[#13203f] text-white/60 border-t border-white/10">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl py-10">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-7">
              <div className="col-span-2 sm:col-span-1">
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="bg-white/10 rounded-xl p-1.5">
                    <img src="/dalbo-logo.png" alt="" className="h-6 w-6 object-contain" />
                  </div>
                  <span className="font-bold text-sm text-white">Dalbo iyo Faa'iido</span>
                </div>
                <p className="text-xs text-white/40 leading-relaxed">
                  Alaab tayo leh ka dalbo adduunka — si fudud, ammaan ah, oo lagu kalsoonaan karo.
                </p>
              </div>

              <div>
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-3">Adeegyada / Services</h3>
                <ul className="space-y-2">
                  {[["/gallery","Alaabta"],["/orders/new","Codso Alaab"],["/become-agent","Noqo Wakiil"]].map(([h,l]) => (
                    <li key={h}><Link href={h} className="text-xs text-white/45 hover:text-white transition-colors">{l}</Link></li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-3">Macluumaad / Info</h3>
                <ul className="space-y-2">
                  {[["/about","Naga Saabsan"],["/customers","Macaamiisha"],["/faq","Su'aalaha"],["/contact","Xiriir"]].map(([h,l]) => (
                    <li key={h}><Link href={h} className="text-xs text-white/45 hover:text-white transition-colors">{l}</Link></li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-3">Xeerarka / Legal</h3>
                <ul className="space-y-2">
                  {[["/privacy","Privacy Policy"],["/terms","Terms"],["/refund-policy","Refund Policy"]].map(([h,l]) => (
                    <li key={h}><Link href={h} className="text-xs text-white/45 hover:text-white transition-colors">{l}</Link></li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10">
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl py-3 flex flex-col sm:flex-row items-center justify-between gap-2">
              <p className="text-[11px] text-white/30">© {new Date().getFullYear()} Dalbo iyo Faa'iido · Somaliland</p>
              <div className="flex gap-4">
                {[["/privacy","Privacy"],["/terms","Terms"]].map(([h,l]) => (
                  <Link key={h} href={h} className="text-[11px] text-white/30 hover:text-white/60 transition-colors">{l}</Link>
                ))}
              </div>
            </div>
          </div>
        </footer>
      </main>

      {/* ── Overlays ────────────────────────────────────────────────────────── */}
      <QuickInquiryModal
        product={inquiryProduct}
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
      />
      <MemberBenefitPopup returnTo={returnTo} />
    </div>
  );
}
