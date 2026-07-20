import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export type OrderStatus = 
  | "pending_review" 
  | "info_requested" 
  | "quoted" 
  | "accepted" 
  | "rejected" 
  | "payment_submitted" 
  | "partial_payment"
  | "payment_verified" 
  | "ordered"
  | "supplier_preparing"
  | "inspection"
  | "shipped"
  | "in_transit"
  | "arrived"
  | "customs"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "cancellation_requested"
  | "refunded";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  let label = status.replace(/_/g, " ");
  label = label.charAt(0).toUpperCase() + label.slice(1);

  let variantClass = "bg-secondary text-secondary-foreground";

  switch (status as OrderStatus) {
    case "pending_review":
      variantClass = "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400";
      break;
    case "info_requested":
      variantClass = "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400";
      break;
    case "quoted":
      variantClass = "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400";
      break;
    case "accepted":
      variantClass = "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400";
      break;
    case "rejected":
      variantClass = "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400";
      break;
    case "payment_submitted":
      variantClass = "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400";
      break;
    case "payment_verified":
      variantClass = "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400";
      label = "Payment Confirmed";
      break;
    case "ordered":
      variantClass = "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400";
      label = "Order Placed";
      break;
    case "supplier_preparing":
      variantClass = "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400";
      label = "Being Sourced";
      break;
    case "inspection":
      variantClass = "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-900/30 dark:text-violet-400";
      label = "Quality Check";
      break;
    case "shipped":
      variantClass = "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/30 dark:text-sky-400";
      label = "Shipped";
      break;
    case "in_transit":
      variantClass = "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/30 dark:text-sky-400";
      label = "In Transit";
      break;
    case "arrived":
      variantClass = "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400";
      label = "Arrived in Hargeisa";
      break;
    case "customs":
      variantClass = "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400";
      label = "Customs Clearance";
      break;
    case "out_for_delivery":
      variantClass = "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400";
      label = "Out for Delivery";
      break;
    case "partial_payment":
      variantClass = "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400";
      break;
    case "delivered":
      variantClass = "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-400";
      break;
    case "cancelled":
      variantClass = "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400";
      label = "Cancelled — Waa la joojiyey";
      break;
    case "cancellation_requested":
      variantClass = "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400";
      label = "Cancellation Requested";
      break;
    case "refunded":
      variantClass = "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900/30 dark:text-slate-400";
      label = "Refunded";
      break;
  }

  return (
    <Badge variant="outline" className={cn("font-medium whitespace-nowrap", variantClass, className)}>
      {label}
    </Badge>
  );
}

interface PlatformBadgeProps {
  platform: string;
  className?: string;
}

export function PlatformBadge({ platform, className }: PlatformBadgeProps) {
  let variantClass = "bg-slate-100 text-slate-700 border-slate-200";
  
  const displayName = platform === "Other" ? "Other Website" : platform;

  if (platform === "Alibaba" || platform === "AliExpress") {
    variantClass = "bg-[#FF6A00]/10 text-[#FF6A00] border-[#FF6A00]/20";
  } else if (platform === "Amazon") {
    variantClass = "bg-[#FF9900]/10 text-[#FF9900] border-[#FF9900]/20";
  } else if (platform === "SHEIN") {
    variantClass = "bg-black/5 text-black border-black/10 dark:bg-white/10 dark:text-white dark:border-white/20";
  } else if (platform === "Other") {
    variantClass = "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-300 dark:border-indigo-800";
  }

  return (
    <Badge variant="outline" className={cn("font-semibold rounded-md", variantClass, className)}>
      {displayName}
    </Badge>
  );
}

export function formatMoney(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}
