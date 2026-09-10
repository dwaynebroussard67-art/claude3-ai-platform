import { db, pool } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  let dbStatus: "connected" | "error" | "unconfigured" = "unconfigured";

  if (db && pool) {
    try {
      await db.execute(sql`select 1`);
      dbStatus = "connected";
    } catch {
      dbStatus = "error";
    }
  }

  return Response.json({
    ok: true,
    database: dbStatus,
    anthropicKeyConfigured: Boolean(process.env.ANTHROPIC_API_KEY),
    claudeModel: process.env.CLAUDE_MODEL || "claude-sonnet-4-6",
    uptimeSeconds: Math.round(process.uptime()),
    memoryUsageMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
    timestamp: new Date().toISOString(),
  });
}
