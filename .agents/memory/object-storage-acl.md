---
name: Object storage ACL — presigned uploads have no ACL metadata
description: Why customer-uploaded images 403 for non-admin users, and the two-layer fix applied.
---

## The problem
`canAccessObject` in `lib/objectAcl.ts` line 107: if the GCS object has **no ACL policy metadata**, it returns `false` immediately — blocking all non-admin users.

Uploaded images go through a presigned PUT URL (client-to-GCS direct). The client never writes any custom metadata. So **every uploaded image has no ACL policy** → 403 for customers, ISP, agents.

## Why admin was unaffected
`GET /storage/objects/*path` in `storage.ts` skips the ACL check entirely for `admin` and `staff` roles.

## The fix (two layers)
1. **DB fallback in `storage.ts`**: After `canAccessObjectEntity` returns false, query `order_images JOIN orders` to check if the requesting user is the customer (`customerId` or `linkedUserId`), the ISP (`ispId`), or an agent (`agent_profiles.user_id` via EXISTS subquery). If matched, allow.

2. **ACL tag on new uploads in image-request endpoint**: After inserting into `order_images`, fire-and-forget `trySetObjectEntityAclPolicy` with `owner: req.user.id, visibility: 'private'`. Forwards-compatible: new uploads will pass the primary ACL check directly without needing the DB fallback.

**Why:** `objectPath` from DB matches what the storage route reconstructs (`/objects/${wildcardPath}`). The DB join is exact-match on `order_images.object_path`.

## Key rule
Any feature that lets users upload images via presigned PUT URLs MUST either:
- Set ACL metadata on the object server-side after upload, OR
- Ensure the storage route has a DB-based fallback that knows about the object
