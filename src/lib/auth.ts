import "server-only";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import type { SalesRep } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { unauthorized } from "@/lib/api/errors";
import { SESSION_COOKIE_NAME } from "@/lib/session-cookie";

export { SESSION_COOKIE_NAME, SESSION_COOKIE_OPTIONS } from "@/lib/session-cookie";

// docs/api-specification.md §1.2 認証について
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7日間

export function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export async function createSession(salesRepId: number) {
  return prisma.session.create({
    data: {
      salesRepId,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });
}

export async function destroySession(sessionId: string) {
  await prisma.session.delete({ where: { id: sessionId } }).catch(() => undefined);
}

async function readSessionIdFromCookies(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value ?? null;
}

/** ログイン中の営業担当者を返す。未ログイン・セッション失効時は null。 */
export async function getCurrentSalesRep(): Promise<SalesRep | null> {
  const sessionId = await readSessionIdFromCookies();
  if (!sessionId) return null;

  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { salesRep: true },
  });

  if (!session) return null;

  if (session.expiresAt < new Date()) {
    await destroySession(session.id);
    return null;
  }

  return session.salesRep;
}

/** ログイン必須のAPI/画面から呼ぶ。未ログイン時は401 UNAUTHORIZEDを投げる。 */
export async function requireCurrentSalesRep(): Promise<SalesRep> {
  const salesRep = await getCurrentSalesRep();
  if (!salesRep) throw unauthorized();
  return salesRep;
}

export async function isManager(salesRepId: number): Promise<boolean> {
  const count = await prisma.salesRep.count({ where: { managerId: salesRepId } });
  return count > 0;
}
