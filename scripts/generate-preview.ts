#!/usr/bin/env tsx
/**
 * Generates HTML preview files for all five email templates.
 * Run: cd scripts && tsx generate-preview.ts
 */
import fs from 'node:fs';
import path from 'node:path';

import { subject as s1, html as h1 } from './email-templates/confirmation.js';
import { subject as s2, html as h2 } from './email-templates/invite.js';
import { subject as s3, html as h3 } from './email-templates/magic-link.js';
import { subject as s4, html as h4 } from './email-templates/recovery.js';
import { subject as s5, html as h5 } from './email-templates/email-change.js';

const outDir = path.join(import.meta.dirname, '../artifacts/sourcing-app/public');

const templates = [
  { file: 'email-preview-confirmation.html', subject: s1, html: h1 },
  { file: 'email-preview-invite.html',       subject: s2, html: h2 },
  { file: 'email-preview-magic-link.html',   subject: s3, html: h3 },
  { file: 'email-preview-recovery.html',     subject: s4, html: h4 },
  { file: 'email-preview-email-change.html', subject: s5, html: h5 },
];

for (const t of templates) {
  fs.writeFileSync(path.join(outDir, t.file), t.html);
  console.log(`✓ ${t.file}  (${t.html.length} chars) — "${t.subject}"`);
}
console.log('\nDone. Open /email-preview-confirmation.html in the app preview.');
