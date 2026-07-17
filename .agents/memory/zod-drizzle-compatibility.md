---
name: Zod v3/v4 drizzle-zod compatibility
description: drizzle-zod@0.8.3 uses zod/v4 internally; schema files must import from 'zod/v4' not 'zod' when using .extend() on drizzle-generated schemas.
---

## Rule

When extending a schema created by `createInsertSchema` (from `drizzle-zod`), always import `z` from `'zod/v4'`, never from `'zod'`.

**Why:** `drizzle-zod@0.8.3` uses `require('zod/v4')` internally and produces Zod v4 schema objects. `zod@3.25.76` ships both v3 and v4 APIs in the same package. If you import `z` from `'zod'` (which gives v3), then call `.extend({ field: z.string()... })` on a drizzle-generated (v4) schema, Zod v4's `.extend()` receives a v3 schema object and throws at runtime:

```
Error: Invalid element at key "field": expected a Zod schema
```

This error is silent to the user because it crashes the route handler before any response is sent, Express returns 500, and the 500 body may not be valid JSON.

**How to apply:** In any `lib/db/src/schema/*.ts` file that does `.extend()` on a drizzle schema:

```typescript
// ✅ CORRECT
import { z } from 'zod/v4';

// ❌ WRONG — causes runtime crash in .extend()
import { z } from 'zod';
```

The fix was applied to `lib/db/src/schema/agents.ts`. Check any new schema file that uses `.extend()`.
