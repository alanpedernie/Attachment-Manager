import { Link } from "wouter";

export default function AgentTerms() {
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
        <span className="text-sm font-medium text-muted-foreground">Agent Terms</span>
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
            <h1 className="text-2xl sm:text-3xl font-extrabold mb-2">Agent Terms</h1>
            <p className="text-xs text-muted-foreground">Shuruudaha Wakiillada</p>
          </div>

          <p className="text-sm text-foreground/80 leading-relaxed">
            Shuruudahan waxay ku khuseyaan wakiillada la ansixiyay ee u shaqeeya Dalbo iyo Faa'iido.
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            These terms apply to approved agents working with Dalbo iyo Faa'iido to assist customers and process orders.
          </p>

          <ul className="space-y-3">
            {[
              { so: "Wakiillada waxay ka shaqeyn karaan xisbiga madax-banaan ahaan — ma aha shaqaale.", en: "Agents work as independent contractors — they are not employees of Dalbo iyo Faa'iido." },
              { so: "Gunnooyinku waxaa lagu bixiyaa dalabaadyada dhammaystiran oo kaliya.", en: "Commission is paid only on fully completed and delivered orders." },
              { so: "Heerarka gunnooyinka waxaa lagu go'aamiyaa heshiis gaar ah oo la saxiixo.", en: "Commission rates are set in an individual agreement signed at the time of approval." },
              { so: "Wakiilladu waxay u mas'uul yihiin in ay macaamiishooda siiyaan macluumaad sax ah.", en: "Agents are responsible for providing customers with accurate information about the service." },
              { so: "Khiyaano ama dhabcasho waxay keeni kartaa xirista akoonka wakiilka si deg deg ah.", en: "Fraud or misrepresentation will result in immediate suspension of the agent account." },
              { so: "Wakiilladu ma u ogola in ay macaamiisha garanaanshiyaan qiime ka duwan kan rasmi ah.", en: "Agents must not quote customers prices other than those officially provided by Dalbo iyo Faa'iido." },
              { so: "Dalbo iyo Faa'iido waxay xaq u leedahay inay joojiso heshiiska wakiil kasta oo xeer-jebiya ah.", en: "Dalbo iyo Faa'iido reserves the right to terminate the agreement with any agent who breaches these terms." },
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
