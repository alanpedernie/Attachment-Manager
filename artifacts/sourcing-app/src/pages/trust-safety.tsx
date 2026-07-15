import { motion } from 'framer-motion';
import { Layout } from '@/components/layout';
import { Card, CardContent } from '@/components/ui/card';
import {
  Shield, AlertTriangle, CreditCard, MessageSquare, CheckCircle,
  Lock, Eye, UserCheck, Zap
} from 'lucide-react';

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
};

interface Section {
  icon: React.ElementType;
  color: string;
  titleSo: string;
  titleEn: string;
  points: Array<{ so: string; en: string }>;
}

const SECTIONS: Section[] = [
  {
    icon: UserCheck,
    color: 'text-emerald-600 bg-emerald-50',
    titleSo: 'Wakiil kasta waa la baadha',
    titleEn: 'Every agent is reviewed',
    points: [
      { so: 'Wakiil kasta waxaan u gudbinaa codsiga xaqiijinta aqoonsiga.', en: 'Every agent applicant goes through identity verification.' },
      { so: 'Wareystida ayaan la qabnaa ka hor inta aan la ansixin.', en: 'Interviews are conducted before any approval is granted.' },
      { so: 'Wakiillada la ansixiyay waxay helaan ID gaar ah iyo lambar rasmiya.', en: 'Approved agents receive a unique agent ID and official registration number.' },
      { so: 'Xaaladda wakiilka waxaad arki kartaa bogga wakiillada ah.', en: 'Agent status can be verified on our public agents directory.' },
    ],
  },
  {
    icon: AlertTriangle,
    color: 'text-red-600 bg-red-50',
    titleSo: 'Khiyaaanadu waxay keenaysaa xayiraad joogto ah',
    titleEn: 'Fraud leads to permanent removal',
    points: [
      { so: 'Wakiil khiyaameeya waxaa laga saaraa joogtada ah midka nidaamka.', en: 'Any agent found committing fraud is permanently removed from the network.' },
      { so: 'Codsiyada shaki leh waxaa la xaqiijin doonaa ka hor inta aan wax la bixin.', en: 'Suspicious transactions are flagged and reviewed before processing.' },
      { so: 'Dhamaan ficilada wakiillada waxaa lagu duubaa ogeysiis joogto ah.', en: 'All agent activities are logged with an immutable audit trail.' },
    ],
  },
  {
    icon: CreditCard,
    color: 'text-blue-600 bg-blue-50',
    titleSo: 'Lacag ha u bixinin meel kale',
    titleEn: 'Never pay outside the approved payment flow',
    points: [
      { so: 'Dalbo iyo Faa\'iido waxay ku xidaysaa lacag-bixinta nidaamka rasmiga ah oo keliya.', en: 'Dalbo iyo Faa\'iido only processes payments through the official payment flow.' },
      { so: 'Haddii wakiil kaa codsado lacag gaar ah — war naga dir si deg deg ah.', en: 'If any agent requests payment outside the platform — report it to us immediately.' },
      { so: 'Kuma ogola in lacag lagu xidho xisaab aan rasmiga ahayn.', en: 'We never ask customers to pay to unofficial accounts.' },
    ],
  },
  {
    icon: MessageSquare,
    color: 'text-violet-600 bg-violet-50',
    titleSo: 'Cabashad kasta waa la baadhaa',
    titleEn: 'Every complaint is investigated',
    points: [
      { so: 'Cabashad kasta waxaad noo diri kartaa bogga xiriirka.', en: 'Any complaint can be submitted through our contact page.' },
      { so: 'Cabashada waxaan u jaawabnaa 48 saacadood gudahood.', en: 'We respond to all complaints within 48 hours.' },
      { so: 'Wax kasta oo xad-dhaaf ah waxaa lagu qaadin doonaa tallaabo sharci.', en: 'Any serious misconduct is escalated to appropriate legal action.' },
      { so: 'Macmiilasha xuquuqdoodu waa xidid — gaar ahaan marka la bixinayaa lacag.', en: 'Customer rights are paramount — especially at the point of payment.' },
    ],
  },
];

