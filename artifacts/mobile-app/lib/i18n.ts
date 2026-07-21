/**
 * Bilingual strings — Somali / English
 * Usage: t('key') or t('key', 'so') for Somali
 */

export type Lang = 'en' | 'so';

const strings: Record<string, { en: string; so: string }> = {
  // Auth
  welcome: { en: "Welcome back", so: "Ku soo dhowow" },
  signIn: { en: "Sign In", so: "Gal" },
  signUp: { en: "Create Account", so: "Abuur Xisaab" },
  email: { en: "Email", so: "Iimeyl" },
  password: { en: "Password", so: "Furaha sirta" },
  firstName: { en: "First Name", so: "Magaca Koowaad" },
  lastName: { en: "Last Name", so: "Magaca Dambe" },
  noAccount: { en: "Don't have an account?", so: "Ma haysatid xisaab?" },
  haveAccount: { en: "Already have an account?", so: "Horay u haysataa xisaab?" },
  forgotPassword: { en: "Forgot password?", so: "Ma ilowday furaha sirta?" },
  logout: { en: "Sign Out", so: "Ka Bixi" },

  // Navigation
  home: { en: "Shop", so: "Dukaan" },
  orders: { en: "Orders", so: "Dalabyo" },
  profile: { en: "Profile", so: "Xogta" },
  customers: { en: "Customers", so: "Macaamiisha" },

  // Gallery
  gallery: { en: "Product Gallery", so: "Sheybaarka Alaabta" },
  askForPrice: { en: "Ask for Price", so: "Weydii Qiimaha" },
  viewDetails: { en: "View Details", so: "Faahfaahin" },
  noProducts: { en: "No products available", so: "Alaab kuma jirto" },
  searchProducts: { en: "Search products...", so: "Raadi alaab..." },

  // Orders
  myOrders: { en: "My Orders", so: "Dalabyadayda" },
  orderRef: { en: "Order", so: "Dalabka" },
  noOrders: { en: "No orders yet", so: "Wali dalabbo ma jiraan" },
  orderDate: { en: "Ordered", so: "La dalabay" },
  viewOrder: { en: "View Order", so: "Arag Dalabka" },
  trackOrder: { en: "Track Order", so: "Raadi Dalabka" },
  cancelOrder: { en: "Cancel Order", so: "Jooji Dalabka" },
  acceptQuote: { en: "Accept Quote", so: "Aqbal Qiimaha" },
  rejectQuote: { en: "Reject Quote", so: "Diid Qiimaha" },

  // Status labels
  pending_review: { en: "Pending Review", so: "Sugaya Dib-u-eegis" },
  info_requested: { en: "Info Requested", so: "Macluumaad La Codsaday" },
  quoted: { en: "Quoted", so: "Qiime La Siiyay" },
  accepted: { en: "Accepted", so: "La Aqbalay" },
  payment_submitted: { en: "Payment Submitted", so: "Lacag-Bixin La Diray" },
  partial_payment: { en: "Partial Payment", so: "Lacag-Bixin Qayb" },
  payment_verified: { en: "Payment Verified", so: "Lacag-Bixin La Xaqiijiyay" },
  ordered: { en: "Ordered", so: "La Dalabay" },
  supplier_preparing: { en: "Supplier Preparing", so: "Shirkadu Diyaarisaa" },
  inspection: { en: "Inspection", so: "Hubinta Tayada" },
  shipped: { en: "Shipped", so: "La Dirtay" },
  in_transit: { en: "In Transit", so: "Socda" },
  arrived: { en: "Arrived", so: "Yimi" },
  customs: { en: "Customs", so: "Kastam" },
  out_for_delivery: { en: "Out for Delivery", so: "Dhoofaya" },
  delivered: { en: "Delivered", so: "La Gaarsiyay" },
  cancelled: { en: "Cancelled", so: "La Joojiyay" },
  cancellation_requested: { en: "Cancellation Requested", so: "Joojinta La Codsaday" },
  rejected: { en: "Rejected", so: "La Diidday" },
  refunded: { en: "Refunded", so: "La Celiyay" },

  // Profile
  role_customer: { en: "Customer", so: "Macmiil" },
  role_agent: { en: "Agent", so: "Wakiil" },
  role_admin: { en: "Admin", so: "Maareye" },
  role_staff: { en: "Staff", so: "Shaqaale" },

  // Agent
  myCustomers: { en: "My Customers", so: "Macaamishayda" },
  agentOrders: { en: "Customer Orders", so: "Dalabyo Macaamiisha" },
  noCustomers: { en: "No customers assigned yet", so: "Wali macaamiil la siiyay ma jiraan" },

  // Common
  loading: { en: "Loading...", so: "Sugaya..." },
  error: { en: "Something went wrong", so: "Wax khalad ah ayaa dhacay" },
  retry: { en: "Try Again", so: "Mar Kale Isku Day" },
  quantity: { en: "Quantity", so: "Tirada" },
  notes: { en: "Notes", so: "Xusuusin" },
  submit: { en: "Submit", so: "Dir" },
  cancel: { en: "Cancel", so: "Jooji" },
  save: { en: "Save", so: "Kaydi" },
  close: { en: "Close", so: "Xir" },

  // Quotation
  quotation: { en: "Quotation", so: "Qiimeeye" },
  totalPrice: { en: "Total Price", so: "Wadarta Qiimaha" },
  productPrice: { en: "Product Price", so: "Qiimaha Badeecada" },
  shipping: { en: "Shipping", so: "Gaadiidka" },
  localDelivery: { en: "Local Delivery", so: "Gaadhsiinta Deegaanka" },

  // Platforms
  from: { en: "From", so: "Ka" },
};

let _lang: Lang = 'en';

export function setLang(lang: Lang) {
  _lang = lang;
}

export function getLang(): Lang {
  return _lang;
}

export function t(key: string, lang?: Lang): string {
  const l = lang ?? _lang;
  return strings[key]?.[l] ?? strings[key]?.['en'] ?? key;
}
