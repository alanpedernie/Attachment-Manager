import { Link } from "wouter";
import { usePageMeta } from "@/hooks/usePageMeta";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface FaqItem {
  q_so: string;
  q_en: string;
  a_so: string;
  a_en: string;
}

interface FaqCategory {
  id: string;
  so: string;
  en: string;
  items: FaqItem[];
}

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "ordering",
    so: "Dalashada",
    en: "Ordering",
    items: [
      {
        q_so: "Sidee dalabka loo sameeyaa?",
        q_en: "How do I place an order?",
        a_so: "Gal bogga noo soo dir faahfaahinta alaabta (sawirka, cinwaanka websaydka, ama sharaxaadda). Waxaanu kuu soo dirnaa qiime, kadibna haddaad aqbasho lacagta bixiso.",
        a_en: "Log in and submit the product details — the image, website link, or a description. We will send you a quote. Once you approve, you pay and we take it from there.",
      },
      {
        q_so: "Xog intee ah baan u baahanahay?",
        q_en: "What information do I need to provide?",
        a_so: "Sawirka alaabta ama cinwaanka websaydka, nooca/cabbirka/midabka haddii khuseyso, tirada, iyo magacaaga iyo cinwaankaaga gaarsiinta.",
        a_en: "Product image or website link, size/colour/type if relevant, quantity, and your delivery name and address in Somaliland.",
      },
      {
        q_so: "Ma ka dalbashan karaa websaydka kasta?",
        q_en: "Can I order from any website?",
        a_so: "Waxaan ka dalbaseynaa Alibaba, AliExpress, Amazon, SHEIN iyo websaydyo badan oo kale. Haddaad ka hesho websaydyo kale, nala soo xiriir.",
        a_en: "We source from Alibaba, AliExpress, Amazon, SHEIN and many others. If you have found a product on another site, contact us and we will do our best to source it.",
      },
    ],
  },
  {
    id: "pricing",
    so: "Qiimaha",
    en: "Pricing",
    items: [
      {
        q_so: "Sidee qiimaha guudka loo xisaabiyaa?",
        q_en: "How is the total price calculated?",
        a_so: "Qiimaha guudku waxa ku jira: qiimaha alaabta, kharashka rakaabka (diyaarad ama markab), kharashka adeegga, iyo gaarsiinta maxalliga ah.",
        a_en: "The total includes: the product cost, international shipping (air or sea), our service fee, and local delivery within Somaliland.",
      },
      {
        q_so: "Ma jiraan kharash qarsoon?",
        q_en: "Are there hidden fees?",
        a_so: "Maya. Qiimaha aad aragtid ayaa aad bixinaysaa. Kharash dheeraad ah oo aan la ogeysiinin ma jiro.",
        a_en: "No. The price you see is the price you pay. We are committed to transparent pricing — no surprise charges.",
      },
      {
        q_so: "Goorma qiimaha la soo diri doonaa?",
        q_en: "When do I get a quote?",
        a_so: "Waxaan isku daynaynaa in qiimaha laguugu soo diro 24–48 saacadood gudahood marka dalabka la helo.",
        a_en: "We aim to send a quote within 24–48 hours of receiving your request, depending on the complexity of the sourcing.",
      },
    ],
  },
  {
    id: "shipping",
    so: "Rakaabka",
    en: "Shipping",
    items: [
      {
        q_so: "Qaababka rakaabka ee la heli karo?",
        q_en: "What shipping options are available?",
        a_so: "Diyaaradda (dhaqso, laakiin qali ah) ama markabka (jaban, laakiin waqti badan qaata). Waxaan kuu dooran karnaa xulashada ugu jaban ama ugu dhaqsaha badan.",
        a_en: "Air freight (fast, higher cost) or sea freight (more affordable, slower). We can also choose the cheapest or fastest available option on your behalf.",
      },
      {
        q_so: "Muddo intee ah ayey gaarsiintu qaadataa?",
        q_en: "How long does delivery take?",
        a_so: "Diyaaradda: 7–21 maalmood (xaaladda alaabta iyo bilowga rakaabka). Markabka: 30–60 maalmood. Wakhtiyadu waa qiyaas — waxaan kuu ogeysiineynaa kordhinta kasta.",
        a_en: "Air freight: approximately 7–21 days depending on the product and available flights. Sea freight: approximately 30–60 days. These are estimates — we will update you on any changes.",
      },
    ],
  },
  {
    id: "tracking",
    so: "Raadraaca Dalabka",
    en: "Tracking",
    items: [
      {
        q_so: "Sidee dalabkaygii la raadraaci karaa?",
        q_en: "How do I track my order?",
        a_so: "Gal akoonkaaga — bogga dalabkaaga waxaad arki kartaa xaaladda hadda ee dalabka, iyo taariikhdii isbeddelada hore.",
        a_en: "Log in to your account — the order detail page shows the current status and a full history of every status update.",
      },
      {
        q_so: "Maxay macnaheedu yahay calaamadaha xaaladda?",
        q_en: "What do the status labels mean?",
        a_so: "Pending Review: sugida — Quote Sent: qiimaha la soo diray — Approved: la aqbalay — Payment Confirmed: lacagta la xaqiijiyay — Purchased: la dalbaday — Shipped: diyaaradda/markabka ku jira — Delivered: la gaarsiyay.",
        a_en: "Pending Review: awaiting review — Quote Sent: we have sent a quote — Approved: you approved the quote — Payment Confirmed: payment verified — Purchased: ordered from supplier — Shipped: in transit — Delivered: arrived.",
      },
    ],
  },
  {
    id: "delivery",
    so: "Gaarsiinta",
    en: "Delivery",
    items: [
      {
        q_so: "Ma gaadhi kartaa magaaladayda?",
        q_en: "Do you deliver to my city?",
        a_so: "Hadda waxaan adeegynaynaa Somaliland. Haddaad ku nool tahay meel fog, nala soo xiriir si aan kugu ogeysiino.",
        a_en: "We currently serve Somaliland. If you are in a remote area, contact us and we will advise on whether delivery is possible.",
      },
      {
        q_so: "Gaarsiinta maxalliga ah ma dhab ah inay bilaash tahay?",
        q_en: "Is local delivery really free?",
        a_so: "Haa. Gaarsiinta maxalliga ah gudaha Somaliland waxay ku jirtaa qiimaha guudka — kharash dheeraad ah la'aan.",
        a_en: "Yes. Local delivery within Somaliland is included in the total price you are quoted — no additional charge.",
      },
    ],
  },
  {
    id: "returns",
    so: "Dib-u-celinta / Joojinta",
    en: "Returns & Cancellations",
    items: [
      {
        q_so: "Ma joojin karaa dalabkaygii?",
        q_en: "Can I cancel my order?",
        a_so: "Haa, haddii lacagtu weli aan la xaqiijin. Marka lacagta la xaqiijiyay oo alaabta la dalbaday, joojinta waxay ku xidantahay xaaladda iibiyaha.",
        a_en: "Yes, if payment has not yet been confirmed. Once payment is confirmed and the order placed with the supplier, cancellation depends on the supplier's own policy.",
      },
      {
        q_so: "Maxaa dhacaa haddii alaabtu si khaldan u timid?",
        q_en: "What if the product arrives damaged or incorrect?",
        a_so: "Nala soo xiriir deg deg ah oo na soo dir sawirka alaabta. Waxaan ka shaqeyn doonnaa xal — dib-u-celinta ama beddelka xaaladda ayaa ku xidhantahay.",
        a_en: "Contact us immediately with photos of the product. We will work to find a resolution — replacement or refund depending on the situation and supplier response.",
      },
    ],
  },
  {
    id: "agents",
    so: "Wakiillada",
    en: "Agents",
    items: [
      {
        q_so: "Wakiil waa maxay?",
        q_en: "What is an agent?",
        a_so: "Wakiilku waa qof u shaqeeya Dalbo iyo Faa'iido si uu macaamiisha ku dhow uga caawiyo dalashada. Wakiilladu waxay helaan gunno dalabada dhammaystiran.",
        a_en: "An agent is a person who works with Dalbo iyo Faa'iido to help nearby customers place orders. Agents earn commission on completed orders.",
      },
      {
        q_so: "Ma u baahan tahay wakiil si aad u dalbasato?",
        q_en: "Do I need an agent to order?",
        a_so: "Maya. Waxaad si toos ah u dalbasan kartaa onliin adigoo akoon samaynaya. Wakiil waxaa loola jeedo macaamiisha ka faa'iideysan kara caawinta shakhsi ahaaneed.",
        a_en: "No. You can order directly online by creating an account. An agent is an optional resource for customers who prefer in-person assistance.",
      },
    ],
  },
  {
    id: "payments",
    so: "Lacag-bixinta",
    en: "Payments",
    items: [
      {
        q_so: "Qaababka lacag-bixinta ee la aqbalaa?",
        q_en: "What payment methods are accepted?",
        a_so: "Waxaan aqbalnaa: Zaad, eDahab, EVC Plus, Visa, iyo Mastercard. Qaabka lagu bixinayo waxaa lagu muujiyaa dalabkaaga marka qiimaha la aqbalo.",
        a_en: "We accept: Zaad, eDahab, EVC Plus, Visa and Mastercard. Payment details will be shared with you when you approve a quote.",
      },
      {
        q_so: "Ammaan ma tahay lacagta bixinta?",
        q_en: "Is it safe to pay?",
        a_so: "Haa. Lacagta waxaa lagu haya si ammaan ah ilaa alaabtu xaqiijido. Waxaan lacagta u dirin doonaa iibiyaha oo keliya marka alaabta la hubiyo.",
        a_en: "Yes. Payment is handled securely. We only release funds to the supplier once the order is confirmed and goods dispatched. Your money is protected throughout.",
      },
    ],
  },
  {
    id: "requests",
    so: "Codsiyada Gaarka ah",
    en: "Product Requests",
    items: [
      {
        q_so: "Ma codsan karaa alaab aan ku jirin golaha?",
        q_en: "Can I request a product not in the gallery?",
        a_so: "Haa. Dalabka cusub wuxuu kuu ogolaanayaa inaad faahfaahinta alaabta kasta galisid — sawirka, cinwaanka, ama sharaxaadda — oo aannu ku raadino.",
        a_en: "Yes. A new order request allows you to enter details for any product — image, link or description — and we will source it for you.",
      },
      {
        q_so: "Sidee dalabka gaar ah (custom) loo sameeyo?",
        q_en: "How do I request something custom or wholesale?",
        a_so: "Ku qor sharaxaadda faahfaahsan dalabkaaga — tirada, nooca, cabbirka, midabka, iyo heerka tayada. Waxaan kugula soo xiriirnaa si aan wax dheeraad ah kaguugu waydiinno.",
        a_en: "Include a detailed description in your order request — quantity, type, dimensions, colour, and quality requirements. We will reach out with any follow-up questions before sourcing.",
      },
    ],
  },
];