const TIPS = [
  { icon: Lock, so: 'Hubiiso in URL-ku yahay dalboiyofaaiido.com', en: 'Always verify you are on dalboiyofaaiido.com' },
  { icon: Eye, so: 'ID-ga wakiilka hubi ka hor intaanad bixin lacag', en: 'Verify the agent\'s ID before making any payment' },
  { icon: Shield, so: 'Hub-ka lacag-bixinta si rasmiya u xido oo keliya', en: 'Use only the official checkout process' },
  { icon: Zap, so: 'Markasta si degdeg ah u soo sheeg shaki kasta', en: 'Report any suspicion immediately — don\'t wait' },
];

export default function TrustSafety() {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-12">

        {/* Hero */}
        <motion.div
          variants={fadeUp}
          initial="initial"
          animate="animate"
          transition={{ duration: 0.4 }}
          className="text-center space-y-4"
        >
          <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 px-4 py-2 rounded-full text-sm font-semibold border border-emerald-200">
            <Shield className="h-4 w-4" />
            Amaan & Kalsoonida — Trust & Safety
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Amnigaaga waa mudnaanteenna ugu weyn
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Your safety is our highest priority
          </p>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm leading-relaxed">
            Dalbo iyo Faa'iido waxay ku dhisnaatay kalsoonida. Qof kastaa oo nidaamkeenna ka mid ah waa inuu xukumaad, amaan, iyo xiligana waafaqsanaadaa.
          </p>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm leading-relaxed">
            Dalbo iyo Faa'iido is built on trust. Everyone in our network must meet our standards for accountability, safety, and respect.
          </p>
        </motion.div>

        {/* Main sections */}
        <div className="grid grid-cols-1 gap-6">
          {SECTIONS.map((sec, i) => {
            const Icon = sec.icon;
            return (
              <motion.div
                key={sec.titleEn}
                variants={fadeUp}
                initial="initial"
                animate="animate"
                transition={{ delay: 0.1 + i * 0.08, duration: 0.4 }}
              >
                <Card className="overflow-hidden border-border/60 hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 ${sec.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 space-y-3">
                        <div>
                          <h2 className="font-bold text-lg leading-tight">{sec.titleSo}</h2>
                          <p className="text-sm text-muted-foreground">{sec.titleEn}</p>
                        </div>
                        <ul className="space-y-2">
                          {sec.points.map((pt, j) => (
                            <li key={j} className="flex items-start gap-2.5">
                              <CheckCircle className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                              <div>
                                <p className="text-sm font-medium leading-snug">{pt.so}</p>
                                <p className="text-xs text-muted-foreground leading-snug">{pt.en}</p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Safety tips */}
        <motion.div
          variants={fadeUp}
          initial="initial"
          animate="animate"
          transition={{ delay: 0.5, duration: 0.4 }}
          className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 border border-slate-200 space-y-4"
        >
          <h3 className="font-bold text-lg">
            Talooyin muhiim ah — Safety tips
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TIPS.map((tip, i) => {
              const Icon = tip.icon;
              return (
                <div key={i} className="flex items-start gap-3 bg-white rounded-xl p-3 border border-slate-200 shadow-sm">
                  <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium leading-tight">{tip.so}</p>
                    <p className="text-xs text-muted-foreground leading-tight mt-0.5">{tip.en}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Contact CTA */}
        <motion.div
          variants={fadeUp}
          initial="initial"
          animate="animate"
          transition={{ delay: 0.6, duration: 0.4 }}
          className="text-center space-y-2 py-4 border-t"
        >
          <p className="font-semibold">Shaki ma qabtaa? — Have a concern?</p>
          <p className="text-sm text-muted-foreground">
            Hadaad cabashad qabto ama xaalad shaki leh arki karto, nala xiriir si deg deg ah.
          </p>
          <p className="text-sm text-muted-foreground">
            If you have a complaint or spot anything suspicious, contact us immediately.
          </p>
          <p className="text-sm font-medium text-primary mt-2">
            safety@dalboiyofaaiido.com
          </p>
        </motion.div>
      </div>
    </Layout>
  );
}
