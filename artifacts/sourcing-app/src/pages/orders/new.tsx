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
  Form, 
  FormControl, 
  FormDescription, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Loader2, ImagePlus, X, AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";

const orderSchema = z.object({
  platform: z.nativeEnum(OrderInputPlatform),
  productName: z.string().optional(),
  quantity: z.coerce.number().min(1, "Quantity must be at least 1"),
  color: z.string().optional(),
  size: z.string().optional(),
  model: z.string().optional(),
  customerNotes: z.string().optional(),
});

type OrderFormValues = z.infer<typeof orderSchema>;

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
        toast.error("You can only upload up to 8 screenshots");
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
      toast.error("Please upload at least one screenshot");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Create order record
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

      // 2. Upload images and attach to order
      for (const file of selectedFiles) {
        // Get presigned URL
        const { uploadURL, objectPath } = await requestUploadUrl.mutateAsync({
          data: {
            name: file.name,
            size: file.size,
            contentType: file.type,
          }
        });

        // PUT to GCS
        const uploadRes = await fetch(uploadURL, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });

        if (!uploadRes.ok) throw new Error(`Failed to upload ${file.name}`);

        // Attach to order
        await addOrderImage.mutateAsync({
          id: order.id,
          data: { objectPath }
        });
      }

      toast.success("Order submitted successfully!");
      setLocation(`/orders/${order.id}`);

    } catch (err) {
      console.error(err);
      toast.error("Failed to submit order. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto pb-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Create New Order</h1>
        <p className="text-muted-foreground mt-2">
          Upload screenshots of the product you want to source. We'll review and send you a quote.
        </p>
      </div>

      <Alert className="mb-8 bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-200">
        <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
        <AlertTitle className="text-lg font-semibold text-blue-900 dark:text-blue-200 mb-2">Instructions</AlertTitle>
        <AlertDescription className="space-y-4">
          <p className="font-medium italic text-base">
            Fadlan soo geli sawirro cad oo muujinaya alaabta, qiimaha, cabbirka, midabka iyo faahfaahinta kale ee muhiimka ah.
          </p>
          <p>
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
                <h3 className="text-lg font-semibold">1. Product Screenshots <span className="text-destructive">*</span></h3>
                <p className="text-sm text-muted-foreground">Upload up to 8 images.</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {selectedFiles.map((file, index) => (
                  <div key={index} className="relative aspect-square rounded-lg border overflow-hidden group bg-muted">
                    <img 
                      src={URL.createObjectURL(file)} 
                      alt="Screenshot preview" 
                      className="w-full h-full object-cover"
                    />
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
                    <span className="text-xs font-medium">Add Image</span>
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
                <h3 className="text-lg font-semibold">2. Order Details</h3>
                <p className="text-sm text-muted-foreground">Help us process your order faster.</p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="platform"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Source Platform</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select platform" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Alibaba">Alibaba</SelectItem>
                          <SelectItem value="AliExpress">AliExpress</SelectItem>
                          <SelectItem value="SHEIN">SHEIN</SelectItem>
                          <SelectItem value="Amazon">Amazon</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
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
                      <FormLabel>Quantity</FormLabel>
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
                      <FormLabel>Product Name (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="E.g. Men's Leather Wallet" {...field} />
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
                      <FormLabel>Color (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="E.g. Black" {...field} />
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
                      <FormLabel>Size (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="E.g. XL or 42" {...field} />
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
                      <FormLabel>Model / Variant (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="If the product has a specific model code" {...field} />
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
                      <FormLabel>Additional Notes</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Any special instructions for our team..." 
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
                Submit Order
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}
