import { Request, Response, NextFunction } from "express";
import { createClient } from "@supabase/supabase-js";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface AuthenticatedRequest extends Request {
  userId?: number;
  supabaseUserId?: string;
  userEmail?: string;
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  if (!supabaseUrl || !supabaseServiceKey) {
    res.status(500).json({ error: "Auth not configured. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY." });
    return;
  }

  const token = authHeader.slice(7);

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      res.status(401).json({ error: "Invalid token" });
      return;
    }

    // Upsert user in our DB
    const existingUsers = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.supabaseUserId, user.id))
      .limit(1);

    let dbUser = existingUsers[0];

    if (!dbUser) {
      const inserted = await db
        .insert(usersTable)
        .values({
          supabaseUserId: user.id,
          email: user.email ?? "",
        })
        .returning();
      dbUser = inserted[0];
    }

    req.userId = dbUser.id;
    req.supabaseUserId = user.id;
    req.userEmail = user.email ?? dbUser.email;

    next();
  } catch (err) {
    req.log.error({ err }, "Auth error");
    res.status(401).json({ error: "Authentication failed" });
  }
}
