/**
 * ShareSheet — cross-platform share component.
 *
 * On mobile: tries navigator.share() first; falls back to popover if
 * the API is unavailable or the user cancels.
 * On desktop: opens a popover with Copy Link, WhatsApp, Facebook, and Email.
 */
import { useState } from "react";
import { Share2, Copy, Mail, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "sonner";

interface ShareSheetProps {
  /** Canonical URL to share (relative paths are prefixed with the origin). */
  url: string;
  /** Product / page title. */
  title: string;
  /** Optional price label, e.g. "$12.50" or "Ask for price". */
  priceLabel?: string;
  /** Optional trigger element. Defaults to a "Wadaaji / Share" outline button. */
  trigger?: React.ReactNode;
}

export function ShareSheet({ url, title, priceLabel, trigger }: ShareSheetProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Ensure we always share a full URL
  const canonicalUrl = url.startsWith("http")
    ? url
    : `${window.location.origin}${url.startsWith("/") ? "" : "/"}${url}`;

  const shareText = priceLabel
    ? `${title} — ${priceLabel}\n${canonicalUrl}`
    : `${title}\n${canonicalUrl}`;

  async function tryNativeShare(): Promise<boolean> {
    if (typeof navigator?.share !== "function") return false;
    try {
      await navigator.share({
        title,
        text: priceLabel ? `${title} — ${priceLabel}` : title,
        url: canonicalUrl,
      });
      return true;
    } catch (err: unknown) {
      // AbortError = user dismissed; still handled (no need to open popover)
      if (err instanceof Error && err.name === "AbortError") return true;
      return false;
    }
  }

  async function handleTriggerClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const handled = await tryNativeShare();
    if (!handled) setOpen(true);
  }

  async function copyLink(e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      setCopied(true);
      toast.success("Xiriirka la koobiyeeyay / Link copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Ma koobiyeyn karo / Could not copy link");
    }
    setOpen(false);
  }

  const waText = encodeURIComponent(shareText);
  const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonicalUrl)}`;
  const mailSubject = encodeURIComponent(`Check this out: ${title}`);
  const mailBody = encodeURIComponent(
    `${shareText}\n\nFind more products at https://dalboiyofaido.com/gallery`
  );

  const defaultTrigger = (
    <Button
      variant="outline"
      className="flex-1 rounded-full border-2 border-gray-300 h-10"
    >
      <Share2 className="w-4 h-4 mr-1.5 text-gray-500" />
      <span className="text-sm">Wadaaji / Share</span>
    </Button>
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {/* Wrapper intercepts click to try native share first */}
        <div onClick={handleTriggerClick} className="contents">
          {trigger ?? defaultTrigger}
        </div>
      </PopoverTrigger>

      <PopoverContent className="w-60 p-2" align="end" sideOffset={6}>
        <p className="text-xs font-semibold text-muted-foreground px-2 py-1 mb-1">
          Wadaaji / Share
        </p>

        {/* Copy link */}
        <button
          onClick={copyLink}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm text-left"
        >
          {copied
            ? <Check className="w-4 h-4 text-green-600 flex-shrink-0" />
            : <Copy className="w-4 h-4 text-gray-500 flex-shrink-0" />}
          <span>{copied ? "Copied!" : "Koobiye xiriirka / Copy link"}</span>
        </button>

        {/* WhatsApp */}
        <a
          href={`https://wa.me/?text=${waText}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setOpen(false)}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-green-50 transition-colors text-sm"
        >
          <span className="text-base flex-shrink-0">💬</span>
          <span>WhatsApp</span>
        </a>

        {/* Facebook */}
        <a
          href={fbUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setOpen(false)}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-blue-50 transition-colors text-sm"
        >
          <span className="text-base flex-shrink-0">📘</span>
          <span>Facebook</span>
        </a>

        {/* Email */}
        <a
          href={`mailto:?subject=${mailSubject}&body=${mailBody}`}
          onClick={() => setOpen(false)}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm"
        >
          <Mail className="w-4 h-4 text-gray-500 flex-shrink-0" />
          <span>Email</span>
        </a>
      </PopoverContent>
    </Popover>
  );
}
