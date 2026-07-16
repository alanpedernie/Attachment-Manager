import { Link } from "wouter";

export default function CustomerTerms() {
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
        <span className="text-sm font-medium text-muted-foreground">Customer Terms</span>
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
            <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">Customer Terms</h1>
            <p className="text-xs text-muted-foreground">Shuruudaha Macaamiisha</p>
          </div>

          <p className="text-sm text-foreground/80 leading-relaxed">
            Shuruudahan waxay ku khuseyaan macaamiisha isticmaalaya adeegyada Dalbo iyo Faa'iido si ay u dalbaseeyaan alaabta caalamka.
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            These terms specifically cover customers using Dalbo iyo Faa'iido to source and order international products.
          </p>

          <ul className="space-y-3">
            {[
              { so: "Macmiilku wuxuu xaq u leeyahay qiime cad oo kamilka ah kahor lacag-bixinta.", en: "Customers are entitled to a clear, complete quote before any payment is required." },
              { so: "Lacagta la bixiyay waxaa lagu haya si ammaan ah ilaa alaabtu la xaqiijiso.", en: "Paid funds are held securely until the order is confirmed with the supplier." },
              { so: "Joojinta la ogolaan karaa kahor lacag-bixinta la xaqiijin. Kadib lacag-bixinta, xaaladdu ku xidhantahay iibiyaha.", en: "Cancellation is accepted before payment confirmation. After payment, terms depend on the supplier." },
              { so: "Alaab khaldan ama burbursan — macmiilku waa inuu nala soo xiriiraa 48 saacadood gudahood.", en: "Damaged or incorrect items must be reported to us within 48 hours of delivery." },
              { so: "Faahfaahinta khaldan oo macmiilku bixiyay waxay caqabad ku noqon kartaa dacwada.", en: "Incorrect information provided by the customer may affect any claim or dispute." },
              { so: "Macaamiishu waxay mas'uul ka yihiin haddii alaabtu ay ku xidanto sharciyada maxalliga ah.", en: "Customers are responsible if ordered goods are subject to local import restrictions." },
              { so: "Xiriirka taageerada: support@dalboiyofaido.com", en: "Support contact: support@dalboiyofaido.com" },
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
