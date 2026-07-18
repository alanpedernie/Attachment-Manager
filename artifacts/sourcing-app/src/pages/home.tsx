import { useAuth } from "@/hooks/useAuth";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Package,
  Plane,
  Ship,
  Zap,
  TrendingDown,
  CheckCircle2,
  ShieldCheck,
  ChevronRight,
  Shirt,
  Footprints,
  BriefcaseBusiness,
  Tv,
  Sofa,
  CircleDollarSign,
  Cog,
  BrickWall,
  Sparkles,
  LayoutGrid,
  HelpCircle,
  Search,
  BadgeCheck,
  Wallet,
  Truck,
  Globe,
  Users,
  Star,
  HeadphonesIcon,
  PackageCheck,
  Menu,
  X,
  Camera,
  Trash2,
  Loader2,
  ImageIcon,
} from "lucide-react";

// ─── Data ──────────────────────────────────────────────────────────────────────

const PLATFORMS = [
  { name: "Alibaba",    color: "#FF6A00", bg: "#FF6A0014",   letter: "A" },
  { name: "AliExpress", color: "#FF6A00", bg: "#FF6A0014",   letter: "AE" },
  { name: "Amazon",     color: "#FF9900", bg: "#FF990014",   letter: "a" },
  { name: "SHEIN",      color: "#1a1a1a", bg: "#1a1a1a12",   letter: "S" },
  { name: "Other Website", color: "#6366f1", bg: "#6366f114", letter: "?" },
];

const CATEGORIES = [
  { en: "Clothing",           so: "Dharka",             icon: Shirt },
  { en: "Shoes",              so: "Kabo",               icon: Footprints },
  { en: "Bags",               so: "Boogash",            icon: BriefcaseBusiness },
  { en: "Electronics",        so: "Elektiroonig",       icon: Tv },
  { en: "Furniture",          so: "Alaab guryeed",      icon: Sofa },
  { en: "Car Tires",          so: "Tayarada baabuurta", icon: CircleDollarSign },
  { en: "Machinery",          so: "Makiinadaha",        icon: Cog },
  { en: "Building Materials", so: "Agabka dhismaha",    icon: BrickWall },
  { en: "Cosmetics",          so: "Carfiyo",            icon: Sparkles },
  { en: "Wholesale",          so: "Xoolo-ganacsiga",   icon: LayoutGrid },
  { en: "Other",              so: "Kale",               icon: HelpCircle },
];

const SHIPPING = [
  {
    en: "Air Freight",
    so: "Diyaaradda",
    desc_en: "Fast delivery by air",
    desc_so: "Dhaqso u gaarsiinta diyaaradda",
    icon: Plane,
    color: "text-sky-600",
    bg: "bg-sky-50",
    border: "border-sky-200",
  },
  {
    en: "Sea Freight",
    so: "Markabka",
    desc_en: "Affordable ocean shipping",
    desc_so: "Rakaab jaban oo badda ah",
    icon: Ship,
    color: "text-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-200",
  },
  {
    en: "Cheapest Option",
    so: "Xulashada ugu jaban",
    desc_en: "We pick the lowest cost route",
    desc_so: "Wadada ugu jaban baan dooranaa",
    icon: TrendingDown,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
  },
  {
    en: "Fastest Option",
    so: "Xulashada ugu dhaqsaha badan",
    desc_en: "We pick the fastest available route",
    desc_so: "Wadada ugu dhaqsaha badan baan dooranaa",
    icon: Zap,
    color: "text-amber-600",
    bg: "bg-amber-50",
    border: "border-amber-200",
  },
];

const PAYMENTS = [
  { name: "Zaad",       color: "#e53935", logo: "Z" },
  { name: "eDahab",     color: "#1e88e5", logo: "eD" },
  { name: "EVC Plus",   color: "#43a047", logo: "EVC" },
  { name: "Visa",       color: "#1a1f71", logo: "VISA" },
  { name: "Mastercard", color: "#eb001b", logo: "MC" },
];

const SERVICES = [
  {
    icon: Search,
    so: "Alaab Raadinta",
    en: "Product Sourcing",
    desc_so: "Waxaan kaa caawinnaa helitaanka alaabta saxda ah iyo iibiyeyaasha lagu kalsoon yahay.",
    desc_en: "We help you find exactly the right products from verified, trusted suppliers.",
  },
  {
    icon: BadgeCheck,
    so: "Hubinta Dalabka",
    en: "Order Verification",
    desc_so: "Waxaan xaqiijinnaa faahfaahinta, qiimaha iyo iibiyaha ka hor lacag-bixinta.",
    desc_en: "We verify details, pricing and the supplier before you pay a single shilling.",
  },
  {
    icon: Wallet,
    so: "Lacag-bixin Ammaan ah",
    en: "Secure Payment",
    desc_so: "Waxaan kuu fududeynaa nidaam lacag-bixin oo cad oo ammaan ah.",
    desc_en: "We facilitate a transparent, secure payment process with no hidden surprises.",
  },
  {
    icon: Truck,
    so: "Gaarsiin Lagu Kalsoonaan Karo",
    en: "Reliable Delivery",
    desc_so: "Waxaan isku dubbaridnaa raridda iyo gaarsiinta alaabtaada Somaliland.",
    desc_en: "We coordinate shipping and local delivery of your goods straight to Somaliland.",
  },
];

