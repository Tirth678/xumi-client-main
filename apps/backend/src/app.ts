import "dotenv/config";
import crypto from "node:crypto";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { neon } from "@neondatabase/serverless";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";
import { createPreorderSchema } from "./preorderSchema.js";

const DEFAULT_AUTH_BASE_URL =
  "https://ep-summer-waterfall-b4q4jv2b.neonauth.c-6.us-east-2.aws.neon.tech/neondb/auth";

const getDatabaseUrl = () => {
  const url = (
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.DATABASE_URL_UNPOOLED?.trim() ||
    process.env.POSTGRES_URL_NON_POOLING?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.NEON_DATABASE_URL?.trim()
  );
  if (!url) throw new Error("DATABASE_URL is not configured");
  return url;
};

const getAuthBaseUrl = () => {
  return (
    process.env.NEON_AUTH_BASE_URL?.trim() ||
    process.env.VITE_NEON_AUTH_URL?.trim() ||
    DEFAULT_AUTH_BASE_URL
  );
};

const PRODUCT = { id: "xumi", name: "XUMI", unitPrice: 1999, currency: "INR" } as const;
const DELIVERY_CHARGE = 79;
const RAZORPAY_PAYMENT_DESCRIPTION = "Book your cutie noww";


type AuthenticatedRequest = Request & { user: { id: string; email: string; name?: string } };
type PreorderRow = {
  edition: string; customization: string | null;
  id: string; user_id: string; user_email: string; customer_name: string; phone: string;
  address_line1: string; city: string; state: string; pincode: string; product_id: string;
  product_name: string; quantity: number; unit_price: string; total_amount: string; currency: string;
  status: "received" | "payment_pending" | "paid" | "expired" | "cancelled";
  payment_url: string | null; booking_expires_at: string | null; paid_at: string | null;
  client_id: string | null;
  created_at: string; updated_at: string;
};

