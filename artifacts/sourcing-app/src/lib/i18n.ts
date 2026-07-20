/**
 * Dalbo iyo Faa'iido — Central Translation System
 * Primary: Somali (SO)   |   Supporting: English (EN)
 *
 * Usage:
 *   import { t } from "@/lib/i18n";
 *   t("nav.myOrders")  →  { so: "Dalabaadkayga", en: "My Orders" }
 *
 * For JSX use the <Bil> component from "@/components/bil".
 */

export interface BiText {
  so: string;
  en: string;
}

const translations: Record<string, BiText> = {
  // ─── Brand ─────────────────────────────────────────────────────────────────
  "brand.name":   { so: "Dalbo iyo Faa'iido", en: "Dalbo iyo Faa'iido" },
  "brand.slogan": { so: "Gaarsiin Bilaash Ah", en: "Free Local Delivery" },

  // ─── Navigation ────────────────────────────────────────────────────────────
  "nav.dashboard":  { so: "Guddi",             en: "Dashboard" },
  "nav.home":       { so: "Bogga Hore",        en: "Home" },
  "nav.allOrders":  { so: "Dalabaadka oo dhan", en: "All Orders" },
  "nav.myOrders":   { so: "Dalabaadkayga",     en: "My Orders" },
  "nav.newOrder":   { so: "Dalab cusub",        en: "New Order" },
  "nav.shop":       { so: "Dukaan",             en: "Shop" },
  "nav.users":      { so: "Isticmaalayaasha",   en: "Users" },
  "nav.settings":   { so: "Dejimaha",           en: "Settings" },
  "nav.logout":     { so: "Ka bax",             en: "Log out" },
  "nav.adminAccount": { so: "Koontada maamulka", en: "Admin Account" },
  "nav.login":      { so: "Gal",               en: "Log in" },
  "nav.agents":     { so: "Wakiillada",        en: "Agents" },
  "nav.gallery":    { so: "Ganacsiga",         en: "Gallery" },
  "nav.saved":      { so: "Kaydsan",           en: "Saved" },
  "nav.profile":    { so: "Adigoo",            en: "Profile" },
  "admin.products": { so: "Alaabta",           en: "Products" },
  "admin.discounts":{ so: "Dhimista iyo Kuuban",en: "Discounts" },
  "admin.rewards":  { so: "Abaalmarinta",      en: "Rewards" },
  "admin.banners":  { so: "Xayeysiisyada",     en: "Banners" },

  // ─── Auth ───────────────────────────────────────────────────────────────────
  "auth.login.heading":     { so: "Ku soo dhowow",    en: "Welcome Back" },
  "auth.login.description": { so: "Gal si aad ula socoto dalabaadkaaga oo aad dalab cusub u samayso.", en: "Sign in to track your orders and create new requests." },
  "auth.login.button":      { so: "Gal",              en: "Sign in" },
  "auth.login.signingIn":   { so: "Waa la galayaa…",  en: "Signing in…" },
  "auth.login.noAccount":   { so: "Ma lihid koonto?", en: "Don't have an account?" },
  "auth.login.createOne":   { so: "Samee koonto",     en: "Create one" },

  "auth.register.heading":      { so: "Samee koontadaada",  en: "Create Your Account" },
  "auth.register.description":  { so: "Bilow inaad dalbato alaab ka timid suuqyada caalamka.", en: "Start ordering products from global marketplaces." },
  "auth.register.button":       { so: "Samee koonto",       en: "Create account" },
  "auth.register.creating":     { so: "Waa la samaynayaa…", en: "Creating account…" },
  "auth.register.hasAccount":   { so: "Koonto ma haysataa?", en: "Already have an account?" },
  "auth.register.signIn":       { so: "Gal",               en: "Sign in" },
  "auth.register.success.heading": { so: "Koontadu waa la abuuray!", en: "Account created!" },
  "auth.register.success.body":    { so: "Hubi email-kaaga si aad u xaqiijiso cinwaankaaga, kadibna gal si aad u bilaabto dalbashada.", en: "Check your email to confirm your address, then sign in to start placing orders." },
  "auth.register.success.cta":     { so: "Aad gal", en: "Go to sign in" },

  // ─── Form fields ───────────────────────────────────────────────────────────
  "field.email":           { so: "Cinwaanka email",     en: "Email address" },
  "field.password":        { so: "Furaha sirta ah",     en: "Password" },
  "field.password.min":    { so: "(ugu yaraan 8 xaraf)", en: "(min. 8 characters)" },
  "field.confirmPassword": { so: "Xaqiiji furaha sirta ah", en: "Confirm password" },

  // ─── Order pages ──────────────────────────────────────────────────────────
  "order.new.heading":     { so: "Dalab cusub samee",   en: "Create New Order" },
  "order.new.description": { so: "Soo geli sawirro alaabta aad rabto in la soo iibsado. Waxaan kugu soo diri doonnaa qiime.", en: "Upload screenshots of the product you want to source. We'll review and send you a quote." },
  "order.new.instructions.title": { so: "Tilmaamaha",  en: "Instructions" },
  "order.new.submit":      { so: "Dir dalabka",         en: "Submit Order" },
  "order.new.screenshots": { so: "1. Sawirrada alaabta", en: "1. Product Screenshots" },
  "order.new.details":     { so: "2. Faahfaahinta dalabka", en: "2. Order Details" },

  "order.detail.heading":  { so: "Faahfaahinta dalabka", en: "Order Details" },
  "order.list.heading":    { so: "Dalabaadkayga",        en: "My Orders" },
  "order.list.empty":      { so: "Weli dalab ma samayn",  en: "No orders yet" },
  "order.list.newOrder":   { so: "Samee dalab cusub",     en: "Create your first order" },

  // ─── Product fields ────────────────────────────────────────────────────────
  "product.platform":      { so: "Goobta laga dalbanayo", en: "Platform" },
  "product.name":          { so: "Magaca alaabta",        en: "Product Name" },
  "product.quantity":      { so: "Tirada",                en: "Quantity" },
  "product.color":         { so: "Midabka",               en: "Color" },
  "product.size":          { so: "Cabbirka",              en: "Size" },
  "product.colorSize":     { so: "Midabka / Cabbirka",    en: "Color / Size" },
  "product.model":         { so: "Nooca / Qaabka",        en: "Model / Variant" },
  "product.notes":         { so: "Xusuusinta dheeraadka", en: "Additional Notes" },
  "product.screenshots":   { so: "Sawirrada",             en: "Screenshots" },
  "product.supplier":      { so: "Alaab-qeybiyaha",       en: "Supplier" },
  "product.link":          { so: "Xiriiriyaha alaabta",   en: "Product Link" },
  "product.purchasedDetails": { so: "Faahfaahinta iibsiga dhabta ah", en: "Actual Purchased Details" },

  // ─── Messages ──────────────────────────────────────────────────────────────
  "messages.title":    { so: "Farriimaha",      en: "Messages" },
  "messages.send":     { so: "Dir",             en: "Send" },
  "messages.type":     { so: "Qor farriin…",   en: "Type a message…" },
  "messages.empty":    { so: "Wali farriin ma jirto", en: "No messages yet" },
  "messages.staff":    { so: "Shaqaalaha Dalbo iyo Faa'iido", en: "Dalbo iyo Faa'iido Staff" },
  "messages.you":      { so: "Adiga",           en: "You" },

  // ─── Quotation ─────────────────────────────────────────────────────────────
  "quotation.title":          { so: "Qiime-soo-jeedin",        en: "Quotation" },
  "quotation.build":          { so: "Samee qiime-soo-jeedin",  en: "Build Quotation" },
  "quotation.productCost":    { so: "Qiimaha alaabta",         en: "Product Cost" },
  "quotation.shipping":       { so: "Gaadiidka caalamiga ah",  en: "International Shipping" },
  "quotation.serviceFee":     { so: "Kharashka adeegga",       en: "Service Fee" },
  "quotation.localDelivery":  { so: "Gaarsiinta gudaha",       en: "Local Delivery" },
  "quotation.otherCharges":   { so: "Kharashyo kale",          en: "Other Charges" },
  "quotation.total":          { so: "Wadarta",                  en: "Total" },
  "quotation.send":           { so: "U dir qiimaha macmiilka", en: "Send Quotation" },
  "quotation.accept":         { so: "Aqbal qiimaha",           en: "Accept Quote" },
  "quotation.reject":         { so: "Diid qiimaha",            en: "Reject Quote" },
  "quotation.acceptDialog.title":  { so: "Aqbal qiime-soo-jeedintan?", en: "Accept this quotation?" },
  "quotation.acceptDialog.action": { so: "Haa, aqbal qiimaha",         en: "Yes, Accept Quotation" },

  // ─── Payment ───────────────────────────────────────────────────────────────
  "payment.chooseHow":    { so: "Dooro lacagta aad ku bixinayso",   en: "Choose how you want to pay" },
  "payment.payUSD":       { so: "Ku bixi Dollar",                   en: "Pay in USD" },
  "payment.paySLS":       { so: "Ku bixi Somaliland Shilling",      en: "Pay in Somaliland Shilling" },
  "payment.instructions": { so: "Tilmaamaha lacag-bixinta",         en: "Payment Instructions" },
  "payment.recipient":    { so: "Qofka lacagta loo dirayo",         en: "Recipient" },
  "payment.zaadNumber":   { so: "Lambarka ZAAD",                    en: "ZAAD Number" },
  "payment.dial":         { so: "Garaac",                           en: "Dial" },
  "payment.amount":       { so: "Lacagta la dirayo",                en: "Amount to send" },
  "payment.proof":        { so: "Caddeynta lacag-bixinta",          en: "Payment Proof" },
  "payment.txId":         { so: "Lambarka macaamilka ZAAD",         en: "ZAAD Transaction ID" },
  "payment.amountSent":   { so: "Lacagta la diray",                 en: "Amount Sent" },
  "payment.senderName":   { so: "Magacaaga",                       en: "Your Name" },
  "payment.senderNameHint": { so: "Magaca ku qoran koontadaada ZAAD", en: "Name on your ZAAD account" },
  "payment.senderPhone":  { so: "Lambarka qofka diray",             en: "Sender's ZAAD Number" },
  "payment.uploadScreenshot": { so: "Soo geli sawirka lacag-bixinta", en: "Upload Payment Screenshot" },
  "payment.submit":       { so: "Gudbi lacag-bixinta",              en: "Submit Payment" },
  "payment.submitting":   { so: "Waa la gudbinayaa…",              en: "Submitting…" },
  "payment.date":         { so: "Taariikhda lacag-bixinta",         en: "Payment Date" },

  // ─── Order status ──────────────────────────────────────────────────────────
  "status.pending_review":        { so: "Dib-u-eegis sugaya",       en: "Pending Review" },
  "status.info_requested":        { so: "Macluumaad baa laga rabaa", en: "Info Requested" },
  "status.quoted":                { so: "Qiimaha waa la diray",      en: "Quotation Sent" },
  "status.accepted":              { so: "Lacag-bixin sugaysa",       en: "Awaiting Payment" },
  "status.rejected":              { so: "Waa la diiday",             en: "Rejected" },
  "status.payment_submitted":     { so: "Lacag-bixinta waa la gudbiyey", en: "Payment Submitted" },
  "status.partial_payment":       { so: "Qayb lacag ah ayaa la bixiyey", en: "Partial Payment" },
  "status.payment_verified":      { so: "Lacag-bixinta waa la xaqiijiyey", en: "Payment Confirmed" },
  "status.ordered":               { so: "Alaabta waa la iibsaday",   en: "Purchased" },
  "status.shipped":               { so: "Safar ayey ku jirtaa",      en: "In Transit" },
  "status.delivered":             { so: "Waa la geeyey",             en: "Delivered" },
  "status.cancelled":             { so: "Macmiilku wuu joojiyey",    en: "Cancelled by Customer" },
  "status.cancellation_requested": { so: "Joojinta waa la codsaday", en: "Cancellation Requested" },

  // ─── Cancel flow ───────────────────────────────────────────────────────────
  "cancel.button":         { so: "Jooji dalabka",   en: "Cancel Order" },
  "cancel.keep":           { so: "Hayso dalabka",   en: "Keep Order" },
  "cancel.request":        { so: "Codsiga joojinta", en: "Request Cancellation" },
  "cancel.reopen":         { so: "Dib u fur dalabka", en: "Reopen Order" },

  // ─── Admin ─────────────────────────────────────────────────────────────────
  "admin.orders.heading":  { so: "Dalabaadka oo dhan", en: "All Orders" },
  "admin.users.heading":   { so: "Isticmaalayaasha",   en: "Users" },
  "admin.dashboard.heading": { so: "Guddi",            en: "Dashboard" },
  "admin.internal.hidden": { so: "Macluumaadka gudaha — macmiilku ma arko", en: "Internal Information — Hidden from Customer" },
  "admin.supplier":        { so: "Alaab-qeybiyaha",    en: "Supplier" },
  "admin.supplierLink":    { so: "Xiriiriyaha alaabta", en: "Product Link" },
  "admin.purchasedDetails": { so: "Faahfaahinta iibsiga dhabta ah", en: "Actual Purchased Details" },

  // ─── Product categories ────────────────────────────────────────────────────
  "category.clothing":   { so: "Dharka",              en: "Clothing" },
  "category.shoes":      { so: "Kabo",                en: "Shoes" },
  "category.bags":       { so: "Boogash",             en: "Bags" },
  "category.electronics":{ so: "Elektiroonig",        en: "Electronics" },
  "category.furniture":  { so: "Alaab guryeed",       en: "Furniture" },
  "category.tires":      { so: "Tayarada baabuurta",  en: "Car Tires" },
  "category.machinery":  { so: "Makiinadaha",         en: "Machinery" },
  "category.building":   { so: "Agabka dhismaha",     en: "Building Materials" },
  "category.cosmetics":  { so: "Carfiyo",             en: "Cosmetics" },
  "category.wholesale":  { so: "Xoolo-ganacsiga",     en: "Wholesale" },
  "category.other":      { so: "Kale",                en: "Other" },

  // ─── Shipping options ──────────────────────────────────────────────────────
  "shipping.air":      { so: "Diyaaradda",                   en: "Air Freight" },
  "shipping.sea":      { so: "Markabka",                     en: "Sea Freight" },
  "shipping.cheapest": { so: "Xulashada ugu jaban",          en: "Cheapest Option" },
  "shipping.fastest":  { so: "Xulashada ugu dhaqsaha badan", en: "Fastest Option" },

  // ─── Payment methods ────────────────────────────────────────────────────────
  "pay.zaad":       { so: "Zaad",       en: "Zaad" },
  "pay.edahab":     { so: "eDahab",     en: "eDahab" },
  "pay.evcplus":    { so: "EVC Plus",   en: "EVC Plus" },
  "pay.visa":       { so: "Visa",       en: "Visa" },
  "pay.mastercard": { so: "Mastercard", en: "Mastercard" },

  // ─── Platforms ─────────────────────────────────────────────────────────────
  "platform.other": { so: "Goob kale",    en: "Other Website" },

  // ─── General actions ───────────────────────────────────────────────────────
  "action.cancel":   { so: "Ka noqo",   en: "Cancel" },
  "action.save":     { so: "Keydi",     en: "Save" },
  "action.edit":     { so: "Wax ka beddel", en: "Edit" },
  "action.back":     { so: "Dib u noqo", en: "Back" },
  "action.submit":   { so: "Dir",        en: "Submit" },
  "action.loading":  { so: "Waa la shidayaa…", en: "Loading…" },

  // ─── Agent / Wakiil ────────────────────────────────────────────────────────
  "agent.becomeAgent":        { so: "Noqo Wakiil",              en: "Become an Agent" },
  "agent.application":        { so: "Codsiga Wakiilka",         en: "Agent Application" },
  "agent.dashboard":          { so: "Guddiga Wakiilka",         en: "Agent Dashboard" },
  "agent.myCustomers":        { so: "Macaamiishayda",           en: "My Customers" },
  "agent.myOrders":           { so: "Dalabaadkayda",            en: "My Orders" },
  "agent.assistedOrder":      { so: "Dalab Caawimo Ah",         en: "Assisted Order" },
  "agent.newAssistedOrder":   { so: "Dalab Cusub Caawimo",      en: "New Assisted Order" },
  "agent.earnings":           { so: "Dakhliga",                 en: "Earnings" },
  "agent.payouts":            { so: "Lacag-bixinta",            en: "Payouts" },
  "agent.requestPayout":      { so: "Codso Lacag-bixin",        en: "Request Payout" },
  "agent.agreement":          { so: "Heshiiska Wakiilka",       en: "Agent Agreement" },
  "agent.acceptAgreement":    { so: "Aqbal Heshiiska",          en: "Accept Agreement" },
  "agent.referral":           { so: "Xiriirinta Macaamiisha",   en: "Referral" },
  "agent.referralLink":       { so: "Xiriirka Xoojinta",        en: "Referral Link" },
  "agent.estimatedCommission":{ so: "Gunno La Qiyaasay",        en: "Estimated Commission" },
  "agent.earnedCommission":   { so: "Gunno La Helay",           en: "Earned Commission" },
  "agent.availableForPayout": { so: "Lacag La Bixin Karo",      en: "Available for Payout" },
  "agent.totalPaid":          { so: "Guud ahaan La Bixiyay",    en: "Total Paid" },
  "agent.pendingReview":      { so: "Codsigaaga waa la eegayaa", en: "Your application is under review" },
  "agent.approved":           { so: "La ansixiyay",             en: "Approved" },
  "agent.suspended":          { so: "La joojiyay",              en: "Suspended" },
  "agent.rejected":           { so: "La diiday",                en: "Rejected" },
  "agent.status":             { so: "Xaalada Wakiilka",         en: "Agent Status" },
  "agent.agentId":            { so: "Aqoonsiga Wakiilka",       en: "Agent ID" },
  "agent.fullName":           { so: "Magaca buuxa sharciga",    en: "Full Legal Name" },
  "agent.mobileNumber":       { so: "Lambarka telefoonka",      en: "Mobile Number" },
  "agent.zaadNumber":         { so: "Lambarka ZAAD",            en: "ZAAD Number" },
  "agent.whatsappNumber":     { so: "Lambarka WhatsApp",        en: "WhatsApp Number" },
  "agent.city":               { so: "Magaalada",                en: "City" },
  "agent.district":           { so: "Degmada",                  en: "District" },
  "agent.businessName":       { so: "Magaca ganacsiga",         en: "Business / Shop Name" },
  "agent.experience":         { so: "Khibradda",                en: "Experience" },
  "agent.expectedCustomers":  { so: "Macaamiisha la filaayo bishiiba", en: "Expected customers/month" },
  "agent.productCategories":  { so: "Noocyada alaabta",         en: "Product Categories" },
  "agent.languages":          { so: "Luqadaha la hadlo",        en: "Languages Spoken" },
  "agent.termsAgree":         { so: "Waxaan aqbalay shurucudda", en: "I agree to the terms" },
  "agent.privacyAgree":       { so: "Waxaan aqbalay xeerka sirta", en: "I agree to the privacy policy" },
  "agent.submitApplication":  { so: "Dir codsiga",              en: "Submit Application" },
  "agent.assistedBadge":      { so: "Wakiil ayaa caawiyay",     en: "Assisted by agent" },
  "agent.sourcingMarket":     { so: "Suuqa iibsiga",            en: "Sourcing Market" },
  "agent.commissionStatus":   { so: "Xaalada gunno",            en: "Commission Status" },
  "agent.totalCustomers":     { so: "Wadarta macaamiisha",      en: "Total Customers" },
  "agent.totalOrders":        { so: "Wadarta dalabaadka",       en: "Total Orders" },

  // ─── International Sourcing Partner ─────────────────────────────────────────
  "isp.dashboard":            { so: "Guddiga ISP",               en: "ISP Dashboard" },
  "isp.orders":               { so: "Dalabaadka",                en: "My Orders" },
  "isp.imageRequests":        { so: "Codsiyada Sawirka",         en: "Image Requests" },

  // ─── Admin image requests ────────────────────────────────────────────────────
  "admin.imageRequests":      { so: "Codsiyada Sawirka",         en: "Image Requests" },

  // ─── Admin agent management ────────────────────────────────────────────────
  "admin.agents":             { so: "Codsiyada Wakiillada",      en: "Agent Applications" },
  "admin.moneyCenter":        { so: "Xarunta Lacagta",           en: "Money Center" },
  "admin.agentApplications":  { so: "Codsiyada Wakiillada",     en: "Agent Applications" },
  "admin.approveAgent":       { so: "Ansaxi wakiilka",          en: "Approve Agent" },
  "admin.rejectAgent":        { so: "Diid codsiga",             en: "Reject Application" },
  "admin.suspendAgent":       { so: "Jooji wakiilka",           en: "Suspend Agent" },
  "admin.reactivateAgent":    { so: "Soo celi wakiilka",        en: "Reactivate Agent" },
  "admin.upgradeAgent":       { so: "Kor u qaad wakiilka",      en: "Upgrade to Senior Agent" },
  "admin.setCommission":      { so: "Deji qorshe gunno",        en: "Set Commission Plan" },
  "admin.createAgreement":    { so: "Samee heshiis",            en: "Create Agreement" },
  "admin.approvePayout":      { so: "Ansaxi lacag-bixinta",     en: "Approve Payout" },
  "admin.moreInfoRequired":   { so: "Macluumaad dheeraad ah baahan", en: "More Information Required" },
};

/**
 * Look up a translation key. Returns { so, en } — never undefined.
 * Falls back to the key itself if missing.
 */
export function t(key: string): BiText {
  return translations[key] ?? { so: key, en: key };
}

/** Convenience: just the Somali string */
export function so(key: string): string {
  return translations[key]?.so ?? key;
}

/** Convenience: just the English string */
export function en(key: string): string {
  return translations[key]?.en ?? key;
}
