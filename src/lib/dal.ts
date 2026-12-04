import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { readSession } from "./session";

/** Returns the logged-in shop or redirects to /login. Use in every page & server action. */
export const requireShop = cache(async () => {
  const session = await readSession();
  if (!session) redirect("/login");
  const [shop] = await db.select().from(schema.shops).where(eq(schema.shops.id, session.shopId)).limit(1);
  if (!shop) redirect("/login");
  return shop;
});

export const optionalShop = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  const [shop] = await db.select().from(schema.shops).where(eq(schema.shops.id, session.shopId)).limit(1);
  return shop ?? null;
});
