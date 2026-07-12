/**
 * Admin — Branding Settings
 * Dalbo iyo Faa'iido — Dejimaha Calaamadda
 */
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bil } from "@/components/bil";
import { Palette } from "lucide-react";

export default function BrandingSettingsPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dejimaha Calaamadda</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Branding Settings</p>
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            <Bil so="Xogta hantida ganacsiga" en="Brand Identity" size="lg" />
          </CardTitle>
          <CardDescription>
            Magaca codsiga, calaamadda iyo macluumaadka xiriirka — Brand name, logo and contact information
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-6">

          {/* Logo preview */}
          <div className="space-y-3">
            <p className="text-sm font-semibold">
              <Bil so="Calaamadda sawirka (Logo)" en="Logo" size="sm" />
            </p>
            <div className="flex items-start gap-4 flex-wrap">
              <div className="flex items-center justify-center bg-black rounded-2xl p-5 shadow-md">
                <img
                  src="/dalbo-logo.png"
                  alt="Dalbo iyo Faa'iido"
                  className="h-28 w-auto max-w-[200px] object-contain"
                />
              </div>
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center bg-black rounded-xl p-2">
                    <img src="/dalbo-logo.png" alt="Logo compact" className="h-8 w-8 object-contain" />
                  </div>
                  <span className="text-sm text-muted-foreground">Calaamadda yar — Compact logo</span>
                </div>
                <p className="text-xs text-muted-foreground max-w-xs">
                  Sawirka calaamadda waa la dejiyey. Si aad u beddeli karto, xiriir la samee kooxda farsamada.
                  <br />
                  <span className="opacity-70">Logo is set. Contact tech team to update.</span>
                </p>
              </div>
            </div>
          </div>

          <div className="h-px bg-border" />

          {/* Brand details */}
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <InfoRow so="Magaca codsiga" en="Application name" value="Dalbo iyo Faa'iido" />
            <InfoRow so="Ereyga Soomaaliga ah" en="Somali slogan" value="Gaarsiin Bilaash Ah" />
            <InfoRow so="Ereyga Ingiriisiga ah" en="English slogan" value="Free Local Delivery" />
          </div>

          <div className="h-px bg-border" />

          {/* Contact */}
          <div>
            <p className="text-sm font-semibold mb-3">
              <Bil so="Macluumaadka xiriirka" en="Contact Information" size="sm" />
            </p>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <InfoRow so="Telefoonka taageerada" en="Support phone" value="—" />
              <InfoRow so="WhatsApp" en="WhatsApp number" value="—" />
              <InfoRow so="Email-ka taageerada" en="Support email" value="—" />
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              Si aad u beddesho macluumaadkan, xiriir la samee kooxda farsamada. Contact the tech team to update contact details.
            </p>
          </div>

        </CardContent>
      </Card>
    </div>
  );
}

function InfoRow({ so, en, value }: { so: string; en: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 bg-muted/30 rounded-lg border p-3">
      <span className="text-xs text-muted-foreground">{so} / {en}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