const STEPS = [
  {
    n: "01",
    so: "Soo dir sawirka ama faahfaahinta alaabta.",
    en: "Send us the product photo or full description.",
  },
  {
    n: "02",
    so: "Wakiilkayagu wuxuu raadiyaa iibiyeyaasha lagu kalsoon yahay.",
    en: "Our team sources from verified suppliers and checks quality.",
  },
  {
    n: "03",
    so: "Hel qiimaha guud oo cad — kharash qarsoon ma jiro.",
    en: "Receive a transparent quote — no hidden costs.",
  },
  {
    n: "04",
    so: "Oggolow, bixi lacagta si ammaan ah.",
    en: "Approve and pay securely via your preferred method.",
  },
  {
    n: "05",
    so: "Nala soco gaarsiinta — ilaa albaabkaaga la gaarsiiyaa.",
    en: "Track delivery every step of the way, straight to your door.",
  },
];

const WHY_US = [
  { icon: BadgeCheck, so: "Qiime cad — kharash qarsoon ma jiro",   en: "Transparent pricing — no hidden costs" },
  { icon: ShieldCheck, so: "Iibiyeyaal xaqiijisan",                 en: "Verified, trusted suppliers" },
  { icon: HeadphonesIcon, so: "Taageero Soomaali iyo Ingiriisi",    en: "Somali and English customer support" },
  { icon: PackageCheck, so: "Raadraac dalabka — talaabba talaabba", en: "Order tracking from purchase to door" },
  { icon: Users, so: "Wakiillo maxalliga ah",                       en: "Local agents across Somaliland" },
  { icon: Star, so: "Kaalmo buuxda — dalabka ilaa gaarsiinta",      en: "Full assistance from request to delivery" },
];

// ─── Component ─────────────────────────────────────────────────────────────────

interface FeaturedProduct {
  id: string;
  slug: string;
  nameEn: string;
  nameSo?: string | null;
  coverImagePath?: string | null;
  category?: string | null;
}

function FeaturedProductCard({ product }: { product: FeaturedProduct }) {
  const imgSrc = product.coverImagePath
    ? `${import.meta.env.BASE_URL}api/storage/objects/${product.coverImagePath.replace(/^\/objects\//, "")}`
    : null;

  return (
    <Link href={`/gallery/${product.slug}`} className="group flex flex-col rounded-2xl border border-border bg-white overflow-hidden hover:shadow-md hover:border-primary/30 transition-all duration-200">
      <div className="aspect-square bg-[hsl(40,20%,96%)] flex items-center justify-center overflow-hidden">
        {imgSrc ? (
          <img src={imgSrc} alt={product.nameEn} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <Package className="h-10 w-10 text-muted-foreground/40" />
        )}
      </div>
      <div className="p-4 flex-1 flex flex-col gap-1">
        {product.nameSo && <p className="font-bold text-sm leading-snug">{product.nameSo}</p>}
        <p className={product.nameSo ? "text-xs text-muted-foreground" : "font-bold text-sm"}>{product.nameEn}</p>
        {product.category && (
          <p className="text-[11px] text-amber-600 font-semibold mt-auto pt-1">{product.category}</p>
        )}
      </div>
    </Link>
  );
}

// ─── Somaliland cities ────────────────────────────────────────────────────────

const CITIES = [
  "Hargeisa", "Berbera", "Burao", "Borama", "Erigavo",
  "Zeila", "Las Anod", "Sheikh", "Odweyne", "Gabiley",
  "Lughaye", "Baki", "Arabsiyo", "Other",
];

// ─── Client-side image compression ───────────────────────────────────────────

async function compressImage(file: File, maxPx = 1400, quality = 0.82): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
      canvas.toBlob((blob) => resolve(blob ?? file), "image/jpeg", quality);
    };
    img.onerror = () => resolve(file);
    img.src = URL.createObjectURL(file);
  });
}

// ─── Image Request Section ────────────────────────────────────────────────────

interface PreviewFile {
  id: string;
  preview: string;
  file: File;
}

