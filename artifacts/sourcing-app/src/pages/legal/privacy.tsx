import { Link } from "wouter";

export default function Privacy() {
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
        <span className="text-sm font-medium text-muted-foreground">Privacy Policy</span>
      </div>

      <main className="flex-1 py-10">
        <div className="container mx-auto px-4 sm:px-6 max-w-2xl space-y-6">
          {/* Warning banner */}
          <div className="rounded-2xl bg-amber-50 border border-amber-300 px-5 py-4">
            <p className="font-bold text-amber-800 text-sm">
              ⚠️ Dukumeentigan waxaa laga sugayaa dib-u-eegis sharci.
            </p>
            <p className="text-amber-700 text-xs mt-1">
              This document is pending legal review and should not be relied upon as final legal advice.
            </p>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">Privacy Policy</h1>
            <p className="text-xs text-muted-foreground">Siyaasadda Xogta Gaarka ah</p>
          </div>

          <p className="text-sm text-foreground/80 leading-relaxed">
            Dalbo iyo Faa'iido waxay ku go'aamisay in ay ilaaliso xogta gaarka ah ee macaamiisheeda. Dukumeentigan wuxuu sharaxaa nooca xogta aan uruurinno, sida aan u isticmaalno, iyo xuquuqdaada ku saabsan xogta.
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Dalbo iyo Faa'iido is committed to protecting the personal information of our customers. This document explains what data we collect, how we use it, and your rights regarding that data.
          </p>

          <ul className="space-y-3">
            {[
              { so: "Waxaan uruurinnaa: magacaaga, iimaylka, cinwaanka gaarsiinta, iyo faahfaahinta dalabka.", en: "We collect: your name, email, delivery address, and order details." },
              { so: "Xogta waxaan u isticmaalnaa oo kaliya adeegyada dalashada iyo xiriirka macmiilka.", en: "Data is used solely for order fulfilment and customer communication." },
              { so: "Xogta laguma iibin doono dhinac saddexaad. Laguma wadaagi doono salidada xogta aan adeeggeena u baahnayn.", en: "We do not sell your data. It is not shared with third parties beyond what is necessary for our service." },
              { so: "Waxaad xaq u leedahay inaad aragto, saxdo, ama tirtirto xogta aad noo siisay.", en: "You have the right to access, correct, or delete the personal data you have provided to us." },
              { so: "Si xogta loo ilaalinayo, waxaan isticmaalnaa nidaamyada ammaan ee caadiga ah.", en: "We use standard security practices to protect your data from unauthorised access." },
              { so: "Haddaad su'aalo qabtid, nala soo xiriir: support@dalboiyofaido.com", en: "For any questions, contact us: support@dalboiyofaido.com" },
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