const requiredEnv = (name: string) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not configured`);
  return value;
};
const getSql = () => neon(getDatabaseUrl());
let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;
const getJwks = () => {
  const authUrl = getAuthBaseUrl();
  const url =
    process.env.NEON_AUTH_JWKS_URL?.trim() ||
    `${authUrl.replace(/\/$/, "")}/.well-known/jwks.json`;
  return (jwks ??= createRemoteJWKSet(new URL(url)));
};

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const envOrigins = (process.env.WEB_ORIGIN ?? "").split(",").map((v) => v.trim()).filter(Boolean);
    if (envOrigins.includes("*") || envOrigins.includes(origin)) {
      return callback(null, true);
    }
    try {
      const parsed = new URL(origin);
      if (
        parsed.hostname.endsWith(".vercel.app") ||
        parsed.hostname === "localhost" ||
        parsed.hostname === "127.0.0.1"
      ) {
        return callback(null, true);
      }
    } catch {}
    if (envOrigins.length === 0) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
}));
// Razorpay signs the exact bytes it sends. Keep this route ahead of express.json().
app.post("/api/razorpay/webhook", express.raw({ type: "application/json", limit: "1mb" }), async (request, response) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret) return response.status(503).json({ error: "Webhook configuration is incomplete" });
  const signature = request.header("x-razorpay-signature") ?? "";
  if (!/^[a-f0-9]{64}$/i.test(signature) || !Buffer.isBuffer(request.body)) {
    return response.status(400).json({ error: "Invalid webhook signature" });
  }
  const expected = crypto.createHmac("sha256", secret).update(request.body).digest("hex");
  if (!constantTimeEqual(signature.toLowerCase(), expected)) return response.status(400).json({ error: "Invalid webhook signature" });

  let event: any;
  try { event = JSON.parse(request.body.toString("utf8")); }
  catch { return response.status(400).json({ error: "Invalid webhook payload" }); }
  if (event?.event !== "payment_link.paid") return response.status(200).json({ received: true });

  try {
    const link = event?.payload?.payment_link?.entity;
    const preorderId = typeof link?.reference_id === "string" ? link.reference_id : "";
    if (!preorderId || link?.status !== "paid") return response.status(400).json({ error: "Invalid payment link event" });
    const rows = await getSql()`
      UPDATE preorders SET status = 'paid', paid_at = COALESCE(paid_at, NOW()), updated_at = NOW()
      WHERE id = ${preorderId} AND payment_url IS NOT NULL
        AND status IN ('payment_pending', 'expired') AND currency = ${String(link.currency ?? "").toUpperCase()}
        AND round(total_amount * 100) = ${Number(link.amount_paid ?? -1)}
      RETURNING *
    ` as PreorderRow[];
    return response.status(200).json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook processing failed:", error);
    return response.status(500).json({ error: "Webhook processing failed" });
  }
});
app.use(express.json({ limit: "32kb" }));

const asyncRoute = (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => { Promise.resolve(handler(req, res, next)).catch(next); };

const authenticate = asyncRoute(async (request, response, next) => {
  const header = request.header("authorization");
  if (!header?.startsWith("Bearer ")) return response.status(401).json({ error: "Authentication required" });
  const token = header.slice(7).trim();
  if (!token) return response.status(401).json({ error: "Authentication required" });

  try {
    const authUrl = getAuthBaseUrl();
    const authOrigin = new URL(authUrl).origin;
    const possibleIssuers = [authOrigin, authUrl, authUrl.replace(/\/$/, "")];

    const { payload } = await jwtVerify(token, getJwks(), { issuer: possibleIssuers });
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    if (!payload.sub || !email) return response.status(401).json({ error: "The session is missing required identity claims" });
    (request as AuthenticatedRequest).user = { id: payload.sub, email, name: typeof payload.name === "string" ? payload.name : undefined };
    next();
  } catch (err) {
    console.error("JWT verification failed:", err);
    return response.status(401).json({ error: "Invalid or expired session. Please sign in again." });
  }
});

const constantTimeEqual = (left: string, right: string) => {
  const a = Buffer.from(left); const b = Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const authenticateAdmin = (request: Request, response: Response, next: NextFunction) => {
  const header = request.header("authorization");
  const supplied = header?.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const expected = process.env.ADMIN_API_KEY?.trim() ?? "";
  if (!expected || !supplied || !constantTimeEqual(supplied, expected)) return response.status(401).json({ error: "Admin authentication required" });
  next();
};

const serializePreorder = (row: PreorderRow) => ({
  edition: row.edition, customization: row.customization,
  id: row.id, productId: row.product_id, productName: row.product_name, price: Number(row.unit_price),
  quantity: row.quantity, totalAmount: Number(row.total_amount), currency: row.currency,
  customerName: row.customer_name, email: row.user_email, phone: row.phone,
  address: { line1: row.address_line1, city: row.city, state: row.state, pincode: row.pincode },
  status: row.status, paymentUrl: row.payment_url, bookingExpiresAt: row.booking_expires_at,
  paidAt: row.paid_at, createdAt: row.created_at, updatedAt: row.updated_at,
});
const expireOverduePreorders = async () => { await getSql()`UPDATE preorders SET status = 'expired', updated_at = NOW() WHERE status IN ('received', 'payment_pending') AND COALESCE(booking_expires_at, created_at + INTERVAL '15 days') <= NOW()`; };

app.get("/api/health", (_request, response) => response.json({ status: "ok" }));

app.post("/api/preorders", authenticate, asyncRoute(async (request, response) => {
  const parsed = createPreorderSchema.safeParse(request.body);
  if (!parsed.success) return response.status(400).json({ error: "Please check the submitted details", issues: parsed.error.flatten() });
  const user = (request as AuthenticatedRequest).user; const input = parsed.data; const sql = getSql();
  await expireOverduePreorders();
  const existing = await sql`SELECT * FROM preorders WHERE (user_id = ${user.id} OR user_email = ${user.email}) AND status NOT IN ('expired', 'cancelled') ORDER BY created_at DESC LIMIT 1` as PreorderRow[];
  if (existing[0]) return response.status(200).json({ preorder: serializePreorder(existing[0]), existing: true });
  const quantity = input.quantity ?? 1;
  const productName = input.edition ? `${PRODUCT.name} (${input.edition})` : PRODUCT.name;
  const totalAmount = PRODUCT.unitPrice * quantity + DELIVERY_CHARGE;
  const rows = await sql`
    INSERT INTO preorders (user_id, user_email, customer_name, phone, address_line1, city, state, pincode, product_id, product_name, edition, customization, quantity, unit_price, total_amount, currency, status, booking_expires_at, client_id)
    VALUES (${user.id}, ${user.email}, ${input.customerName}, ${input.phone}, ${input.address.line1}, ${input.address.city}, ${input.address.state}, ${input.address.pincode}, ${PRODUCT.id}, ${productName}, ${input.edition}, ${input.customization}, ${quantity}, ${PRODUCT.unitPrice}, ${totalAmount}, ${PRODUCT.currency}, 'received', NOW() + INTERVAL '15 days', 'default') RETURNING *
  ` as PreorderRow[];
  return response.status(201).json({ preorder: serializePreorder(rows[0]), existing: false });
}));

app.get("/api/preorders", authenticate, asyncRoute(async (request, response) => {
  await expireOverduePreorders(); const user = (request as AuthenticatedRequest).user;
  const rows = await getSql()`SELECT * FROM preorders WHERE user_id = ${user.id} OR user_email = ${user.email} ORDER BY created_at DESC` as PreorderRow[];
  response.json({ preorders: rows.map(serializePreorder) });
}));

app.get("/api/admin/preorders", authenticateAdmin, asyncRoute(async (_request, response) => {
  await expireOverduePreorders(); const rows = await getSql()`SELECT * FROM preorders ORDER BY created_at DESC LIMIT 500` as PreorderRow[];
  response.json({ preorders: rows.map((row) => ({
    ...serializePreorder(row),
    adminRecord: row.status === "paid" ? "CONFIRMED RECORD" : null,
  })) });
}));

app.post("/api/admin/preorders/:id/request-payment", authenticateAdmin, asyncRoute(async (request, response) => {
  const parsed = z.object({}).strict().safeParse(request.body ?? {});
  if (!parsed.success) return response.status(400).json({ error: "This endpoint does not accept payment details" });
  const rows = await getSql()`UPDATE preorders SET status = 'payment_pending', payment_url = NULL, booking_expires_at = created_at + INTERVAL '15 days', updated_at = NOW() WHERE id = ${request.params.id} AND status = 'received' AND created_at + INTERVAL '15 days' > NOW() RETURNING *` as PreorderRow[];
  const preorder = rows[0]; if (!preorder) return response.status(409).json({ error: "Order is missing or no longer awaiting review" });
  try {
    const keyId = requiredEnv("RAZORPAY_KEY_ID");
    const keySecret = requiredEnv("RAZORPAY_KEY_SECRET");
    const result = await fetch("https://api.razorpay.com/v1/payment_links", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: Math.round(Number(preorder.total_amount) * 100),
        currency: preorder.currency,
        accept_partial: false,
        reference_id: preorder.id,
        description: RAZORPAY_PAYMENT_DESCRIPTION,
        customer: { name: preorder.customer_name, contact: preorder.phone, email: preorder.user_email },
        notify: { sms: false, email: true },
        reminder_enable: false,
        expire_by: Math.floor(new Date(preorder.booking_expires_at!).getTime() / 1000),
        notes: { preorder_id: preorder.id },
      }),
    });
    const paymentLink = await result.json() as { short_url?: string; error?: { description?: string } };
    if (!result.ok || !paymentLink.short_url) throw new Error(paymentLink.error?.description || "Razorpay did not return a payment URL");
    const saved = await getSql()`UPDATE preorders SET payment_url = ${paymentLink.short_url}, updated_at = NOW() WHERE id = ${preorder.id} AND status = 'payment_pending' RETURNING *` as PreorderRow[];
    if (!saved[0]) throw new Error("Unable to save the Razorpay payment URL");
    response.json({ preorder: serializePreorder(saved[0]) });
  } catch (error) {
    await getSql()`UPDATE preorders SET status = 'received', payment_url = NULL, booking_expires_at = NULL, updated_at = NOW() WHERE id = ${preorder.id} AND status = 'payment_pending'`;
    throw error;
  }
}));

app.use((_request, response) => response.status(404).json({ error: "Not found" }));
app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  console.error(error); const message = error instanceof Error ? error.message : "Unknown error";
  response.status(/is not configured/.test(message) ? 503 : 500).json({ error: /is not configured/.test(message) ? "Service configuration is incomplete" : "An unexpected error occurred" });
});

export default app;