function ImageRequestSection() {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState<{ ref: string } | null>(null);

  // Form state
  const [previews, setPreviews] = useState<PreviewFile[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [quantity, setQuantity] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    const toAdd = Array.from(files).slice(0, 10 - previews.length);
    toAdd.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviews((prev) => {
          if (prev.length >= 10) return prev;
          return [...prev, { id: crypto.randomUUID(), preview: e.target!.result as string, file }];
        });
      };
      reader.readAsDataURL(file);
    });
  }, [previews.length]);

  function removeImage(id: string) {
    setPreviews((prev) => prev.filter((p) => p.id !== id));
  }

  function resetForm() {
    setPreviews([]);
    setName("");
    setPhone("");
    setCity("");
    setQuantity("");
    setDescription("");
    setSubmitted(null);
  }

  async function uploadFile(file: File): Promise<string> {
    const compressed = await compressImage(file);
    const res = await fetch(`${import.meta.env.BASE_URL}api/orders/upload-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) throw new Error("Failed to get upload URL");
    const { uploadURL, objectPath } = await res.json();
    const uploadRes = await fetch(uploadURL, {
      method: "PUT",
      headers: { "Content-Type": "image/jpeg" },
      body: compressed,
    });
    if (!uploadRes.ok) throw new Error("Failed to upload image");
    return objectPath as string;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (previews.length === 0) { toast.error("Please add at least one image"); return; }
    if (!name.trim()) { toast.error("Please enter your name"); return; }
    if (!phone.trim()) { toast.error("Please enter your phone number"); return; }
    if (!city) { toast.error("Please select your city"); return; }

    setIsSubmitting(true);
    try {
      // Upload all images in parallel
      const objectPaths = await Promise.all(previews.map((p) => uploadFile(p.file)));

      // Submit request
      const res = await fetch(`${import.meta.env.BASE_URL}api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: "image",
          customerName: name.trim(),
          customerPhone: phone.trim(),
          customerCity: city,
          quantity: quantity ? parseInt(quantity, 10) : undefined,
          customerNotes: description.trim() || undefined,
          objectPaths,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as any).error || "Submission failed");
      }

      const { ref } = await res.json();
      setSubmitted({ ref });
    } catch (err: any) {
      toast.error(err?.message || "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="py-10 sm:py-14 bg-[hsl(221,60%,22%)] relative overflow-hidden">
      {/* Subtle background pattern */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
      </div>

      <div className="relative container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 md:gap-10">
          {/* Text */}
          <div className="flex-1 text-white">
            <div className="flex items-center gap-2 mb-3">
              <Camera className="h-5 w-5 text-amber-400" />
              <span className="text-amber-400 text-xs font-bold uppercase tracking-widest">Sawir Soo Dir</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight mb-2">
              Sawirka alaabta aad raadinayso soo geli
            </h2>
            <p className="text-white/70 text-sm sm:text-base font-medium leading-relaxed mb-1">
              Upload a picture of what you are looking for
            </p>
            <p className="text-white/55 text-sm leading-relaxed hidden sm:block">
              Sawir noo soo dir, annaguna waxaan kuu raadinaynaa qiimaha, helitaanka iyo waqtiga diyaarinta.
            </p>
            <p className="text-white/40 text-xs leading-relaxed hidden sm:block">
              Send us a picture and we will help find the product, price, availability and lead time.
            </p>
          </div>

          {/* CTA */}
          <div className="flex flex-col items-start md:items-center gap-3 shrink-0">
            <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
              <SheetTrigger asChild>
                <button
                  className="group relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-white/30 bg-white/10 hover:bg-white/15 hover:border-amber-400/60 transition-all duration-200 cursor-pointer px-10 py-8 w-full md:w-64 text-white"
                >
                  <div className="h-16 w-16 rounded-2xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center group-hover:bg-amber-400/30 transition-colors">
                    <Camera className="h-8 w-8 text-amber-400" />
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-base">Sawir Soo Geli</p>
                    <p className="text-white/60 text-xs mt-0.5">Upload Picture</p>
                  </div>
                </button>
              </SheetTrigger>

              {/* Upload form sheet */}
              <SheetContent
                side="bottom"
                className="h-[95dvh] sm:h-[90vh] rounded-t-3xl overflow-y-auto p-0 flex flex-col"
              >
                <SheetTitle className="sr-only">Upload Product Image</SheetTitle>

                {submitted ? (
                  /* ── Success state ── */
                  <div className="flex flex-col items-center justify-center flex-1 p-8 text-center gap-6">
                    <div className="h-20 w-20 rounded-full bg-emerald-100 flex items-center justify-center">
                      <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xl font-bold text-foreground mb-1">Codsigaaga waan helnay</p>
                      <p className="text-muted-foreground text-sm">We received your request. Our team will contact you.</p>
                    </div>
                    <div className="bg-[hsl(221,60%,22%)] text-white rounded-2xl px-8 py-4 text-center">
                      <p className="text-xs text-white/60 mb-1">Reference Number</p>
                      <p className="text-3xl font-black tracking-wider text-amber-400">{submitted.ref}</p>
                      <p className="text-xs text-white/50 mt-1">Keep this number to track your request</p>
                    </div>
                    <Button
                      onClick={() => { resetForm(); setOpen(false); }}
                      className="w-full max-w-xs"
                    >
                      Done
                    </Button>
                  </div>
                ) : (
                  /* ── Upload form ── */
                  <form onSubmit={handleSubmit} className="flex flex-col flex-1">
                    {/* Header */}
                    <div className="px-6 pt-6 pb-4 border-b shrink-0">
                      <h2 className="text-lg font-bold">Sawirka alaabta soo geli</h2>
                      <p className="text-muted-foreground text-xs mt-0.5">Upload a picture of what you are looking for</p>
                    </div>

                    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

                      {/* Image upload area */}
                      <div>
                        <Label className="text-sm font-semibold mb-2 block">
                          Sawirka Alaabta <span className="text-destructive">*</span>
                          <span className="font-normal text-muted-foreground ml-1">— Product Images</span>
                        </Label>

                        {/* Hidden file input — no capture attr so both camera and gallery work on iOS/Android */}
                        <input
                          id="ir-file-input"
                          type="file"
                          accept="image/*"
                          multiple
                          className="sr-only"
                          onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
                        />

                        {/* Preview grid */}
                        {previews.length > 0 && (
                          <div className="grid grid-cols-3 gap-2 mb-3">
                            {previews.map((p) => (
                              <div key={p.id} className="relative aspect-square rounded-xl overflow-hidden border bg-muted">
                                <img src={p.preview} alt="" className="w-full h-full object-cover" />
                                <button
                                  type="button"
                                  onClick={() => removeImage(p.id)}
                                  className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                            {previews.length < 10 && (
                              <label
                                htmlFor="ir-file-input"
                                className="aspect-square rounded-xl border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/50 transition-colors flex flex-col items-center justify-center gap-1 text-muted-foreground cursor-pointer"
                              >
                                <Camera className="h-5 w-5" />
                                <span className="text-[10px] font-medium">Add more</span>
                              </label>
                            )}
                          </div>
                        )}

                        {/* Big upload label when no images — label is natively wired to the input on all mobile browsers */}
                        {previews.length === 0 && (
                          <label
                            htmlFor="ir-file-input"
                            className="w-full rounded-2xl border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30 active:bg-muted/50 transition-colors py-10 flex flex-col items-center justify-center gap-3 text-muted-foreground cursor-pointer"
                          >
                            <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                              <Camera className="h-8 w-8 text-primary" />
                            </div>
                            <div className="text-center">
                              <p className="font-semibold text-sm text-foreground">Sawir Soo Geli — Upload Images</p>
                              <p className="text-xs text-muted-foreground mt-1">Tap to use camera or choose from gallery</p>
                            </div>
                          </label>
                        )}
                        <p className="text-[11px] text-muted-foreground mt-1.5">
                          Up to 10 images. Waxaad ka qaadi kartaa sawir kameerada ama gallery-ga.
                        </p>
                      </div>

                      {/* Name */}
                      <div>
                        <Label htmlFor="ir-name" className="text-sm font-semibold mb-1 block">
                          Magacaaga <span className="text-destructive">*</span>
                          <span className="font-normal text-muted-foreground ml-1">— Your Name</span>
                        </Label>
                        <Input
                          id="ir-name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Gali magacaaga..."
                          className="h-11 text-base"
                          autoComplete="name"
                        />
                      </div>

                      {/* Phone */}
                      <div>
                        <Label htmlFor="ir-phone" className="text-sm font-semibold mb-1 block">
                          Lambarka Telefoonka <span className="text-destructive">*</span>
                          <span className="font-normal text-muted-foreground ml-1">— Phone Number</span>
                        </Label>
                        <Input
                          id="ir-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 063 400 0000"
                          className="h-11 text-base"
                          autoComplete="tel"
                          inputMode="tel"
                        />
                      </div>

                      {/* City */}
                      <div>
                        <Label className="text-sm font-semibold mb-1 block">
                          Magaalada <span className="text-destructive">*</span>
                          <span className="font-normal text-muted-foreground ml-1">— City</span>
                        </Label>
                        <Select value={city} onValueChange={setCity}>
                          <SelectTrigger className="h-11 text-base">
                            <SelectValue placeholder="Dooro magaaladaada — Select your city" />
                          </SelectTrigger>
                          <SelectContent>
                            {CITIES.map((c) => (
                              <SelectItem key={c} value={c}>{c}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Quantity (optional) */}
                      <div>
                        <Label htmlFor="ir-qty" className="text-sm font-semibold mb-1 block">
                          Tirada <span className="text-muted-foreground font-normal text-xs">(ikhtiyaari — optional)</span>
                          <span className="font-normal text-muted-foreground ml-1">— Quantity</span>
                        </Label>
                        <Input
                          id="ir-qty"
                          type="number"
                          min="1"
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          placeholder="Tirada alaabta — e.g. 5"
                          className="h-11 text-base"
                          inputMode="numeric"
                        />
                      </div>

                      {/* Description (optional) */}
                      <div>
                        <Label htmlFor="ir-desc" className="text-sm font-semibold mb-1 block">
                          Faahfaahin <span className="text-muted-foreground font-normal text-xs">(ikhtiyaari — optional)</span>
                          <span className="font-normal text-muted-foreground ml-1">— Description</span>
                        </Label>
                        <Textarea
                          id="ir-desc"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Faahfaahin kooban oo ku saabsan alaabta... Any details about the product (color, size, material, etc.)"
                          className="resize-none h-24 text-sm"
                        />
                      </div>

                    </div>

                    {/* Submit button pinned to bottom */}
                    <div className="p-5 border-t bg-background shrink-0">
                      <Button
                        type="submit"
                        className="w-full h-13 text-base font-bold bg-amber-500 hover:bg-amber-400 text-[hsl(221,60%,18%)] shadow-lg"
                        disabled={isSubmitting || previews.length === 0}
                      >
                        {isSubmitting ? (
                          <><Loader2 className="h-5 w-5 animate-spin mr-2" /> Uploading...</>
                        ) : (
                          <><Camera className="h-5 w-5 mr-2" /> Sawir Soo Dir — Submit Request</>
                        )}
                      </Button>
                      <p className="text-center text-xs text-muted-foreground mt-2">
                        No account needed · Koonto ma u baahna
                      </p>
                    </div>
                  </form>
                )}
              </SheetContent>
            </Sheet>

            <p className="text-white/50 text-xs text-center hidden md:block max-w-52">
              No account needed — submit in under a minute.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  const { data: featuredData } = useQuery<{ products: FeaturedProduct[] }>({
    queryKey: ["featured-products"],
    queryFn: async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}api/gallery?limit=6`);
      if (!res.ok) return { products: [] };
      const json = await res.json();
      return { products: json.products ?? json ?? [] };
    },
    staleTime: 5 * 60_000,
  });

  const featuredProducts = (featuredData?.products ?? []).slice(0, 6);

  useEffect(() => {
    if (isAuthenticated) setLocation("/orders");
  }, [isAuthenticated, setLocation]);

  if (isLoading || isAuthenticated) {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">

      {/* ── Header ── */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-border shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between max-w-6xl">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <div className="flex items-center justify-center bg-black rounded-xl p-1.5 shadow-sm">
              <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-8 w-8 object-contain" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-bold text-base tracking-tight text-foreground">Dalbo iyo Faa'iido</span>
              <span className="text-[10px] text-muted-foreground">Gaarsiin Bilaash Ah · Free Local Delivery</span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-0.5 text-sm font-medium">
            {[
              { href: "/",                     label: "Hoyga" },
              { href: "/gallery",              label: "Alaabta" },
              { href: "/orders/new",           label: "Codso" },
              { href: "/start-your-business",  label: "Bilow Ganacsiga" },
              { href: "/customers",            label: "Macaamiisha" },
              { href: "/agents-programme",     label: "Wakiillada" },
              { href: "/about",                label: "Naga Saabsan" },
              { href: "/#how-it-works",        label: "Sida Ay U Shaqeyso" },
              { href: "/faq",                  label: "Su'aalaha" },
              { href: "/contact",              label: "Xiriir" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-2.5 py-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors whitespace-nowrap"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right side: login + mobile hamburger */}
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="font-semibold hidden sm:inline-flex">
              <Link href="/login">Gal — Log in</Link>
            </Button>

            {/* Mobile menu */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Furan Menuyga</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 pt-8 flex flex-col">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <div className="flex items-center gap-3 mb-6 px-1">
                  <div className="flex items-center justify-center bg-black rounded-xl p-1.5">
                    <img src="/dalbo-logo.png" alt="" className="h-8 w-8 object-contain" />
                  </div>
                  <div className="flex flex-col leading-none">
                    <span className="font-bold text-sm">Dalbo iyo Faa'iido</span>
                    <span className="text-[10px] text-muted-foreground">Gaarsiin Bilaash Ah</span>
                  </div>
                </div>
                <nav className="flex flex-col gap-1 flex-1">
                  {[
                    { href: "/",                    so: "Hoyga",              en: "Home" },
                    { href: "/gallery",             so: "Alaabta",            en: "Products" },
                    { href: "/orders/new",          so: "Codso Alaab",        en: "Request a Product" },
                    { href: "/start-your-business", so: "Bilow Ganacsigaaga", en: "Start Your Dream Business" },
                    { href: "/customers",           so: "Macaamiisha",        en: "For Customers" },
                    { href: "/agents-programme",    so: "Wakiillada",         en: "Agents Programme" },
                    { href: "/about",               so: "Naga Saabsan",       en: "About Us" },
                    { href: "/#how-it-works",       so: "Sida Ay U Shaqeyso", en: "How It Works" },
                    { href: "/faq",                 so: "Su'aalaha",          en: "FAQ" },
                    { href: "/contact",             so: "Xiriir",             en: "Contact" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex flex-col px-3 py-2.5 rounded-md hover:bg-secondary transition-colors"
                    >
                      <span className="text-sm font-semibold text-foreground">{item.so}</span>
                      <span className="text-xs text-muted-foreground">{item.en}</span>
                    </Link>
                  ))}
                </nav>
                <div className="border-t pt-4 mt-auto">
                  <Button asChild className="w-full font-semibold">
                    <Link href="/login">Gal — Log in</Link>
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">

        {/* ── Hero ── */}
        <section className="relative overflow-hidden bg-[hsl(221,60%,22%)] text-white pt-14 pb-20 sm:pt-20 sm:pb-28">
          {/* Decorative background elements */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-32 -right-32 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
            <div className="absolute top-1/2 -left-20 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl" />
            <div className="absolute bottom-0 right-1/4 h-48 w-48 rounded-full bg-white/5 blur-2xl" />
            {/* Subtle dot grid */}
            <svg className="absolute inset-0 w-full h-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="dots" x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.5" fill="white" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#dots)" />
            </svg>
          </div>

          <div className="relative container mx-auto px-4 sm:px-6 max-w-4xl text-center">
            {/* Live badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-white/90 text-sm font-medium mb-8">
              <Globe className="h-3.5 w-3.5 text-amber-300" />
              Hadda waxaan u adeegaynaa Somaliland · Now serving Somaliland
            </div>

            {/* Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.1] tracking-tight mb-3">
              Dunida Ka Dalbo —{" "}
              <span className="text-amber-400">Si Fudud, Ammaan ah</span>
              <br className="hidden sm:block" />
              {" "}oo Lagu Kalsoonaan Karo
            </h1>
            <p className="text-base sm:text-xl font-medium text-white/70 mt-3 mb-6">
              Order from around the world — simply, safely and reliably.
            </p>

            {/* Intro paragraphs */}
            <div className="max-w-2xl mx-auto space-y-2 mb-10">
              <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                Dalbo iyo Faa'iido waa adeeg kuu fududeynaya inaad alaab tayo leh ka dalbato Shiinaha, Dubai, Turkiga iyo suuqyada caalamka. Waxaan kaa caawinnaa helitaanka alaabta, la xiriirka iibiyaha, hubinta dalabka, lacag-bixinta iyo gaarsiinta Somaliland.
              </p>
              <p className="text-xs sm:text-sm text-white/55 leading-relaxed">
                Dalbo iyo Faa'iido helps customers source and order quality products from China, Dubai, Turkey and international markets. We assist with product sourcing, supplier communication, order verification, payment and reliable delivery to Somaliland.
              </p>
            </div>

            {/* CTA buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center mb-8">
              <Button
                asChild
                size="lg"
                className="bg-amber-400 hover:bg-amber-300 text-[hsl(221,60%,18%)] font-bold text-base h-13 px-8 shadow-lg shadow-amber-400/20 hover:scale-[1.02] transition-transform"
              >
                <Link href="/register">
                  <Package className="mr-2 h-5 w-5" />
                  Alaabta Daawo — Browse Products
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="bg-white/10 border-white/25 text-white hover:bg-white/20 font-semibold text-base h-13 px-8"
              >
                <Link href="/orders/new">
                  Codso Alaab — Request a Product
                  <ChevronRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="bg-white/10 border-white/25 text-white hover:bg-white/20 font-semibold text-base h-13 px-8"
              >
                <Link href="/become-agent">
                  Noqo Wakiil — Become an Agent
                  <ChevronRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            </div>

            {/* Trust line */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-0 text-white/60 text-xs sm:text-sm">
              <span className="font-medium text-white/80">Qiime cad • Kharash qarsoon ma jiro • Taageero dhab ah</span>
              <span className="hidden sm:inline mx-2 text-white/30">·</span>
              <span>Transparent pricing • No hidden costs • Real customer support</span>
            </div>
          </div>
        </section>

        {/* ── Image Request ── */}
        <ImageRequestSection />

        {/* ── What We Do ── */}
        <section className="py-16 sm:py-20 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Adeegyadeenna</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                Waxaan Kuu Qabannaa
              </h2>
              <p className="text-base sm:text-lg font-semibold text-muted-foreground mt-1">What We Do</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {SERVICES.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.en} className="group rounded-2xl border border-border bg-white p-6 hover:shadow-md hover:border-primary/30 transition-all duration-200">
                    <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/15 transition-colors">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="font-bold text-base text-foreground mb-0.5">{s.so}</h3>
                    <p className="text-xs font-semibold text-amber-600 mb-3">{s.en}</p>
                    <p className="text-sm text-foreground/75 leading-relaxed mb-1">{s.desc_so}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{s.desc_en}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Featured Products ── */}
        {featuredProducts.length > 0 && (
          <section className="py-14 sm:py-16 bg-[hsl(40,20%,98%)] border-b">
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
              <div className="flex items-end justify-between mb-8">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-1">Alaabta Joogta ah</p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">Featured Products</h2>
                  <p className="text-sm text-muted-foreground mt-1">Alaabta la heli karo hadda — toos isku xidh si aad u dalbasato.</p>
                </div>
                <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex shrink-0">
                  <Link href="/gallery">
                    Dhammaan Alaabta — View All
                    <ChevronRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
                {featuredProducts.map((p) => (
                  <FeaturedProductCard key={p.id} product={p} />
                ))}
              </div>
              <div className="flex justify-center mt-6 sm:hidden">
                <Button asChild variant="outline" size="sm">
                  <Link href="/gallery">
                    Dhammaan Alaabta — View All
                    <ChevronRight className="ml-1 h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* ── How It Works ── */}
        <section id="how-it-works" className="py-16 sm:py-20 bg-[hsl(40,20%,98%)] border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
            <div className="text-center mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Habka Hawsha</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">Sida Ay U Shaqeyso</h2>
              <p className="text-base sm:text-lg font-semibold text-muted-foreground mt-1">How It Works</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-0 sm:gap-0 relative">
              {/* Connector line (desktop only) */}
              <div className="hidden sm:block absolute top-10 left-[16.67%] right-[16.67%] h-px bg-border z-0" />
              {STEPS.map((step, i) => (
                <div key={i} className="flex-1 flex flex-col items-center text-center px-4 sm:px-6 relative z-10 mb-8 sm:mb-0">
                  {/* Step number bubble */}
                  <div className="h-20 w-20 rounded-full bg-[hsl(221,60%,22%)] text-white flex items-center justify-center text-2xl font-black mb-5 shadow-lg shadow-primary/20 ring-4 ring-background">
                    {step.n}
                  </div>
                  <p className="text-sm font-semibold text-foreground leading-snug mb-1">{step.so}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{step.en}</p>
                  {/* Mobile connector */}
                  {i < STEPS.length - 1 && (
                    <div className="sm:hidden h-8 w-px bg-border my-2" />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-center mt-10">
              <Button asChild size="lg" className="bg-[hsl(221,60%,22%)] hover:bg-[hsl(221,60%,18%)] text-white font-bold px-8 h-12">
                <Link href="/register">
                  Bilow Hadda — Get Started
                  <ChevronRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ── Why Choose Us ── */}
        <section className="py-16 sm:py-20 bg-white border-b">
          <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
            <div className="text-center mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-amber-600 mb-2">Faa'iidooyinka</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">Maxaad Noogu Dooranaysaa?</h2>
              <p className="text-base sm:text-lg font-semibold text-muted-foreground mt-1">Why Choose Us</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {WHY_US.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.en} className="flex items-start gap-4 rounded-2xl border border-border bg-[hsl(40,20%,98%)] px-5 py-4">
                    <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                      <Icon className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-foreground leading-snug">{item.so}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{item.en}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Shopping Platforms ── */}
        <section className="py-14 sm:py-16 border-b bg-[hsl(40,20%,98%)]">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold">
                <span className="block">Goobaha Dalashada</span>
                <span className="block text-lg sm:text-xl font-semibold text-muted-foreground mt-1">Shopping Platforms We Support</span>
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              {PLATFORMS.map((p) => (
                <div key={p.name} className="flex flex-col items-center gap-3 rounded-2xl border bg-white p-4 sm:p-5 hover:shadow-md transition-shadow text-center">
                  <div className="h-12 w-12 rounded-xl flex items-center justify-center text-sm font-black" style={{ backgroundColor: p.bg, color: p.color }}>
                    {p.letter}
                  </div>
                  <span className="text-sm font-semibold leading-tight">{p.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Product Categories ── */}
        <section className="py-14 sm:py-16 border-b bg-white">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold">
                <span className="block">Noocyada Alaabta</span>
                <span className="block text-lg sm:text-xl font-semibold text-muted-foreground mt-1">Product Categories</span>
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <div key={cat.en} className="flex flex-col items-center gap-2 rounded-xl border bg-[hsl(40,20%,98%)] p-3.5 sm:p-4 hover:border-primary/40 hover:bg-primary/4 transition-colors text-center cursor-default">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold leading-tight">{cat.so}</p>
                      <p className="text-[11px] text-muted-foreground">{cat.en}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Shipping Options ── */}
        <section className="py-14 sm:py-16 border-b bg-[hsl(40,20%,98%)]">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold">
                <span className="block">Qaababka Rakaabka</span>
                <span className="block text-lg sm:text-xl font-semibold text-muted-foreground mt-1">Shipping Options</span>
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {SHIPPING.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.en} className={`rounded-2xl border p-5 ${s.bg} ${s.border} flex flex-col gap-3`}>
                    <div className={`h-11 w-11 rounded-xl bg-white/80 flex items-center justify-center ${s.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-bold text-base">{s.so}</p>
                      <p className="text-xs text-muted-foreground font-medium">{s.en}</p>
                    </div>
                    <p className="text-sm text-muted-foreground leading-snug">{s.desc_so}</p>
                    <p className="text-xs text-muted-foreground/70">{s.desc_en}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Payment Methods ── */}
        <section className="py-14 sm:py-16 border-b bg-white">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold">
                <span className="block">Qaababka Lacag-bixinta</span>
                <span className="block text-lg sm:text-xl font-semibold text-muted-foreground mt-1">Accepted Payment Methods</span>
              </h2>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {PAYMENTS.map((pay) => (
                <div key={pay.name} className="flex items-center gap-2.5 rounded-xl border bg-[hsl(40,20%,98%)] px-4 py-3 shadow-sm">
                  <div className="h-9 w-9 rounded-lg flex items-center justify-center text-white text-xs font-black" style={{ backgroundColor: pay.color }}>
                    {pay.logo}
                  </div>
                  <span className="font-semibold text-sm">{pay.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Final CTA ── */}
        <section className="py-16 sm:py-24 bg-[hsl(221,60%,22%)] text-white">
          <div className="container mx-auto px-4 sm:px-6 max-w-3xl text-center">
            <div className="flex justify-center mb-6">
              <div className="flex items-center justify-center bg-white/10 backdrop-blur rounded-2xl p-3 border border-white/15">
                <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-14 w-14 object-contain" />
              </div>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight">
              Bilow Dalabtaadii Maanta
            </h2>
            <p className="mt-1 text-lg font-semibold text-white/70">Start Your Order Today</p>
            <p className="mt-4 text-base text-white/75 leading-relaxed max-w-xl mx-auto">
              Dalbo alaab adduunka meel kasta — si fudud, ammaan ah, oo aan waqti badan qaadin.
            </p>
            <p className="text-sm text-white/45 mt-1">
              Order from anywhere in the world — easily, safely and quickly.
            </p>
            {/* Trust chips */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-6 mb-8">
              {["Qiime cad", "Kharash qarsoon ma jiro", "Taageero dhab ah"].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white/80 text-xs font-medium">
                  <CheckCircle2 className="h-3 w-3 text-amber-400 shrink-0" />
                  {t}
                </span>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button asChild size="lg" className="bg-amber-400 hover:bg-amber-300 text-[hsl(221,60%,18%)] font-bold text-base h-13 px-8 shadow-lg shadow-amber-400/20 hover:scale-[1.02] transition-transform">
                <Link href="/register">
                  <Package className="mr-2 h-5 w-5" />
                  Bilow Dalab — Start Order
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="bg-white/10 border-white/25 text-white hover:bg-white/20 font-semibold text-base h-13 px-8">
                <Link href="/login">
                  Gal — Log in
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* ── Footer ── */}
        <footer className="border-t bg-[hsl(221,60%,18%)] text-white/70">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl py-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {/* Brand */}
              <div>
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="flex items-center justify-center bg-white/10 rounded-xl p-1.5">
                    <img src="/dalbo-logo.png" alt="" className="h-7 w-7 object-contain" />
                  </div>
                  <div className="flex flex-col leading-none">
                    <span className="font-bold text-sm text-white">Dalbo iyo Faa'iido</span>
                    <span className="text-[10px] text-white/50">dalboiyofaido.com</span>
                  </div>
                </div>
                <p className="text-xs text-white/50 leading-relaxed">
                  Alaab tayo leh ka dalbo adduunka — si fudud, ammaan ah, oo lagu kalsoonaan karo.<br />
                  <span className="text-white/35">Quality global sourcing for Somaliland.</span>
                </p>
              </div>

              {/* Services */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-3">Adeegyada / Services</h3>
                <ul className="space-y-2">
                  {[
                    { href: "/gallery",          label: "Alaabta — Products" },
                    { href: "/orders/new",        label: "Codso Alaab — Request a Product" },
                    { href: "/become-agent",      label: "Noqo Wakiil — Become an Agent" },
                  ].map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-xs text-white/55 hover:text-white transition-colors">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Info */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-3">Macluumaad / Info</h3>
                <ul className="space-y-2">
                  {[
                    { href: "/about",            label: "Naga Saabsan — About Us" },
                    { href: "/customers",         label: "Macaamiisha — How It Works" },
                    { href: "/faq",               label: "Su'aalaha — FAQ" },
                    { href: "/contact",           label: "Nala Xiriir — Contact" },
                  ].map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-xs text-white/55 hover:text-white transition-colors">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Legal */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-3">Xeerarka / Legal</h3>
                <ul className="space-y-2">
                  {[
                    { href: "/privacy",          label: "Privacy Policy" },
                    { href: "/terms",             label: "Terms of Service" },
                    { href: "/customer-terms",    label: "Customer Terms" },
                    { href: "/agent-terms",       label: "Agent Terms" },
                    { href: "/refund-policy",     label: "Refund Policy" },
                  ].map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-xs text-white/55 hover:text-white transition-colors">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="border-t border-white/10">
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
              <p className="text-xs text-white/35">
                © {new Date().getFullYear()} Dalbo iyo Faa'iido · Somaliland · dalboiyofaido.com
              </p>
              <p className="text-xs text-white/25">
                Gaarsiin Bilaash Ah · Free Local Delivery
              </p>
            </div>
          </div>
        </footer>

      </main>
    </div>
  );
}
