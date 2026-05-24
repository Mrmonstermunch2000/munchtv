import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, iptvCredentialsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthenticatedRequest } from "../middlewares/auth.js";
import { SaveIptvCredentialsBody } from "@workspace/api-zod";

const router = Router();

// GET /api/profile
router.get("/profile", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const [creds] = await db
      .select()
      .from(iptvCredentialsTable)
      .where(eq(iptvCredentialsTable.userId, userId))
      .limit(1);

    res.json({
      id: user.id,
      supabaseUserId: user.supabaseUserId,
      email: req.userEmail ?? user.email,
      hasIptvCredentials: !!creds,
      iptvType: creds?.iptvType ?? null,
      serverUrl: creds?.serverUrl ?? null,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching profile");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/profile/iptv
router.put("/profile/iptv", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.userId!;
    const parsed = SaveIptvCredentialsBody.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: "Invalid credentials data" });
      return;
    }

    const { type, serverUrl, username, password, m3uUrl } = parsed.data;

    if (type === "xtream" && (!serverUrl || !username || !password)) {
      res.status(400).json({ error: "Xtream Codes requires server URL, username, and password" });
      return;
    }

    if (type === "m3u" && !m3uUrl) {
      res.status(400).json({ error: "M3U type requires an M3U URL" });
      return;
    }

    // Upsert IPTV credentials
    const existing = await db
      .select()
      .from(iptvCredentialsTable)
      .where(eq(iptvCredentialsTable.userId, userId))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(iptvCredentialsTable)
        .set({
          iptvType: type,
          serverUrl: serverUrl ?? null,
          username: username ?? null,
          password: password ?? null,
          m3uUrl: m3uUrl ?? null,
          updatedAt: new Date(),
        })
        .where(eq(iptvCredentialsTable.userId, userId));
    } else {
      await db.insert(iptvCredentialsTable).values({
        userId,
        iptvType: type,
        serverUrl: serverUrl ?? null,
        username: username ?? null,
        password: password ?? null,
        m3uUrl: m3uUrl ?? null,
      });
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);

    res.json({
      id: user.id,
      supabaseUserId: user.supabaseUserId,
      email: req.userEmail ?? user.email,
      hasIptvCredentials: true,
      iptvType: type,
      serverUrl: serverUrl ?? null,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error saving IPTV credentials");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
