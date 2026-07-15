/**
 * One-time product seeder — uploads images to GCS and creates draft product
 * records in the production Supabase database via the PostgREST API.
 *
 * Run from workspace root:
 *   node artifacts/api-server/scripts/seed-products.mjs
 */

import { readFileSync } from 'fs';
import { randomUUID } from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = path.resolve(__dirname, '../../..');
const ASSETS_DIR = path.join(WORKSPACE_ROOT, 'attached_assets');

const SIDECAR = 'http://127.0.0.1:1106';
const SUPABASE_URL = (process.env.SUPABASE_URL ?? '').replace(/\/$/, '');
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const PRIVATE_DIR = (process.env.PRIVATE_OBJECT_DIR ?? '').replace(/\/$/, '');

if (!SUPABASE_KEY) throw new Error('SUPABASE_SERVICE_ROLE_KEY not set');
if (!PRIVATE_DIR) throw new Error('PRIVATE_OBJECT_DIR not set');

// Parse bucket name and sub-dir from  /bucket/some/path
function parseBucketPath(fullPath) {
  const parts = fullPath.replace(/^\//, '').split('/');
  const bucketName = parts[0];
  const objectPrefix = parts.slice(1).join('/');
  return { bucketName, objectPrefix };
}

/** Get a signed PUT URL from the Replit object-storage sidecar. */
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
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Sidecar sign failed (${res.status}): ${body}`);
  }
  const { signed_url } = await res.json();
  return signed_url;
}

/** Upload a local file to GCS using a signed PUT URL. */
async function uploadFile(signedUrl, filePath, contentType) {
  const data = readFileSync(filePath);
  const res = await fetch(signedUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: data,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GCS upload failed (${res.status}): ${body.slice(0, 200)}`);
  }
}

/** Upload one image asset and return its stored objectPath. */
async function uploadImage(assetFilename, contentType = 'image/png') {
  const { bucketName, objectPrefix } = parseBucketPath(PRIVATE_DIR);
  const objectId = randomUUID();
  const objectName = objectPrefix ? `${objectPrefix}/products/${objectId}` : `products/${objectId}`;

  const signedUrl = await signPutUrl(bucketName, objectName);
  await uploadFile(signedUrl, path.join(ASSETS_DIR, assetFilename), contentType);

  // The objectPath format that the API storage routes understand
  const objectPath = `/objects/products/${objectId}`;
  console.log(`  ✓ Uploaded ${assetFilename} → ${objectPath}`);
  return objectPath;
}

/** POST to Supabase PostgREST and return the created row. */
async function supabaseInsert(table, row) {
  const res = await fetch(`${SUPABASE_URL}/${table}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(row),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Supabase INSERT into ${table} failed (${res.status}): ${body}`);
  }
  const rows = await res.json();
  return Array.isArray(rows) ? rows[0] : rows;
}

