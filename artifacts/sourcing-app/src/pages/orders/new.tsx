import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { useState, useRef } from "react";
import {
  useCreateOrder,
  useAddOrderImage,
  useRequestUploadUrl,
  OrderInputPlatform
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { Loader2, ImagePlus, X, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";
import { t } from "@/lib/i18n";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/lib/supabase";

const orderSchema = z.object({
  platform: z.nativeEnum(OrderInputPlatform),
  productName: z.string().optional(),
  quantity: z.coerce.number().min(1, "Tirada waa inay ka badanaataa 0"),
  color: z.string().optional(),
  size: z.string().optional(),
  model: z.string().optional(),
  customerNotes: z.string().optional(),
});

type OrderFormValues = z.infer<typeof orderSchema>;

// Simplified schema for logged-in image-upload orders
const imageRequestSchema = z.object({
  customerNotes: z.string().optional(),
});
type ImageRequestValues = z.infer<typeof imageRequestSchema>;

function BiLabel({ so, en }: { so: string; en: string }) {
  return (
    <span className="flex flex-col leading-tight">
      <span className="font-medium text-sm">{so}</span>
      <span className="text-[11px] text-muted-foreground font-normal">{en}</span>
    </span>
  );
}

/** Infer a safe MIME type from a filename when the browser reports an empty file.type.
 *  This is common on some Android gallery apps. */
function inferContentType(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "heic" || ext === "heif") return "image/jpeg"; // iOS HEIC treated as JPEG
  return "image/jpeg"; // safe default — phone camera images are almost always JPEG
}

// ── Simplified form for logged-in customers ──────────────────────────────────

function LoggedInImageUploadForm() {
  const [, setLocation] = useLocation();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ orderId: number; ref: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const requestUploadUrl = useRequestUploadUrl();

  const form = useForm<ImageRequestValues>({
    resolver: zodResolver(imageRequestSchema),
    defaultValues: { customerNotes: "" },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      if (selectedFiles.length + newFiles.length > 8) {
        toast.error("Sawirrada waa in aanay ka badnayn 8. (Max 8 screenshots)");
        return;
      }
      setSelectedFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: ImageRequestValues) => {
    if (selectedFiles.length === 0) {
      toast.error("Fadlan soo geli ugu yaraan sawir keliya. (Upload at least one screenshot)");
      return;
    }

    setIsSubmitting(true);

    // Step 1: Upload images to GCS
    const objectPaths: string[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      const contentType = file.type || inferContentType(file.name);

      setUploadProgress(`Sawirka ${i + 1} / ${selectedFiles.length} la soo gelayaa… (Uploading image ${i + 1} of ${selectedFiles.length}…)`);

      try {
        const { uploadURL, objectPath } = await requestUploadUrl.mutateAsync({
          data: { name: file.name, size: file.size, contentType },
        });

        const uploadRes = await fetch(uploadURL, {
          method: "PUT",
          headers: { "Content-Type": contentType },
          body: file,
        });

        if (!uploadRes.ok) throw new Error(`GCS returned ${uploadRes.status}`);

        objectPaths.push(objectPath);
      } catch (err) {
        const detail = err instanceof Error ? err.message : String(err);
        toast.error(
          `Sawirka ${i + 1}-aad la soo gelin kari waayo — ${detail}. ` +
          `(Image ${i + 1} failed to upload — ${detail}.) Isku day mar kale.`,
        );
        setIsSubmitting(false);
        setUploadProgress(null);
        return;
      }
    }

    setUploadProgress(null);

    // Step 2: Submit the image request with user details from session
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      const res = await fetch("/api/orders/image-request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          customerNotes: data.customerNotes || undefined,
          objectPaths,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as any).error || `HTTP ${res.status}`);
      }

      const result = await res.json() as { id: number; ref: string };
      setSubmitted({ orderId: result.id, ref: result.ref });
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      toast.error(`Dalabka abuurida ayaa ku guul-darraystay: ${detail}. (Order creation failed. Please try again.)`);
      setIsSubmitting(false);
    }
  };

  // Success state
  if (submitted) {
    const orderRef = submitted.ref || `#${submitted.orderId.toString().padStart(5, "0")}`;
    return (
      <div className="max-w-lg mx-auto pb-12 pt-8">
        <div className="bg-card border rounded-2xl shadow-sm p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
              className="w-8 h-8 text-emerald-600">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-bold">Mahadsanid! 🎉</h2>
            <p className="text-muted-foreground">Thank you — your image request has been submitted</p>
          </div>
          <div className="bg-muted/40 rounded-xl px-4 py-3 border inline-block">
            <p className="text-xs text-muted-foreground mb-0.5">Order number</p>
            <p className="font-mono font-bold text-lg">{orderRef}</p>
          </div>

          {/* WhatsApp CTA */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-4 text-left space-y-2">
            <p className="text-sm font-semibold text-emerald-900">Xariirida degdeg / Faster customer service</p>
            <p className="text-sm text-emerald-800">
              Sawirka sidoo kale WhatsApp-ka noo soo dir si aan ku jawaabno waqti gaaban.
            </p>
            <p className="text-xs text-emerald-700">
              For faster customer service, you can also send the image directly to us on WhatsApp.
            </p>
            <a
              href={`https://wa.me/252639231506?text=${encodeURIComponent(`Salaan! Codsigayga: ${orderRef} — Sawirka alaabta xigta gudi doona.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-[#25D366] text-white text-xs font-bold rounded-full px-3 py-1.5 mt-1 hover:bg-[#1ebe5c] transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.144.56 4.154 1.54 5.899L.054 23.5l5.683-1.49A11.945 11.945 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.848 0-3.57-.499-5.051-1.37l-.362-.214-3.737.979 1-3.641-.235-.374A9.96 9.96 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" />
              </svg>
              WhatsApp
            </a>
          </div>

          {/* Browse catalogue */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-4 text-left space-y-2">
            <p className="text-sm font-semibold text-blue-900">Fiiri gallerida / Check our catalogue</p>
            <p className="text-sm text-blue-800">
              Alaabta aad raadineyso waxaa laga yaabaa inay horey ugu jirtay dalabyadayada.
            </p>
            <p className="text-xs text-blue-700">
              Please also check our catalogue — the product may already be available.
            </p>
            <a href="/gallery" className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 mt-1 hover:text-blue-900 transition-colors underline">
              Fur Gallerida / Browse Products →
            </a>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              className="flex-1"
              onClick={() => setLocation(`/orders/${submitted.orderId}`)}
            >
              View My Order
            </Button>
            <Button variant="outline" className="flex-1"
              onClick={() => setLocation("/dashboard")}>
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto pb-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">{t("order.new.heading").so}</h1>
        <p className="text-muted-foreground text-sm mt-0.5">{t("order.new.heading").en}</p>
        <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
          {t("order.new.description").so}
        </p>
      </div>

      <Alert className="mb-8 bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-200">
        <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
        <AlertTitle className="font-semibold mb-2">
          {t("order.new.instructions.title").so} — {t("order.new.instructions.title").en}
        </AlertTitle>
        <AlertDescription className="space-y-3">
          <p className="font-medium italic">
            Fadlan soo geli sawirro cad oo muujinaya alaabta, qiimaha, cabbirka, midabka iyo faahfaahinta kale ee muhiimka ah.
          </p>
          <p className="text-sm">
            Please upload clear screenshots showing the product, price, size, color, and other important details. Ensure the seller's name or product code is visible if possible.
          </p>
        </AlertDescription>
      </Alert>

      <div className="bg-card border shadow-sm rounded-xl p-6 md:p-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">

            {/* Screenshots Section */}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold">{t("order.new.screenshots").so} <span className="text-destructive">*</span></h3>
                <p className="text-sm text-muted-foreground">{t("order.new.screenshots").en} — Sawirro ilaa 8</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {selectedFiles.map((file, index) => (
                  <div key={index} className="relative aspect-square rounded-lg border overflow-hidden group bg-muted">
                    <img src={URL.createObjectURL(file)} alt="Screenshot preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                {selectedFiles.length < 8 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isSubmitting}
                    className="aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-2 text-muted-foreground hover:bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ImagePlus className="h-8 w-8" />
                    <span className="text-xs font-medium">Ku dar sawir</span>
                    <span className="text-[10px] text-muted-foreground">Add Image</span>
                  </button>
                )}
              </div>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/png, image/jpeg, image/webp"
                multiple
                onChange={handleFileChange}
              />
            </div>

            <div className="h-px bg-border w-full" />

            {/* Notes only — no personal details needed for logged-in users */}
            <FormField
              control={form.control}
              name="customerNotes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <BiLabel
                      so={`${t("product.notes").so} (Ikhtiyaari)`}
                      en={`${t("product.notes").en} (Optional)`}
                    />
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Wax kasta oo gaar ah oo aad rabto in shaqaalahu ogaadaan — midabka, cabbirka, tirada…"
                      className="resize-none h-28"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="pt-2 border-t flex flex-col items-end gap-2">
              {uploadProgress && (
                <p className="text-sm text-muted-foreground text-right">{uploadProgress}</p>
              )}
              <Button type="submit" size="lg" disabled={isSubmitting || selectedFiles.length === 0}>
                {isSubmitting && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                <span className="font-semibold">{t("order.new.submit").so}</span>
                <span className="ml-1.5 text-sm font-normal opacity-80">— {t("order.new.submit").en}</span>
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}

// ── Full form for guest (unauthenticated) users ───────────────────────────────

export default function NewOrder() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  // While auth state is being determined, show nothing to avoid flicker
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Logged-in customers get the simplified image-upload form
  if (isAuthenticated) {
    return <LoggedInImageUploadForm />;
  }

  // Guests: redirect to gallery — image upload requires login
  setLocation("/gallery");
  return null;
}

function GuestNewOrder() {
  const [, setLocation] = useLocation();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{ orderId: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const createOrder = useCreateOrder();
  const addOrderImage = useAddOrderImage();
  const requestUploadUrl = useRequestUploadUrl();

  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      platform: "Alibaba",
      quantity: 1,
      productName: "",
      color: "",
      size: "",
      model: "",
      customerNotes: "",
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      if (selectedFiles.length + newFiles.length > 8) {
        toast.error("Sawirrada waa in aanay ka badnayn 8. (Max 8 screenshots)");
        return;
      }
      setSelectedFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: OrderFormValues) => {
    if (selectedFiles.length === 0) {
      toast.error("Fadlan soo geli ugu yaraan sawir keliya. (Upload at least one screenshot)");
      return;
    }

    setIsSubmitting(true);

    // ── Step 1: Upload every image to storage BEFORE creating the order.
    const objectPaths: string[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      const contentType = file.type || inferContentType(file.name);

      setUploadProgress(`Sawirka ${i + 1} / ${selectedFiles.length} la soo gelayaa… (Uploading image ${i + 1} of ${selectedFiles.length}…)`);

      try {
        const { uploadURL, objectPath } = await requestUploadUrl.mutateAsync({
          data: { name: file.name, size: file.size, contentType },
        });

        const uploadRes = await fetch(uploadURL, {
          method: "PUT",
          headers: { "Content-Type": contentType },
          body: file,
        });

        if (!uploadRes.ok) {
          throw new Error(`GCS returned ${uploadRes.status}`);
        }

        objectPaths.push(objectPath);
      } catch (err) {
        const detail = err instanceof Error ? err.message : String(err);
        toast.error(
          `Sawirka ${i + 1}-aad la soo gelin kari waayo — ${detail}. ` +
          `(Image ${i + 1} failed to upload — ${detail}.) Isku day mar kale.`,
        );
        setIsSubmitting(false);
        setUploadProgress(null);
        return;
      }
    }

    setUploadProgress(null);

    // ── Step 2: All uploads succeeded — now create the order.
    try {
      const order = await createOrder.mutateAsync({
        data: {
          ...data,
          productName: data.productName || null,
          color: data.color || null,
          size: data.size || null,
          model: data.model || null,
          customerNotes: data.customerNotes || null,
        },
      });

      // ── Step 3: Attach each uploaded objectPath to the order.
      for (const objectPath of objectPaths) {
        await addOrderImage.mutateAsync({ id: order.id, data: { objectPath } });
      }

      setSubmitted({ orderId: order.id });
    } catch (err) {
      toast.error("Dalabka abuurida ayaa ku guul-darraystay. Isku day mar kale. (Order creation failed. Please try again.)");
      setIsSubmitting(false);
    }
  };

  // ── Success state ────────────────────────────────────────────────────────────
  if (submitted) {
    const orderRef = `#${submitted.orderId.toString().padStart(5, "0")}`;
    return (
      <div className="max-w-lg mx-auto pb-12 pt-8">
        <div className="bg-card border rounded-2xl shadow-sm p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
              className="w-8 h-8 text-emerald-600">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-bold">Dalabka waa la gudbiyey! 🎉</h2>
            <p className="text-muted-foreground">Order submitted successfully</p>
          </div>
          <div className="bg-muted/40 rounded-xl px-4 py-3 border inline-block">
            <p className="text-xs text-muted-foreground mb-0.5">Order number</p>
            <p className="font-mono font-bold text-lg">{orderRef}</p>
          </div>
          <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 space-y-1 text-left">
            <p className="text-sm font-semibold text-blue-900">Maxaa xiga? — What happens next?</p>
            <p className="text-xs text-blue-700">
              Kooxdeenu waxay dib u eegi doontaa codsigaaga oo waxay kuu diri doontaa qiime
              hal ilaa laba maalmood gudahood.
            </p>
            <p className="text-xs text-blue-600">
              Our team will review your request and send you a quotation within 1–2 business days.
            </p>
          </div>
          {/* WhatsApp CTA */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-left space-y-1">
            <p className="text-xs font-semibold text-emerald-900">Xariirida degdeg / Faster service</p>
            <p className="text-xs text-emerald-700">Sawirka sidoo kale WhatsApp-ka noo soo dir si aan ku jawaabno waqti gaaban.</p>
            <p className="text-xs text-emerald-600">You can also send the image directly to us on WhatsApp for a faster response.</p>
            <a
              href={`https://wa.me/252639231506?text=${encodeURIComponent(`Salaan! Codsigayga: ${orderRef} — Sawirka alaabta xigta gudi doona.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-[#25D366] text-white text-xs font-bold rounded-full px-3 py-1.5 mt-1 hover:bg-[#1ebe5c] transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.144.56 4.154 1.54 5.899L.054 23.5l5.683-1.49A11.945 11.945 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.848 0-3.57-.499-5.051-1.37l-.362-.214-3.737.979 1-3.641-.235-.374A9.96 9.96 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" />
              </svg>
              WhatsApp
            </a>
          </div>

          {/* Browse catalogue */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-left space-y-1">
            <p className="text-xs font-semibold text-blue-900">Fiiri gallerida / Check our catalogue</p>
            <p className="text-xs text-blue-700">Alaabta aad raadineyso waxaa laga yaabaa inay horey ugu jirtay dalabyadayada.</p>
            <p className="text-xs text-blue-600">The product you need may already be available in our catalogue.</p>
            <a href="/gallery" className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 mt-1 hover:text-blue-900 transition-colors underline">
              Fur Gallerida / Browse Products →
            </a>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              className="flex-1"
              onClick={() => setLocation(`/orders/${submitted.orderId}`)}
            >
              View My Order
            </Button>
            <Button variant="outline" className="flex-1"
              onClick={() => setLocation("/dashboard")}>
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">{t("order.new.heading").so}</h1>
        <p className="text-muted-foreground text-sm mt-0.5">{t("order.new.heading").en}</p>
        <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
          {t("order.new.description").so}
        </p>
      </div>

      <Alert className="mb-8 bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-200">
        <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
        <AlertTitle className="font-semibold mb-2">
          {t("order.new.instructions.title").so} — {t("order.new.instructions.title").en}
        </AlertTitle>
        <AlertDescription className="space-y-3">
          <p className="font-medium italic">
            Fadlan soo geli sawirro cad oo muujinaya alaabta, qiimaha, cabbirka, midabka iyo faahfaahinta kale ee muhiimka ah.
          </p>
          <p className="text-sm">
            Please upload clear screenshots showing the product, price, size, color, and other important details. Ensure the seller's name or product code is visible if possible.
          </p>
        </AlertDescription>
      </Alert>

      <div className="bg-card border shadow-sm rounded-xl p-6 md:p-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">

            {/* Screenshots Section */}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold">{t("order.new.screenshots").so} <span className="text-destructive">*</span></h3>
                <p className="text-sm text-muted-foreground">{t("order.new.screenshots").en} — Sawirro ilaa 8</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {selectedFiles.map((file, index) => (
                  <div key={index} className="relative aspect-square rounded-lg border overflow-hidden group bg-muted">
                    <img src={URL.createObjectURL(file)} alt="Screenshot preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                {selectedFiles.length < 8 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isSubmitting}
                    className="aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-2 text-muted-foreground hover:bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ImagePlus className="h-8 w-8" />
                    <span className="text-xs font-medium">Ku dar sawir</span>
                    <span className="text-[10px] text-muted-foreground">Add Image</span>
                  </button>
                )}
              </div>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/png, image/jpeg, image/webp"
                multiple
                onChange={handleFileChange}
              />
            </div>

            <div className="h-px bg-border w-full my-8" />

            {/* Details Section */}
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold">{t("order.new.details").so}</h3>
                <p className="text-sm text-muted-foreground">{t("order.new.details").en}</p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="platform"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel><BiLabel so={t("product.platform").so} en={t("product.platform").en} /></FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Dooro platform" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Alibaba">Alibaba</SelectItem>
                          <SelectItem value="AliExpress">AliExpress</SelectItem>
                          <SelectItem value="SHEIN">SHEIN</SelectItem>
                          <SelectItem value="Amazon">Amazon</SelectItem>
                          <SelectItem value="Other">Goob kale (Other Website)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel><BiLabel so={t("product.quantity").so} en={t("product.quantity").en} /></FormLabel>
                      <FormControl>
                        <Input type="number" min={1} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="productName"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>
                        <BiLabel so={`${t("product.name").so} (Ikhtiyaari)`} en={`${t("product.name").en} (Optional)`} />
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Tusaale: Men's Leather Wallet" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        <BiLabel so={`${t("product.color").so} (Ikhtiyaari)`} en={`${t("product.color").en} (Optional)`} />
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Tusaale: Madow (Black)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="size"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        <BiLabel so={`${t("product.size").so} (Ikhtiyaari)`} en={`${t("product.size").en} (Optional)`} />
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Tusaale: XL ama 42" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="model"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>
                        <BiLabel so={`${t("product.model").so} (Ikhtiyaari)`} en={`${t("product.model").en} (Optional)`} />
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Haddii alaabtu leedahay lambarka gaarka ah" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="customerNotes"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>
                        <BiLabel so={t("product.notes").so} en={t("product.notes").en} />
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Wax kasta oo gaar ah oo aad rabto in shaqaalahu ogaadaan…"
                          className="resize-none h-24"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="pt-6 border-t flex flex-col items-end gap-2">
              {uploadProgress && (
                <p className="text-sm text-muted-foreground text-right">{uploadProgress}</p>
              )}
              <Button type="submit" size="lg" disabled={isSubmitting || selectedFiles.length === 0}>
                {isSubmitting && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                <span className="font-semibold">{t("order.new.submit").so}</span>
                <span className="ml-1.5 text-sm font-normal opacity-80">— {t("order.new.submit").en}</span>
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
