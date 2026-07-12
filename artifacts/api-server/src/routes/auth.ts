import { Router, type IRouter, type Request, type Response } from 'express';
import { db, usersTable } from '@workspace/db';
import { eq } from 'drizzle-orm';
import { GetCurrentAuthUserResponse } from '@workspace/api-zod';

const router: IRouter = Router();

// GET /auth/user — return current user (with role) from our DB
router.get('/auth/user', (req: Request, res: Response) => {
  res.json(
    GetCurrentAuthUserResponse.parse({
      user: req.isAuthenticated() ? req.user : null,
    }),
  );
});

// PATCH /auth/profile — let authenticated users update their display name
router.patch('/auth/profile', async (req: Request, res: Response): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { firstName, lastName } = req.body as { firstName?: string; lastName?: string };

  const [updated] = await db
    .update(usersTable)
    .set({
      ...(firstName !== undefined ? { firstName } : {}),
      ...(lastName !== undefined ? { lastName } : {}),
    })
    .where(eq(usersTable.id, req.user.id))
    .returning();

  res.json({
    id: updated.id,
    email: updated.email,
    firstName: updated.firstName,
    lastName: updated.lastName,
    profileImageUrl: updated.profileImageUrl,
    role: updated.role,
  });
});

export default router;
