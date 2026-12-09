# Sui Dhagaa — Production Email System Architecture

## 1. Architecture Overview

All transactional and operational emails run server-side through **Resend** using one unified, dark-mode-safe editorial layout (`src/lib/email/`):

```text
App Event (Order / Unit / QC / Delivery / Stock / Auth)
  │
  ▼
src/lib/email/dispatchers.ts   (Non-blocking, DB-aware, preference-checked)
  │
  ▼
src/lib/email/templates.ts     (Minimal Luxury Editorial HTML + Plain Text)
  │                              • Dual wordmark swap (maroon light / champagne dark)
  │                              • prefers-color-scheme: dark + Outlook [data-ogsc]
  ▼
src/lib/email/index.ts         (Resend API dispatcher + Prisma Notification audit log)
  │
  ├─► Resend API (live when RESEND_API_KEY is set)
  ├─► Safe simulation mode (never breaks orders/admin when key is unset)
  └─► PostgreSQL `notifications` table (channel='email', status='sent'|'pending'|'failed')
```

---

## 2. Complete Email Trigger Matrix

| Audience         | Template Key                                  | Trigger Location                                                            | Opt-Out Respect                    |
| :--------------- | :-------------------------------------------- | :-------------------------------------------------------------------------- | :--------------------------------- |
| Customer         | `CUSTOMER_WELCOME`                            | `POST /api/auth/welcome` (called once after registration, idempotent)       | Mandatory                          |
| Customer         | `ORDER_CONFIRMED`                             | `orders.service.ts → createOrder()`                                         | Mandatory receipt                  |
| Customer         | `ORDER_IN_STITCHING`                          | `admin.service.ts → assignTailor()` / `overrideOrderStatus()`               | Respects Settings toggle           |
| Customer         | `ORDER_QC_APPROVED`                           | `qc.service.ts → submitInspection()` / `overrideOrderStatus()`              | Respects Settings toggle           |
| Customer         | `ORDER_DISPATCHED`                            | `delivery.service.ts → dispatchOrder()` / `overrideOrderStatus()`           | Respects Settings toggle           |
| Customer         | `ORDER_DELIVERED`                             | `delivery.service.ts → updateStatus()` / `overrideOrderStatus()`            | Respects Settings toggle           |
| Customer         | `ORDER_CANCELLED`                             | `orders.service.ts` / `admin.service.ts → cancelOrder()`                    | Mandatory notice                   |
| Customer         | `ALTERATION_REQUESTED`                        | `POST /api/orders/[id]/alteration`                                          | Mandatory notice                   |
| Customer         | `REFERRAL_CREDIT_EARNED`                      | `orders.service.ts → createOrder()` (when referral code redeemed)           | Respects Settings toggle           |
| Customer         | `ACCOUNT_BLOCKED` / `ACCOUNT_UNBLOCKED`       | `users.service.ts → setUserBlocked()`                                       | Mandatory security                 |
| Super Admin (HQ) | `HQ_NEW_ORDER`                                | `orders.service.ts → createOrder()`                                         | Always sent to `ADMIN_ALERT_EMAIL` |
| Super Admin (HQ) | `HQ_ORDER_CANCELLED`                          | `orders.service.ts → cancelOrder()`                                         | Always sent to `ADMIN_ALERT_EMAIL` |
| Super Admin (HQ) | `HQ_ALTERATION_REQUESTED`                     | `POST /api/orders/[id]/alteration`                                          | Always sent to `ADMIN_ALERT_EMAIL` |
| Super Admin (HQ) | `HQ_STOCK_SUBMITTED`                          | `POST /api/admin/products` (Unit submission)                                | Always sent to `ADMIN_ALERT_EMAIL` |
| Unit Admin       | `UNIT_WELCOME`                                | `units.service.ts → createUnit()`                                           | Always sent to Unit Manager        |
| Unit Admin       | `UNIT_ORDER_ASSIGNED`                         | `admin.service.ts → assignOrderToUnit()` & unit-stock auto-routing          | Always sent to Unit Manager        |
| Unit Admin       | `UNIT_ORDER_CANCELLED`                        | `orders.service.ts` / `admin.service.ts → cancelOrder()` (if unit assigned) | Always sent to Unit Manager        |
| Unit Admin       | `UNIT_STOCK_APPROVED` / `UNIT_STOCK_REJECTED` | `PATCH /api/admin/products/[id]/approve`                                    | Always sent to Unit Manager        |
| Super Admin      | `ADMIN_EMAIL_TEST`                            | `POST /api/admin/email/test` & `/admin/settings` UI                         | On-demand diagnostic               |
| Auth (Supabase)  | Signup Verification & Password Reset          | `/login` ("Forgot password?") → `/reset-password`                           | Handled by Supabase Auth SMTP      |

---

## 3. Production Setup Checklist (Hostinger + Resend + Vercel + Supabase)

### A. Resend Domain Verification (Hostinger DNS)

1. Go to [resend.com/domains](https://resend.com/domains) → **Add Domain** → `suidhagaa.com`.
2. Copy the **DKIM (`TXT`)**, **SPF (`MX` + `TXT`)**, and **DMARC (`TXT`)** records Resend gives you into **Hostinger → Domains → `suidhagaa.com` → DNS / Nameservers**.
3. Wait ~5–15 minutes and click **Verify DNS Records** in Resend until status is **Verified**.
4. Create a Sending API Key in **Resend → API Keys** (`re_...`).

### B. Vercel Environment Variables

Add these in **Vercel → Project Settings → Environment Variables** (Production & Preview) and redeploy:

```env
RESEND_API_KEY=re_your_live_key
SUPPORT_EMAIL=support@suidhagaa.com
SENDER_EMAIL="Sui Dhagaa <support@suidhagaa.com>"
ADMIN_ALERT_EMAIL=support@suidhagaa.com
NEXT_PUBLIC_SITE_URL=https://suidhagaa.com
```

### C. Supabase Auth Custom SMTP (So Password Reset & Signup Verification Use `support@suidhagaa.com`)

By default Supabase Auth limits emails to 2/hour. Connect Resend SMTP in **Supabase Dashboard → Authentication → SMTP Settings**:

- **Enable Custom SMTP**: ON
- **Sender email**: `support@suidhagaa.com`
- **Sender name**: `Sui Dhagaa`
- **Host**: `smtp.resend.com`
- **Port**: `465`
- **Username**: `resend`
- **Password**: Your `RESEND_API_KEY` (`re_...`)

Also add your redirect URLs in **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**:

- `https://suidhagaa.com/reset-password`
- `https://stitch-lake-sigma.vercel.app/reset-password`
- `http://localhost:3000/reset-password`

### D. Verify Live Delivery

Log in to **`/admin/settings`** as Super Admin, confirm **Resend Provider Status = Live Connected**, and click **Send Diagnostic Email**.
