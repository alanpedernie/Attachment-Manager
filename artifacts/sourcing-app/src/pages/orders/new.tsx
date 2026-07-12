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

function BiLabel({ so, en }: { so: string; en: string }) {
  return (
    <span className="flex flex-col leading-tight">
      <span className="font-medium text-sm">{so}</span>
      <span className="text-[11px] text-muted-foreground font-normal">{en}</span>
    </span>
  );
}

export default function NewOrder() {
  const [, setLocation] = useLocation();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
    try {
      const order = await createOrder.mutateAsync({
        data: {
          ...data,
          productName: data.productName || null,
          color: data.color || null,
          size: data.size || null,
          model: data.model || null,
          customerNotes: data.customerNotes || null,
        }
      });

      for (const file of selectedFiles) {
        const { uploadURL, objectPath } = await requestUploadUrl.mutateAsync({
          data: { name: file.name, size: file.size, contentType: file.type }
        });

        const uploadRes = await fetch(uploadURL, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });

        if (!uploadRes.ok) throw new Error(`Failed to upload ${file.name}`);

        await addOrderImage.mutateAsync({ id: order.id, data: { objectPath } });
      }

      toast.success("Dalabka si guul ah baa loo gudbiyey! (Order submitted successfully!)");
      setLocation(`/orders/${order.id}`);

    } catch (err) {
      console.error(err);
      toast.error("Gudbinta dalabka waxay ku guul-darraysan tahay. Isku day mar kale.");
      setIsSubmitting(false);
    }
  };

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
                    className="aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-2 text-muted-foreground hover:bg-secondary transition-colors"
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

            <div className="pt-6 border-t flex justify-end">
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
