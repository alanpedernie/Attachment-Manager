import { Link } from "wouter";

export default function Terms() {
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
        <span className="text-sm font-medium text-muted-foreground">Terms of Service</span>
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
            <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">Terms of Service</h1>
            <p className="text-xs text-muted-foreground">Shuruudaha Adeegga</p>
          </div>

          <p className="text-sm text-foreground/80 leading-relaxed">
            Adeegsiga bogga iyo adeegyada Dalbo iyo Faa'iido wuxuu ku xidhnaanayaa shuruudahan. Fadlan si taxadar leh u akhri.
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Use of the Dalbo iyo Faa'iido platform and services is subject to these terms. Please read carefully.
          </p>

          <ul className="space-y-3">
            {[
              { so: "Adeegga wuxuu ugu talagalay dalashada alaabta caalamka — macaamiisha Somaliland.", en: "The service is intended for international product sourcing for customers in Somaliland." },
              { so: "Macaamiishu waxay mas'uul ka yihiin saxnaanta faahfaahinta ay noo gudbiyaan.", en: "Customers are responsible for the accuracy of the information they provide." },
              { so: "Dalbo iyo Faa'iido waa dhexdhexaad — ma noqno iibiye marka hore.", en: "Dalbo iyo Faa'iido acts as an intermediary — we are not the original seller of goods." },
              { so: "Qiimaha la qoray ayaa lagu heshiin doono — kharash dheeraad ah la'aan la ogeysiinin.", en: "The quoted price is final — no additional charges will be added without notification." },
              { so: "Dalbo iyo Faa'iido ma masuuliyad ka qaadato bacdal lagu keeno sharciga iyo qawaaniinta.", en: "Dalbo iyo Faa'iido is not liable for customs duties or legal restrictions imposed by authorities." },
              { so: "Isticmaalka dambi leh ama khiyaano ah waxay keeni kartaa xirista akoonka.", en: "Fraudulent or abusive use of the platform may result in account suspension." },
              { so: "Shuruudahan waxaa laga beddeli karaa waqti walba — waxaanu kuu ogeysiineynaa isbeddelada muhiimka ah.", en: "These terms may be updated — we will notify users of significant changes." },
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
