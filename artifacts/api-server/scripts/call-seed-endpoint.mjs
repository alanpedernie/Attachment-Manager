/**
 * Phase 2 — POST product seed data to the deployed production API.
 * Run AFTER deploying the API server with the seed endpoint.
 * Run: node artifacts/api-server/scripts/call-seed-endpoint.mjs
 */
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, 'product-seed-data.json');

const PROD_URL = 'https://dalboiyofaido.com';
const SEED_SECRET = process.env.SEED_SECRET;
if (!SEED_SECRET) throw new Error('SEED_SECRET env var not set');

const { products } = JSON.parse(readFileSync(DATA_FILE, 'utf8'));

console.log(`Calling ${PROD_URL}/api/internal/seed-products with ${products.length} products…\n`);

const res = await fetch(`${PROD_URL}/api/internal/seed-products`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${SEED_SECRET}`,
  },
  body: JSON.stringify({ products }),
});

const body = await res.json();
if (!res.ok) {
  console.error('❌ Seed failed:', JSON.stringify(body, null, 2));
  process.exit(1);
}

console.log('✅ Seed successful!\n');
console.log(JSON.stringify(body, null, 2));