export default function FAQ() {
  usePageMeta({ title: "Su'aalaha — FAQ", description: "Frequently asked questions about ordering, shipping, payment and delivery with Dalbo iyo Faa'iido.", path: "/faq" });
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Nav strip */}
      <div className="bg-white border-b px-4 py-3 flex items-center gap-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex items-center justify-center bg-black rounded-xl p-1.5">
            <img src="/dalbo-logo.png" alt="Dalbo iyo Faa'iido" className="h-7 w-7 object-contain" />
          </div>
          <span className="font-bold text-sm">Dalbo iyo Faa'iido</span>
        </Link>
        <span className="text-muted-foreground text-sm">/</span>
        <span className="text-sm font-medium text-muted-foreground">Su'aalaha — FAQ</span>
      </div>

      {/* Hero */}
      <section className="bg-[hsl(221,60%,22%)] text-white py-14 sm:py-16 text-center px-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-3">Su'aalaha Badanaa La Weydiiyo</p>
        <h1 className="text-3xl sm:text-4xl font-extrabold mb-2">Frequently Asked Questions</h1>
        <p className="text-white/60 text-sm max-w-lg mx-auto">
          Jawaabaha su'aalaha ugu badan ee macaamiishu ka weydiiyan. / Answers to the most common questions from our customers.
        </p>
      </section>

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 sm:px-6 max-w-3xl space-y-8">
          {FAQ_CATEGORIES.map((cat) => (
            <div key={cat.id}>
              <h2 className="text-lg font-extrabold mb-1">{cat.so}</h2>
              <p className="text-sm text-amber-600 font-semibold mb-4">{cat.en}</p>
              <Accordion type="single" collapsible className="space-y-2">
                {cat.items.map((item, i) => (
                  <AccordionItem
                    key={i}
                    value={`${cat.id}-${i}`}
                    className="rounded-2xl border bg-white px-5 data-[state=open]:border-primary/30"
                  >
                    <AccordionTrigger className="py-4 text-left hover:no-underline">
                      <div>
                        <p className="font-semibold text-sm text-foreground leading-snug">{item.q_so}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{item.q_en}</p>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-4">
                      <p className="text-sm text-foreground/80 leading-relaxed mb-2">{item.a_so}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.a_en}</p>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          ))}

          <div className="rounded-2xl bg-[hsl(221,60%,22%)] text-white px-6 py-6 text-center">
            <p className="font-bold mb-1">Su'aal kale ma qabtaa?</p>
            <p className="text-white/70 text-sm mb-4">Have another question not listed here?</p>
            <Link href="/contact" className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-[hsl(221,60%,18%)] font-bold rounded-xl px-5 py-2.5 text-sm transition-colors">
              Nala Xiriir — Contact Us
            </Link>
          </div>
        </div>
      </main>

      <footer className="bg-[hsl(221,60%,18%)] text-white/40 py-6 text-center text-xs">
        Dalbo iyo Faa'iido · Somaliland · dalboiyofaido.com
      </footer>
    </div>
  );
}