/** Slugify a product name. */
function toSlug(name) {
  return name.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

// ─────────────────────────────────────────────────────────────────────────────
// Product definitions
// ─────────────────────────────────────────────────────────────────────────────

const BAG_DESC_EN = 'A complete luxury evening set featuring an elegant bag, necklace, earrings and bracelet with sparkling decorative stones. Designed for weddings, engagements, parties and other special occasions. Stylish, coordinated and ready to complete an elegant look.';
const BAG_DESC_SO = 'Set habeen oo dhammeystiran kana kooban boorso qurux badan, kabtan, luugo iyo gacan-gashi dhalaalaya. Ku habboon aroosyada, meherka, xafladaha iyo munaasabadaha gaarka ah. Naqshad isku dhafan oo haweeneyda siinaysa muuqaal xarrago leh.';
const DRESS_DESC_EN = 'An elegant full-length women\'s evening dress with long sleeves, a flowing skirt and a flattering gathered waist. Designed in Denmark and professionally sewn. Suitable for weddings, engagements, celebrations and other special occasions.';
const DRESS_DESC_SO = 'Dhar dumar oo dheer, gacmo dhaadheer leh, dhexda si qurux badan looga habeeyey, goonnaduna si jilicsan u fidsan tahay. Naqshadda waxaa lagu sameeyey Denmark, waxaana loo tolay si xirfad leh. Ku habboon aroosyada, meherka, xafladaha iyo munaasabadaha gaarka ah.';

const PRODUCTS = [
  // ── Bag sets ──────────────────────────────────────────────────────────────
  {
    name: 'Luxury Golden Envelope Clutch & Jewelry Set',
    nameSo: 'Boorsada Habeenka iyo Set Burkaato oo Dahabi ah',
    slug: 'luxury-golden-envelope-clutch-jewelry-set',
    category: 'bags',
    description: BAG_DESC_EN,
    descriptionSo: BAG_DESC_SO,
    availableColors: ['Golden'],
    moq: 1,
    status: 'limited',
    tags: ['new_arrival', 'premium', 'limited_offer', 'trending'],
    supplierCost: '8.00',
    internalNotes: 'Supplier cost USD 8 per complete bag + jewelry set. Do not show publicly.',
    isHidden: true,
    images: [
      { file: '313C52CC-0C6A-4A2A-B6B0-BE6ABF3308E8_1784151287323.png', isCover: true },
    ],
  },
  {
    name: 'Luxury Golden Bow-Handle Handbag & Jewelry Set',
    nameSo: 'Boorsada Habeenka iyo Set Burkaato oo Cirro Dahabi ah',
    slug: 'luxury-golden-bow-handbag-jewelry-set',
    category: 'bags',
    description: BAG_DESC_EN,
    descriptionSo: BAG_DESC_SO,
    availableColors: ['Golden'],
    moq: 1,
    status: 'limited',
    tags: ['new_arrival', 'premium', 'limited_offer', 'trending'],
    supplierCost: '8.00',
    internalNotes: 'Supplier cost USD 8 per complete bag + jewelry set. Do not show publicly.',
    isHidden: true,
    images: [
      { file: '7D972041-9CE9-4B8D-89CA-D4DF624CBFB7_1784151287323.png', isCover: true },
    ],
  },
  {
    name: 'Luxury Silver Crystal Envelope Clutch & Jewelry Set',
    nameSo: 'Boorsada Habeenka iyo Set Burkaato oo Lacagaha ah',
    slug: 'luxury-silver-crystal-envelope-clutch-jewelry-set',
    category: 'bags',
    description: BAG_DESC_EN,
    descriptionSo: BAG_DESC_SO,
    availableColors: ['Silver'],
    moq: 1,
    status: 'limited',
    tags: ['new_arrival', 'premium', 'limited_offer', 'trending'],
    supplierCost: '8.00',
    internalNotes: 'Supplier cost USD 8 per complete bag + jewelry set. Do not show publicly.',
    isHidden: true,
    images: [
      // BD7047CE is the smooth satin silver; C66FA74B is a second promotional shot of same set
      { file: 'BD7047CE-C20A-4BC7-B0AB-242E993B00A5_1784151287323.png', isCover: true },
      { file: 'C66FA74B-4741-462D-BF32-6F026ACDD308_1784151287323.png', isCover: false },
    ],
  },
  {
    name: 'Luxury Light Gold Textured Clutch & Jewelry Set',
    nameSo: 'Boorsada Habeenka iyo Set Burkaato oo Dahab Fudud ah',
    slug: 'luxury-light-gold-textured-clutch-jewelry-set',
    category: 'bags',
    description: BAG_DESC_EN,
    descriptionSo: BAG_DESC_SO,
    availableColors: ['Light Gold'],
    moq: 1,
    status: 'limited',
    tags: ['new_arrival', 'premium', 'limited_offer', 'trending'],
    supplierCost: '8.00',
    internalNotes: 'Supplier cost USD 8 per complete bag + jewelry set. Do not show publicly.',
    isHidden: true,
    images: [
      { file: 'F82A00D5-2CF7-4B04-9704-02233C4E8BA1_1784151287323.png', isCover: true },
    ],
  },
  {
    name: 'Luxury Silver Glitter Clutch & Jewelry Set',
    nameSo: 'Boorsada Habeenka iyo Set Burkaato oo Lacagaha Dhalaalaya ah',
    slug: 'luxury-silver-glitter-clutch-jewelry-set',
    category: 'bags',
    description: BAG_DESC_EN,
    descriptionSo: BAG_DESC_SO,
    availableColors: ['Silver'],
    moq: 1,
    status: 'limited',
    tags: ['new_arrival', 'premium', 'limited_offer', 'trending'],
    supplierCost: '8.00',
    internalNotes: 'Supplier cost USD 8 per complete bag + jewelry set. Do not show publicly.',
    isHidden: true,
    images: [
      { file: 'A03101DF-8982-4719-9D2D-0459949CD0EC_1784151287323.png', isCover: true },
    ],
  },

  // ── Dresses ───────────────────────────────────────────────────────────────
  {
    name: 'Xariir Premium Long-Sleeve Evening Dress – White',
    nameSo: 'Dharka Xariirta Dheer ee Dumarka – Cad',
    slug: 'xariir-premium-evening-dress-white',
    category: 'womens_fashion',
    description: DRESS_DESC_EN,
    descriptionSo: DRESS_DESC_SO,
    availableColors: ['White'],
    moq: 1,
    status: 'available',
    tags: ['premium', 'new_arrival', 'special_occasion', 'designed_in_denmark'],
    supplierCost: '60.00',
    internalNotes: 'Production cost USD 50–70 per dress depending on exact size and sewing. Designed in Denmark. Do not show publicly.',
    description_material: 'Silk-look premium flowing fabric / Maro tayo sare leh oo muuqaal xariir leh',
    isHidden: true,
    images: [
      { file: 'FD78E040-4178-4B52-A85C-1741B61FBF3B_1784151287323.png', isCover: true },
    ],
  },
  {
    name: 'Xariir Premium Long-Sleeve Evening Dress – Sage Green',
    nameSo: 'Dharka Xariirta Dheer ee Dumarka – Cagaar',
    slug: 'xariir-premium-evening-dress-sage-green',
    category: 'womens_fashion',
    description: DRESS_DESC_EN,
    descriptionSo: DRESS_DESC_SO,
    availableColors: ['Sage Green'],
    moq: 1,
    status: 'available',
    tags: ['premium', 'new_arrival', 'special_occasion', 'designed_in_denmark'],
    supplierCost: '60.00',
    internalNotes: 'Production cost USD 50–70 per dress depending on exact size and sewing. Designed in Denmark. Do not show publicly.',
    isHidden: true,
    images: [
      { file: 'D491C4D5-1260-4242-B0EA-07B8CF3DBE1E_1784151287323.png', isCover: true },
    ],
  },
  {
    name: 'Xariir Premium Long-Sleeve Evening Dress – Pink',
    nameSo: 'Dharka Xariirta Dheer ee Dumarka – Guduud Dheg',
    slug: 'xariir-premium-evening-dress-pink',
    category: 'womens_fashion',
    description: DRESS_DESC_EN,
    descriptionSo: DRESS_DESC_SO,
    availableColors: ['Pink'],
    moq: 1,
    status: 'available',
    tags: ['premium', 'new_arrival', 'special_occasion', 'designed_in_denmark'],
    supplierCost: '60.00',
    internalNotes: 'Production cost USD 50–70 per dress depending on exact size and sewing. Designed in Denmark. Do not show publicly.',
    isHidden: true,
    images: [
      { file: '9AC7B754-67B1-4908-8DAF-0E1294BCB852_1784151287323.png', isCover: true },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────────────────────

const results = [];

for (const product of PRODUCTS) {
  console.log(`\n📦 Creating: ${product.name}`);

  // 1. Upload images
  const uploadedImages = [];
  for (const img of product.images) {
    const objectPath = await uploadImage(img.file);
    uploadedImages.push({ objectPath, isCover: img.isCover });
  }

  // 2. Insert product row
  const { images: _images, description_material: _dm, ...productData } = product;
  const row = {
    slug: productData.slug,
    name: productData.name,
    name_so: productData.nameSo,
    category: productData.category,
    description: productData.description,
    description_so: productData.descriptionSo,
    available_colors: productData.availableColors,
    moq: productData.moq,
    status: productData.status,
    tags: productData.tags,
    supplier_cost: productData.supplierCost,
    internal_notes: productData.internalNotes,
    is_hidden: productData.isHidden,
    is_featured: false,
    is_pinned: false,
    is_archived: false,
    display_order: 0,
  };

  const created = await supabaseInsert('products', row);
  console.log(`  ✓ Product created with id=${created.id}, slug=${created.slug}`);

  // 3. Insert image rows
  for (let i = 0; i < uploadedImages.length; i++) {
    const { objectPath, isCover } = uploadedImages[i];
    await supabaseInsert('product_images', {
      product_id: created.id,
      object_path: objectPath,
      is_cover: isCover,
      display_order: i,
    });
    console.log(`  ✓ Image linked: ${objectPath} (cover=${isCover})`);
  }

  results.push({
    id: created.id,
    slug: created.slug,
    name: product.name,
    nameSo: product.nameSo,
    category: product.category,
    color: (product.availableColors ?? []).join(', '),
    adminCost: product.category === 'bags' ? 'USD 8' : 'USD 50–70',
    publicPrice: 'Not set (awaiting approval)',
    tags: (product.tags ?? []).join(', '),
    status: 'DRAFT (hidden)',
    coverImage: uploadedImages.find(i => i.isCover)?.objectPath ?? '',
    missingInfo: product.category === 'bags'
      ? 'Public selling price, shipping weight, delivery days'
      : 'Public selling price, sizes, shipping weight, delivery days, exact material confirmation',
  });
}

console.log('\n\n═══════════════════════════════════════════════════════════════');
console.log('SEED COMPLETE');
console.log('═══════════════════════════════════════════════════════════════');
console.log(JSON.stringify(results, null, 2));
