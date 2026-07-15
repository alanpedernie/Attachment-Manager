/**
 * Phase 1 — Upload all product images to GCS and save objectPaths to JSON.
 * Run: node artifacts/api-server/scripts/upload-product-images.mjs
 */
import { readFileSync, writeFileSync } from 'fs';
import { randomUUID } from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = path.resolve(__dirname, '../../..');
const ASSETS_DIR = path.join(WORKSPACE_ROOT, 'attached_assets');
const OUTPUT = path.join(__dirname, 'product-seed-data.json');

const SIDECAR = 'http://127.0.0.1:1106';
const PRIVATE_DIR = (process.env.PRIVATE_OBJECT_DIR ?? '').replace(/\/$/, '');
if (!PRIVATE_DIR) throw new Error('PRIVATE_OBJECT_DIR not set');

function parseBucketPath(fullPath) {
  const parts = fullPath.replace(/^\//, '').split('/');
  return { bucketName: parts[0], objectPrefix: parts.slice(1).join('/') };
}

async function signPutUrl(bucketName, objectName) {
  const res = await fetch(`${SIDECAR}/object-storage/signed-object-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bucket_name: bucketName,
      object_name: objectName,
      method: 'PUT',
      expires_at: new Date(Date.now() + 900_000).toISOString(),
    }),
  });
  if (!res.ok) throw new Error(`Sidecar sign failed (${res.status}): ${await res.text()}`);
  return (await res.json()).signed_url;
}

async function uploadImage(filename) {
  const { bucketName, objectPrefix } = parseBucketPath(PRIVATE_DIR);
  const objectId = randomUUID();
  const objectName = objectPrefix ? `${objectPrefix}/products/${objectId}` : `products/${objectId}`;
  const signedUrl = await signPutUrl(bucketName, objectName);
  const data = readFileSync(path.join(ASSETS_DIR, filename));
  const res = await fetch(signedUrl, {
    method: 'PUT',
    headers: { 'Content-Type': 'image/png' },
    body: data,
  });
  if (!res.ok) throw new Error(`GCS upload failed (${res.status})`);
  const objectPath = `/objects/products/${objectId}`;
  console.log(`  ✓ ${filename.slice(0, 8)}... → ${objectPath}`);
  return objectPath;
}

const BAG_EN = 'A complete luxury evening set featuring an elegant bag, necklace, earrings and bracelet with sparkling decorative stones. Designed for weddings, engagements, parties and other special occasions. Stylish, coordinated and ready to complete an elegant look.';
const BAG_SO = 'Set habeen oo dhammeystiran kana kooban boorso qurux badan, kabtan, luugo iyo gacan-gashi dhalaalaya. Ku habboon aroosyada, meherka, xafladaha iyo munaasabadaha gaarka ah. Naqshad isku dhafan oo haweeneyda siinaysa muuqaal xarrago leh.';
const DRESS_EN = "An elegant full-length women's evening dress with long sleeves, a flowing skirt and a flattering gathered waist. Designed in Denmark and professionally sewn. Suitable for weddings, engagements, celebrations and other special occasions.";
const DRESS_SO = 'Dhar dumar oo dheer, gacmo dhaadheer leh, dhexda si qurux badan looga habeeyey, goonnaduna si jilicsan u fidsan tahay. Naqshadda waxaa lagu sameeyey Denmark, waxaana loo tolay si xirfad leh. Ku habboon aroosyada, meherka, xafladaha iyo munaasabadaha gaarka ah.';

// image file → product + cover flag
const MANIFEST = [
  {
    slug: 'luxury-golden-envelope-clutch-jewelry-set',
    name: 'Luxury Golden Envelope Clutch & Jewelry Set',
    name_so: 'Boorsada Habeenka iyo Set Burkaato oo Dahabi ah',
    category: 'bags', description: BAG_EN, description_so: BAG_SO,
    available_colors: ['Golden'], moq: 1, status: 'limited',
    tags: ['new_arrival','premium','limited_offer','trending'],
    supplier_cost: '8.00',
    internal_notes: 'Supplier cost USD 8 per complete bag + jewelry set. Admin-only — do not show publicly.',
    is_hidden: true,
    images: [
      { file: '313C52CC-0C6A-4A2A-B6B0-BE6ABF3308E8_1784151287323.png', isCover: true },
    ],
  },
  {
    slug: 'luxury-golden-bow-handbag-jewelry-set',
    name: 'Luxury Golden Bow-Handle Handbag & Jewelry Set',
    name_so: 'Boorsada Habeenka iyo Set Burkaato oo Cirro Dahabi ah',
    category: 'bags', description: BAG_EN, description_so: BAG_SO,
    available_colors: ['Golden'], moq: 1, status: 'limited',
    tags: ['new_arrival','premium','limited_offer','trending'],
    supplier_cost: '8.00',
    internal_notes: 'Supplier cost USD 8 per complete bag + jewelry set. Admin-only — do not show publicly.',
    is_hidden: true,
    images: [
      { file: '7D972041-9CE9-4B8D-89CA-D4DF624CBFB7_1784151287323.png', isCover: true },
    ],
  },
  {
    // BD7047CE is smooth satin silver; C66FA74B is a second promo shot of the same set design
    slug: 'luxury-silver-crystal-envelope-clutch-jewelry-set',
    name: 'Luxury Silver Crystal Envelope Clutch & Jewelry Set',
    name_so: 'Boorsada Habeenka iyo Set Burkaato oo Lacag Dhalaalaya ah',
    category: 'bags', description: BAG_EN, description_so: BAG_SO,
    available_colors: ['Silver'], moq: 1, status: 'limited',
    tags: ['new_arrival','premium','limited_offer','trending'],
    supplier_cost: '8.00',
    internal_notes: 'Supplier cost USD 8 per complete bag + jewelry set. Admin-only — do not show publicly.',
    is_hidden: true,
    images: [
      { file: 'BD7047CE-C20A-4BC7-B0AB-242E993B00A5_1784151287323.png', isCover: true },
      { file: 'C66FA74B-4741-462D-BF32-6F026ACDD308_1784151287323.png', isCover: false },
    ],
  },
  {
    slug: 'luxury-light-gold-textured-clutch-jewelry-set',
    name: 'Luxury Light Gold Textured Clutch & Jewelry Set',
    name_so: 'Boorsada Habeenka iyo Set Burkaato oo Dahab Fudud ah',
    category: 'bags', description: BAG_EN, description_so: BAG_SO,
    available_colors: ['Light Gold'], moq: 1, status: 'limited',
    tags: ['new_arrival','premium','limited_offer','trending'],
    supplier_cost: '8.00',
    internal_notes: 'Supplier cost USD 8 per complete bag + jewelry set. Admin-only — do not show publicly.',
    is_hidden: true,
    images: [
      { file: 'F82A00D5-2CF7-4B04-9704-02233C4E8BA1_1784151287323.png', isCover: true },
    ],
  },
  {
    // A03101DF is a distinctly different glitter-silver triangular clutch design
    slug: 'luxury-silver-glitter-clutch-jewelry-set',
    name: 'Luxury Silver Glitter Clutch & Jewelry Set',
    name_so: 'Boorsada Habeenka iyo Set Burkaato oo Lacagaha Dhalaalaya ah',
    category: 'bags', description: BAG_EN, description_so: BAG_SO,
    available_colors: ['Silver'], moq: 1, status: 'limited',
    tags: ['new_arrival','premium','limited_offer','trending'],
    supplier_cost: '8.00',
    internal_notes: 'Supplier cost USD 8 per complete bag + jewelry set. Admin-only — do not show publicly.',
    is_hidden: true,
    images: [
      { file: 'A03101DF-8982-4719-9D2D-0459949CD0EC_1784151287323.png', isCover: true },
    ],
  },
  // ── Dresses (3 separate drafts — schema has no variant table) ──────────────
  {
    slug: 'xariir-premium-evening-dress-white',
    name: 'Xariir Premium Long-Sleeve Evening Dress – White',
    name_so: 'Dharka Xariirta Dheer ee Dumarka – Cad',
    category: 'womens_fashion', description: DRESS_EN, description_so: DRESS_SO,
    available_colors: ['White'], moq: 1, status: 'available',
    tags: ['premium','new_arrival','special_occasion','designed_in_denmark'],
    supplier_cost: '60.00',
    internal_notes: 'Production cost USD 50–70 per dress depending on size and sewing. Designed in Denmark. Material: silk-look premium flowing fabric. Admin-only — do not show publicly.',
    is_hidden: true,
    images: [
      { file: 'FD78E040-4178-4B52-A85C-1741B61FBF3B_1784151287323.png', isCover: true },
    ],
  },
  {
    slug: 'xariir-premium-evening-dress-sage-green',
    name: 'Xariir Premium Long-Sleeve Evening Dress – Sage Green',
    name_so: 'Dharka Xariirta Dheer ee Dumarka – Cagaar',
    category: 'womens_fashion', description: DRESS_EN, description_so: DRESS_SO,
    available_colors: ['Sage Green'], moq: 1, status: 'available',
    tags: ['premium','new_arrival','special_occasion','designed_in_denmark'],
    supplier_cost: '60.00',
    internal_notes: 'Production cost USD 50–70 per dress depending on size and sewing. Designed in Denmark. Material: silk-look premium flowing fabric. Admin-only — do not show publicly.',
    is_hidden: true,
    images: [
      { file: 'D491C4D5-1260-4242-B0EA-07B8CF3DBE1E_1784151287323.png', isCover: true },
    ],
  },
  {
    slug: 'xariir-premium-evening-dress-pink',
    name: 'Xariir Premium Long-Sleeve Evening Dress – Pink',
    name_so: 'Dharka Xariirta Dheer ee Dumarka – Guduud Dheg',
    category: 'womens_fashion', description: DRESS_EN, description_so: DRESS_SO,
    available_colors: ['Pink'], moq: 1, status: 'available',
    tags: ['premium','new_arrival','special_occasion','designed_in_denmark'],
    supplier_cost: '60.00',
    internal_notes: 'Production cost USD 50–70 per dress depending on size and sewing. Designed in Denmark. Material: silk-look premium flowing fabric. Admin-only — do not show publicly.',
    is_hidden: true,
    images: [
      { file: '9AC7B754-67B1-4908-8DAF-0E1294BCB852_1784151287323.png', isCover: true },
    ],
  },
];

console.log('Uploading images to GCS…\n');
const output = [];
for (const product of MANIFEST) {
  console.log(`📦 ${product.name}`);
  const uploadedImages = [];
  for (const img of product.images) {
    const objectPath = await uploadImage(img.file);
    uploadedImages.push({ objectPath, isCover: img.isCover, displayOrder: uploadedImages.length });
  }
  const { images: _, ...productData } = product;
  output.push({ product: productData, images: uploadedImages });
}

writeFileSync(OUTPUT, JSON.stringify({ products: output }, null, 2));
console.log(`\n✅ All images uploaded. Seed data written to:\n   ${OUTPUT}`);
