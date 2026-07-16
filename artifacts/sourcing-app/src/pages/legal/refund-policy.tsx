import { Link } from "wouter";

export default function RefundPolicy() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="bg-white border-b px-4 py-3 flex items-center gap-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex items-center justify-center bg-black rounded-xl p-1.5">
            <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-7 w-7 object-contain" />
          </div>
          <span className="font-bold text-sm">Dalbo iyo Faa'iido</span>
        </Link>
        <span className="text-muted-foreground text-sm">/</span>
        <span className="text-sm font-medium text-muted-foreground">Refund Policy</span>
      </div>

      <main className="flex-1 py-10">
        <div className="container mx-auto px-4 sm:px-6 max-w-2xl space-y-6">
          <div className="rounded-2xl bg-amber-50 border border-amber-300 px-5 py-4">
            <p className="font-bold text-amber-800 text-sm">
              ⚠️ Dukumeentigan waxaa laga sugayaa dib-u-eegis sharci.
            </p>
            <p className="text-amber-700 text-xs mt-1">
              This document is pending legal review and should not be relied upon as final legal advice.
            </p>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">Refund Policy</h1>
            <p className="text-xs text-muted-foreground">Siyaasadda Dib-u-celinta Lacagta</p>
          </div>

          <p className="text-sm text-foreground/80 leading-relaxed">
            Dalbo iyo Faa'iido waxay u deyneysaa in ay si xaq ah uga shaqeyso dacwadaha dib-u-celinta. Siyaasaddan waxay sharaxaysaa xaaladaha la dib-u-celin karo lacagta.
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Dalbo iyo Faa'iido aims to handle refund requests fairly and promptly. This policy explains the circumstances under which refunds may be issued.
          </p>

          <ul className="space-y-3">
            {[
              { so: "Haddii dalabka la joojiyaa kahor lacag-bixinta la xaqiijin — lacagta oo dhan waa la soo celin doonaa.", en: "If an order is cancelled before payment is confirmed — a full refund will be issued." },
              { so: "Haddii alaabtu ay noqoto mid khaldan ama burbursan — waxaan ka shaqeyn doonnaa xal: bedel ama dib-u-celin.", en: "If an item arrives damaged or incorrect — we will work to resolve it: replacement or refund depending on circumstances." },
              { so: "Haddii iibiyuhu xidaa alaabta — lacagta dib ayaa loo celin doonaa.", en: "If the supplier cancels the item — a full refund will be issued." },
              { so: "Dib-u-celinta waxaa lagu diri doonaa qaabkii lacagta lagu bixiyay.", en: "Refunds will be returned via the same payment method used for the original payment." },
              { so: "Dalabaadyada dhammaystiran ee la gaarsiyay oo aad aqbashay — dib-u-celinta ma suuroowdo marka laga reebo haddii alaabtu ay burbursan tahay.", en: "Completed and delivered orders that you accepted — refunds are not available unless the item is faulty or damaged." },
              { so: "Kharashka adeegga waa mid aan la soo celin karin marka dalabka la dhammaystiro.", en: "Service fees are non-refundable once an order has been fully processed." },
              { so: "Dacwada dib-u-celinta noogu soo dir: support@dalboiyofaido.com — sawirka alaabta iyo faahfaahinta ku dar.", en: "To raise a refund request: support@dalboiyofaido.com — include photos and full order details." },
            ].map((item, i) => (
              <li key={i} className="rounded-xl border bg-white px-4 py-3">
                <p className="text-sm font-semibold text-foreground">{item.so}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{item.en}</p>
              </li>
            ))}
          </ul>
        </div>
      </main>

      <footer className="bg-[hsl(221,60%,18%)] text-white/40 py-6 text-center text-xs">
        Dalbo iyo Faa'iido · Somaliland · dalboiyofaido.com
      </footer>
    </div>
  );
}
