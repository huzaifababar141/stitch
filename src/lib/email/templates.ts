import { escapeHtml, formatPkr, getSiteUrl, getSupportEmail } from './index';

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

interface LayoutOptions {
  preheader: string;
  refCode: string;
  eyebrow: string;
  title: string;
  leadHtml: string;
  bodyHtml: string;
  cta?: { label: string; href: string };
  noteBox?: { title?: string; bodyHtml: string };
  footerNote: string;
}

/**
 * Unified Sui Dhagaa Minimal Editorial Email Shell.
 * - Native Light & Dark Mode support via prefers-color-scheme: dark + Outlook [data-ogsc]/[data-ogsb]
 * - Automatic dual-wordmark swap (maroon logo in Light Mode, champagne-gold logo in Dark Mode)
 * - Editorial serif headings (Cormorant Garamond / Baskerville / Georgia) + Plus Jakarta Sans body + tabular monospace
 * - Zero emojis, zero pills, zero dashed boxes — Swiss hairline precision
 */
export function renderEmailLayout(opts: LayoutOptions): string {
  const siteUrl = getSiteUrl();
  const supportEmail = getSupportEmail();
  const year = new Date().getFullYear();
  const lightLogoUrl = `${siteUrl}/images/logo/sui-dhagaa-text.png`;
  const darkLogoUrl = `${siteUrl}/images/logo/sui-dhagaa-text-light.png`;

  const ctaBlock = opts.cta
    ? `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 30px 0 0 0;">
        <tr>
          <td class="em-cta-cell" bgcolor="#7E153A" style="background-color: #7E153A; border-radius: 2px;">
            <a
              href="${escapeHtml(opts.cta.href)}"
              target="_blank"
              class="em-cta-link"
              style="display: inline-block; padding: 14px 28px; font-family: 'Plus Jakarta Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 11px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: #FFFFFF; text-decoration: none; border-radius: 2px;"
            >${escapeHtml(opts.cta.label)}</a>
          </td>
        </tr>
      </table>
    `
    : '';

  const noteBlock = opts.noteBox
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 26px 0 0 0; border-collapse: collapse;">
        <tr>
          <td class="em-note-box" bgcolor="#FAF8F5" style="background-color: #FAF8F5; border-left: 2px solid #7E153A; padding: 14px 18px;">
            ${
              opts.noteBox.title
                ? `<div class="em-ink" style="font-size: 12px; font-weight: 600; color: #141416; margin: 0 0 4px 0;">${escapeHtml(opts.noteBox.title)}</div>`
                : ''
            }
            <div class="em-ink-secondary" style="font-size: 12.5px; line-height: 1.65; color: #52525B;">
              ${opts.noteBox.bodyHtml}
            </div>
          </td>
        </tr>
      </table>
    `
    : '';

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>${escapeHtml(opts.title)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      color-scheme: light dark;
      supported-color-schemes: light dark;
    }
    body, table, td, p, a {
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }
    body {
      margin: 0 !important;
      padding: 0 !important;
      background-color: #F3EFE9;
      font-family: 'Plus Jakarta Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif;
      color: #141416;
    }
    .em-logo-dark {
      display: none !important;
      max-height: 0 !important;
      overflow: hidden !important;
      mso-hide: all !important;
    }
    @media only screen and (max-width: 620px) {
      .em-outer { padding: 16px 10px !important; }
      .em-pad-header { padding: 22px 22px 18px !important; }
      .em-pad-body { padding: 26px 22px 28px !important; }
      .em-pad-footer { padding: 20px 22px 22px !important; }
      .em-h1 { font-size: 25px !important; }
    }
    @media (prefers-color-scheme: dark) {
      body, .em-outer { background-color: #09090B !important; }
      .em-sheet {
        background-color: #121215 !important;
        border-color: #222227 !important;
        border-top-color: #9F234E !important;
      }
      .em-pad-header, .em-pad-footer, .em-border { border-color: #222227 !important; }
      .em-border-strong { border-color: #E4DFD8 !important; }
      .em-pad-footer { background-color: #0F0F12 !important; }
      .em-ink { color: #F4F1EC !important; }
      .em-ink-secondary { color: #B0ADB5 !important; }
      .em-ink-muted { color: #7C7982 !important; }
      .em-accent { color: #D8A984 !important; }
      .em-cta-cell { background-color: #F4F1EC !important; }
      .em-cta-link { color: #111114 !important; }
      .em-note-box {
        background-color: #18181C !important;
        border-left-color: #D8A984 !important;
      }
      .em-step-on { background-color: #D8A984 !important; }
      .em-step-off { background-color: #27272D !important; }
      .em-logo-light {
        display: none !important;
        max-height: 0 !important;
        overflow: hidden !important;
      }
      .em-logo-dark {
        display: block !important;
        max-height: none !important;
        overflow: visible !important;
      }
    }
    [data-ogsc] body, [data-ogsb] .em-outer { background-color: #09090B !important; }
    [data-ogsb] .em-sheet { background-color: #121215 !important; border-color: #222227 !important; }
    [data-ogsb] .em-pad-footer { background-color: #0F0F12 !important; }
    [data-ogsc] .em-ink { color: #F4F1EC !important; }
    [data-ogsc] .em-ink-secondary { color: #B0ADB5 !important; }
    [data-ogsc] .em-ink-muted { color: #7C7982 !important; }
    [data-ogsc] .em-accent { color: #D8A984 !important; }
    [data-ogsb] .em-cta-cell { background-color: #F4F1EC !important; }
    [data-ogsc] .em-cta-link { color: #111114 !important; }
    [data-ogsb] .em-note-box { background-color: #18181C !important; }
  </style>
</head>
<body bgcolor="#F3EFE9" style="margin: 0; padding: 0; background-color: #F3EFE9;">
  <!-- Invisible Inbox Preheader -->
  <div style="display: none; font-size: 1px; line-height: 1px; max-height: 0; max-width: 0; opacity: 0; overflow: hidden; mso-hide: all;">
    ${escapeHtml(opts.preheader)}
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="em-outer" bgcolor="#F3EFE9" style="background-color: #F3EFE9; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="em-sheet" bgcolor="#FFFFFF" style="max-width: 600px; width: 100%; background-color: #FFFFFF; border: 1px solid #E7E1D9; border-top: 2px solid #7E153A; border-radius: 2px; border-collapse: separate;">
          <!-- Header -->
          <tr>
            <td class="em-pad-header" style="padding: 28px 40px 22px; border-bottom: 1px solid #ECE7E0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;">
                <tr>
                  <td align="left" valign="middle">
                    <img
                      src="${escapeHtml(lightLogoUrl)}"
                      alt="Sui Dhagaa"
                      height="30"
                      class="em-logo-light"
                      style="display: block; height: 30px; width: auto; border: 0; font-family: 'Cormorant Garamond', Georgia, serif; font-size: 22px; font-weight: 600; color: #7E153A;"
                    />
                    <img
                      src="${escapeHtml(darkLogoUrl)}"
                      alt="Sui Dhagaa"
                      height="30"
                      class="em-logo-dark"
                      style="display: none; max-height: 0; overflow: hidden; height: 30px; width: auto; border: 0; font-family: 'Cormorant Garamond', Georgia, serif; font-size: 22px; font-weight: 600; color: #D8A984;"
                    />
                  </td>
                  <td align="right" valign="middle">
                    <span class="em-ink-muted" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; letter-spacing: 0.08em; color: #78757A; text-transform: uppercase;">
                      ${escapeHtml(opts.refCode)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Editorial Body -->
          <tr>
            <td class="em-pad-body" style="padding: 36px 40px 38px;">
              <p class="em-accent" style="margin: 0 0 12px 0; font-size: 11px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; color: #7E153A;">
                ${escapeHtml(opts.eyebrow)}
              </p>
              <h1 class="em-h1 em-ink" style="margin: 0 0 14px 0; font-family: 'Cormorant Garamond', 'Baskerville', 'Palatino Linotype', Georgia, 'Times New Roman', serif; font-size: 30px; font-weight: 500; line-height: 1.18; letter-spacing: -0.015em; color: #141416;">
                ${escapeHtml(opts.title)}
              </h1>
              <p class="em-ink-secondary" style="margin: 0 0 26px 0; font-size: 14px; line-height: 1.7; color: #52525B;">
                ${opts.leadHtml}
              </p>

              ${opts.bodyHtml}
              ${ctaBlock}
              ${noteBlock}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="em-pad-footer" bgcolor="#FCFBFA" style="padding: 24px 40px 28px; background-color: #FCFBFA; border-top: 1px solid #ECE7E0;">
              <p class="em-ink-muted" style="margin: 0 0 14px 0; font-size: 12px; line-height: 1.65; color: #78757A;">
                ${escapeHtml(opts.footerNote)} For assistance, reply to this message or write to
                <a href="mailto:${escapeHtml(supportEmail)}" class="em-ink" style="color: #141416; text-decoration: underline;">${escapeHtml(supportEmail)}</a>.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="em-border" style="border-collapse: collapse; border-top: 1px solid #ECE7E0;">
                <tr>
                  <td class="em-ink-muted" style="padding-top: 14px; font-size: 11px; color: #78757A;">
                    &copy; ${year} Sui Dhagaa &middot; Lahore
                  </td>
                  <td align="right" class="em-ink-muted" style="padding-top: 14px; font-size: 11px; color: #78757A;">
                    <a href="${escapeHtml(siteUrl)}" class="em-ink-muted" style="color: #78757A; text-decoration: none;">suidhagaa.com</a>
                    &nbsp;&middot;&nbsp;
                    <a href="${escapeHtml(siteUrl)}/track" class="em-ink-muted" style="color: #78757A; text-decoration: none;">Track Order</a>
                    &nbsp;&middot;&nbsp;
                    <a href="${escapeHtml(siteUrl)}/privacy" class="em-ink-muted" style="color: #78757A; text-decoration: none;">Privacy</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderKeyValueRows(
  rows: Array<{
    label: string;
    value: string;
    mono?: boolean;
    accent?: boolean;
  }>
): string {
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
      ${rows
        .map((row, idx) => {
          const topBorder = idx === 0 ? 'border-top: 1px solid #ECE7E0;' : '';
          const valueClass = row.accent ? 'em-accent' : 'em-ink';
          const valueColor = row.accent ? '#7E153A' : '#141416';
          const fontFamily = row.mono
            ? 'font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-variant-numeric: tabular-nums;'
            : '';
          return `
            <tr>
              <td class="em-ink-muted em-border" style="padding: 13px 0; ${topBorder} border-bottom: 1px solid #ECE7E0; font-size: 13px; color: #78757A; width: 42%; vertical-align: top;">
                ${escapeHtml(row.label)}
              </td>
              <td align="right" class="${valueClass} em-border" style="padding: 13px 0; ${topBorder} border-bottom: 1px solid #ECE7E0; font-size: 13.5px; font-weight: 500; color: ${valueColor}; vertical-align: top; ${fontFamily}">
                ${escapeHtml(row.value)}
              </td>
            </tr>
          `;
        })
        .join('')}
    </table>
  `;
}

function renderProgressBar(activeIndex: 0 | 1 | 2 | 3): string {
  const steps = [
    'Payment Verification',
    'Payment Verified',
    'In Stitching',
    'Dispatched',
  ];
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; margin: 4px 0 26px 0;">
      <tr>
        ${steps
          .map((label, idx) => {
            const on = idx <= activeIndex;
            const current = idx === activeIndex;
            const pad =
              idx === 0
                ? 'padding-right: 6px;'
                : idx === 3
                  ? 'padding-left: 6px;'
                  : 'padding: 0 3px;';
            return `
              <td width="25%" style="${pad} vertical-align: top;">
                <div class="${on ? 'em-step-on' : 'em-step-off'}" style="height: 2px; background-color: ${on ? '#7E153A' : '#E5DFD7'}; margin-bottom: 8px;"></div>
                <div class="${current ? 'em-ink' : 'em-ink-muted'}" style="font-size: 11px; font-weight: ${current ? '600' : '400'}; color: ${current ? '#141416' : '#78757A'};">
                  ${label}
                </div>
              </td>
            `;
          })
          .join('')}
      </tr>
    </table>
  `;
}

/* =========================================================================
   1. CUSTOMER — WELCOME EMAIL
   ========================================================================= */
export function welcomeCustomerEmail(params: {
  customerName: string;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const firstName = params.customerName.trim().split(/\s+/)[0] || 'there';

  return {
    subject: 'Welcome to Sui Dhagaa — Bespoke Tailoring Atelier',
    html: renderEmailLayout({
      preheader:
        'Your Sui Dhagaa account is ready. Explore our unstitched stock or submit measurements anytime.',
      refCode: 'WELCOME',
      eyebrow: 'Digital Atelier',
      title: `Welcome to Sui Dhagaa, ${firstName}.`,
      leadHtml:
        'Your account is ready. Whether you choose from our curated in-house fabric stock or share an unstitched designer link, our master tailors craft every suit to your exact measurements with doorstep delivery across Pakistan.',
      bodyHtml: renderKeyValueRows([
        { label: 'Bespoke Turnaround', value: '5–7 working days' },
        { label: 'Quality Standard', value: '14-Point Atelier Inspection' },
        { label: 'Fit Guarantee', value: '7-Day Complimentary Alteration' },
      ]),
      cta: { label: 'Explore Fabric Stock', href: `${siteUrl}/stock` },
      footerNote:
        'You received this welcome message because you registered on Sui Dhagaa.',
    }),
    text: `Welcome to Sui Dhagaa, ${firstName}.\n\nYour account is ready. Explore our in-house fabric stock or start a custom tailoring order at ${siteUrl}/stock.\n\n- Turnaround: 5-7 working days\n- Quality: 14-Point Atelier Inspection\n- Guarantee: 7-Day Complimentary Alteration\n\nSupport: ${getSupportEmail()}`,
  };
}

/* =========================================================================
   2. CUSTOMER — ORDER CONFIRMATION RECEIPT
   ========================================================================= */
export function orderConfirmationEmail(params: {
  orderNumber: string;
  customerName: string;
  garmentLabel: string;
  productName?: string | null;
  styleSummary?: string | null;
  stitchingFee: number;
  deliveryFee: number;
  discountAmount?: number;
  totalAmount: number;
  paymentMethod?: string;
  deliveryAddress?: string | null;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const firstName = params.customerName.trim().split(/\s+/)[0] || 'Customer';
  const trackUrl = `${siteUrl}/track/${encodeURIComponent(params.orderNumber)}`;
  const paymentLabel = params.paymentMethod || 'Cash on Delivery';

  const primaryTitle = params.productName || params.garmentLabel;
  const subDetail = [
    params.productName ? params.garmentLabel : null,
    params.styleSummary || null,
  ]
    .filter(Boolean)
    .join(' · ');

  const discountRow =
    params.discountAmount && params.discountAmount > 0
      ? `
        <tr>
          <td class="em-ink-secondary em-border" style="padding: 12px 0; border-bottom: 1px solid #ECE7E0; font-size: 13.5px; color: #52525B;">
            Discount Applied
          </td>
          <td align="right" class="em-accent em-border" style="padding: 12px 0; border-bottom: 1px solid #ECE7E0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13.5px; color: #7E153A; white-space: nowrap;">
            -${formatPkr(params.discountAmount)}
          </td>
        </tr>
      `
      : '';

  const addressBlock = params.deliveryAddress
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="em-border" style="width: 100%; border-collapse: collapse; margin-top: 26px; border-top: 1px solid #ECE7E0;">
        <tr>
          <td width="52%" valign="top" style="padding-top: 18px; padding-right: 14px;">
            <div class="em-ink-muted" style="font-size: 10px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #78757A; margin-bottom: 6px;">
              Delivery Address
            </div>
            <div class="em-ink-secondary" style="font-size: 13px; line-height: 1.6; color: #52525B;">
              ${escapeHtml(params.deliveryAddress)}
            </div>
          </td>
          <td width="48%" valign="top" style="padding-top: 18px; padding-left: 14px;">
            <div class="em-ink-muted" style="font-size: 10px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #78757A; margin-bottom: 6px;">
              Estimated Dispatch
            </div>
            <div class="em-ink-secondary" style="font-size: 13px; line-height: 1.6; color: #52525B;">
              5–7 working days<br/>7-day complimentary alteration
            </div>
          </td>
        </tr>
      </table>
    `
    : '';

  const ledgerHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse;">
      <tr>
        <th align="left" class="em-ink-muted em-border" style="font-size: 10px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #78757A; padding: 0 0 10px 0; border-bottom: 1px solid #ECE7E0;">
          Commission
        </th>
        <th align="right" class="em-ink-muted em-border" style="font-size: 10px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #78757A; padding: 0 0 10px 0; border-bottom: 1px solid #ECE7E0;">
          Amount
        </th>
      </tr>
      <tr>
        <td class="em-border" style="padding: 14px 0; border-bottom: 1px solid #ECE7E0; vertical-align: top;">
          <div class="em-ink" style="font-size: 13.5px; font-weight: 500; color: #141416;">${escapeHtml(primaryTitle)}</div>
          ${
            subDetail
              ? `<div class="em-ink-muted" style="font-size: 12px; color: #78757A; margin-top: 3px;">${escapeHtml(subDetail)}</div>`
              : ''
          }
        </td>
        <td align="right" class="em-ink em-border" style="padding: 14px 0; border-bottom: 1px solid #ECE7E0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13.5px; font-weight: 500; color: #141416; white-space: nowrap; vertical-align: top;">
          ${formatPkr(params.stitchingFee)}
        </td>
      </tr>
      <tr>
        <td class="em-ink-secondary em-border" style="padding: 12px 0; border-bottom: 1px solid #ECE7E0; font-size: 13.5px; color: #52525B;">
          Doorstep Courier Delivery
        </td>
        <td align="right" class="em-ink-secondary em-border" style="padding: 12px 0; border-bottom: 1px solid #ECE7E0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13.5px; color: #52525B; white-space: nowrap;">
          ${formatPkr(params.deliveryFee)}
        </td>
      </tr>
      ${discountRow}
      <tr>
        <td class="em-ink em-border-strong" style="padding: 16px 0 4px 0; border-top: 1px solid #18181B; font-size: 14px; font-weight: 600; color: #141416;">
          Total Payable <span class="em-ink-muted" style="font-weight: 400; font-size: 12px; color: #78757A;">&nbsp;&middot;&nbsp;${escapeHtml(paymentLabel)}</span>
        </td>
        <td align="right" class="em-ink em-border-strong" style="padding: 16px 0 4px 0; border-top: 1px solid #18181B; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 15px; font-weight: 600; color: #141416; white-space: nowrap;">
          ${formatPkr(params.totalAmount)}
        </td>
      </tr>
    </table>
    ${addressBlock}
  `;

  return {
    subject: `Order Confirmation — ${params.orderNumber}`,
    html: renderEmailLayout({
      preheader: `Your Sui Dhagaa order ${params.orderNumber} (${formatPkr(params.totalAmount)}) is confirmed.`,
      refCode: params.orderNumber,
      eyebrow: 'Order Confirmation',
      title: `Thank you for your order, ${firstName}.`,
      leadHtml: `Your bespoke commission <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; color: #141416;">${escapeHtml(params.orderNumber)}</span> has been received by our atelier. Our master cutters will review your measurements and begin tailoring shortly.`,
      bodyHtml: ledgerHtml,
      cta: { label: 'View & Track Order', href: trackUrl },
      footerNote:
        'You received this receipt because an order was placed on your Sui Dhagaa account.',
    }),
    text: `Order Confirmation — ${params.orderNumber}\n\nThank you for your order, ${firstName}.\n\nItem: ${primaryTitle}${subDetail ? ` (${subDetail})` : ''}\nStitching: ${formatPkr(params.stitchingFee)}\nDelivery: ${formatPkr(params.deliveryFee)}${params.discountAmount ? `\nDiscount: -${formatPkr(params.discountAmount)}` : ''}\nTotal Payable (${paymentLabel}): ${formatPkr(params.totalAmount)}${params.deliveryAddress ? `\nDelivery Address: ${params.deliveryAddress}` : ''}\n\nTrack your order: ${trackUrl}`,
  };
}

/* =========================================================================
   3. CUSTOMER — KEY ORDER MILESTONES (payment_confirmed, in_stitching, dispatched)
   ========================================================================= */
export type CustomerMilestoneStatus =
  | 'payment_confirmed'
  | 'in_stitching'
  | 'qc_approved'
  | 'dispatched'
  | 'delivered';

export function orderMilestoneEmail(params: {
  orderNumber: string;
  customerName: string;
  status: CustomerMilestoneStatus;
  garmentLabel?: string;
  trackingNumber?: string | null;
  courierName?: string | null;
  codAmount?: number | null;
  city?: string | null;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const firstName = params.customerName.trim().split(/\s+/)[0] || 'Customer';
  const trackUrl = `${siteUrl}/track/${encodeURIComponent(params.orderNumber)}`;

  if (params.status === 'payment_confirmed') {
    return {
      subject: `Payment Verified — ${params.orderNumber}`,
      html: renderEmailLayout({
        preheader: `Payment for order ${params.orderNumber} has been verified.`,
        refCode: params.orderNumber,
        eyebrow: 'Payment Update',
        title: 'Your payment has been verified.',
        leadHtml: `Thank you, ${escapeHtml(firstName)} — our team has verified payment for order <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; color: #141416;">${escapeHtml(params.orderNumber)}</span>. Your suit is now queued for tailor assignment.`,
        bodyHtml:
          renderProgressBar(1) +
          renderKeyValueRows([
            { label: 'Order Reference', value: params.orderNumber, mono: true },
            { label: 'Current Stage', value: 'Payment Verified', accent: true },
            ...(params.garmentLabel
              ? [{ label: 'Garment', value: params.garmentLabel }]
              : []),
            { label: 'Next Step', value: 'In Stitching' },
          ]),
        cta: { label: 'Track Order', href: trackUrl },
        footerNote:
          'You can manage your order email alerts anytime in Account Settings.',
      }),
      text: `Payment Verified — ${params.orderNumber}\n\nThank you, ${firstName}. Your payment has been verified and your order is now queued for tailor assignment (In Stitching).\n\nTrack order: ${trackUrl}`,
    };
  }

  if (params.status === 'in_stitching') {
    return {
      subject: `Tailoring Started — ${params.orderNumber}`,
      html: renderEmailLayout({
        preheader: `Our master tailor has started stitching order ${params.orderNumber}.`,
        refCode: params.orderNumber,
        eyebrow: 'Production Update',
        title: `Your suit is now in stitching.`,
        leadHtml: `Good news, ${escapeHtml(firstName)} — your garment for order <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; color: #141416;">${escapeHtml(params.orderNumber)}</span> has been assigned to a master tailor and is now in stitching.`,
        bodyHtml:
          renderProgressBar(2) +
          renderKeyValueRows([
            { label: 'Order Reference', value: params.orderNumber, mono: true },
            { label: 'Current Stage', value: 'In Stitching' },
            ...(params.garmentLabel
              ? [{ label: 'Garment', value: params.garmentLabel }]
              : []),
            { label: 'Next Step', value: 'Dispatched' },
          ]),
        cta: { label: 'Track Progress', href: trackUrl },
        footerNote:
          'You can manage your order email alerts anytime in Account Settings.',
      }),
      text: `Tailoring Started — ${params.orderNumber}\n\nGood news, ${firstName}. Your suit is now in stitching with our master tailor. Next step: Dispatched.\n\nTrack progress: ${trackUrl}`,
    };
  }

  if (params.status === 'qc_approved') {
    return {
      subject: `Quality Check Passed — ${params.orderNumber}`,
      html: renderEmailLayout({
        preheader: `Order ${params.orderNumber} passed 14-point quality inspection and is being prepared for dispatch.`,
        refCode: params.orderNumber,
        eyebrow: 'Quality Assurance',
        title: 'Your suit passed 14-point inspection.',
        leadHtml: `Order <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; color: #141416;">${escapeHtml(params.orderNumber)}</span> has passed every measurement, seam, and finishing check at our atelier and is now being pressed and prepared for courier dispatch.`,
        bodyHtml:
          renderProgressBar(2) +
          renderKeyValueRows([
            { label: 'Order Reference', value: params.orderNumber, mono: true },
            {
              label: 'Inspection Result',
              value: 'Approved — 14-Point QC Passed',
              accent: true,
            },
            { label: 'Next Step', value: 'Courier Dispatch & Tracking' },
          ]),
        cta: { label: 'View Order Status', href: trackUrl },
        footerNote:
          'You can manage your order email alerts anytime in Account Settings.',
      }),
      text: `Quality Check Passed — ${params.orderNumber}\n\nYour suit has passed our 14-point quality inspection and is being prepared for courier dispatch.\n\nTrack order: ${trackUrl}`,
    };
  }

  if (params.status === 'dispatched') {
    const rows: Array<{
      label: string;
      value: string;
      mono?: boolean;
      accent?: boolean;
    }> = [
      {
        label: 'Courier Partner',
        value: params.courierName || 'Courier Partner',
      },
      ...(params.trackingNumber
        ? [
            {
              label: 'Tracking Number',
              value: params.trackingNumber,
              mono: true,
              accent: true,
            },
          ]
        : []),
      ...(params.codAmount != null
        ? [
            {
              label: 'Total / COD Amount',
              value: formatPkr(params.codAmount),
              mono: true,
            },
          ]
        : []),
      ...(params.city ? [{ label: 'Destination', value: params.city }] : []),
    ];

    return {
      subject: `Your Order ${params.orderNumber} Has Been Dispatched`,
      html: renderEmailLayout({
        preheader: `Order ${params.orderNumber} is on its way${params.trackingNumber ? ` — Tracking ${params.trackingNumber}` : ''}.`,
        refCode: params.orderNumber,
        eyebrow: 'Shipment Notice',
        title: 'Your suit is on its way.',
        leadHtml: `Order <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; color: #141416;">${escapeHtml(params.orderNumber)}</span> has been pressed, packaged, and handed over to our courier partner for delivery.`,
        bodyHtml: renderProgressBar(3) + renderKeyValueRows(rows),
        cta: { label: 'Track Shipment', href: trackUrl },
        noteBox: {
          title: 'Complimentary Fit Assurance',
          bodyHtml:
            'If any dimension needs adjustment after delivery, you may request a free alteration within 7 days directly from your Orders page.',
        },
        footerNote:
          'You can manage your order email alerts anytime in Account Settings.',
      }),
      text: `Order Dispatched — ${params.orderNumber}\n\nYour suit has been dispatched via ${params.courierName || 'our courier partner'}.${params.trackingNumber ? `\nTracking Number: ${params.trackingNumber}` : ''}${params.codAmount != null ? `\nAmount: ${formatPkr(params.codAmount)}` : ''}\n\nTrack shipment: ${trackUrl}`,
    };
  }

  // delivered
  return {
    subject: `Order Delivered — ${params.orderNumber}`,
    html: renderEmailLayout({
      preheader: `Order ${params.orderNumber} has been delivered. Enjoy your bespoke suit.`,
      refCode: params.orderNumber,
      eyebrow: 'Delivery Complete',
      title: `Your suit has been delivered, ${firstName}.`,
      leadHtml: `Order <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; color: #141416;">${escapeHtml(params.orderNumber)}</span> has been delivered. We hope the tailoring and fit exceed your expectations.`,
      bodyHtml: renderKeyValueRows([
        { label: 'Order Reference', value: params.orderNumber, mono: true },
        { label: 'Status', value: 'Delivered', accent: true },
        { label: 'Alteration Window', value: '7 Days Complimentary' },
      ]),
      cta: {
        label: 'Review Fit or Request Alteration',
        href: `${siteUrl}/orders`,
      },
      noteBox: {
        title: '7-Day Free Alteration Guarantee',
        bodyHtml:
          'Need a sleeve, waist, or hem adjustment? Open your order in the Customer Portal within 7 days and we will arrange doorstep collection at no cost.',
      },
      footerNote: 'Thank you for choosing Sui Dhagaa.',
    }),
    text: `Order Delivered — ${params.orderNumber}\n\nYour suit has been delivered. Review your order or request a 7-day complimentary alteration at ${siteUrl}/orders.`,
  };
}

/* =========================================================================
   4. CUSTOMER — ORDER CANCELLED
   ========================================================================= */
export function orderCancelledEmail(params: {
  orderNumber: string;
  customerName: string;
  reason?: string | null;
  cancelledBy: 'customer' | 'admin';
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const firstName = params.customerName.trim().split(/\s+/)[0] || 'Customer';

  return {
    subject: `Order Cancelled — ${params.orderNumber}`,
    html: renderEmailLayout({
      preheader: `Order ${params.orderNumber} has been cancelled.`,
      refCode: params.orderNumber,
      eyebrow: 'Cancellation Notice',
      title: `Order ${params.orderNumber} has been cancelled.`,
      leadHtml:
        params.cancelledBy === 'customer'
          ? `As requested, ${escapeHtml(firstName)}, we have cancelled your order <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; color: #141416;">${escapeHtml(params.orderNumber)}</span>.`
          : `Hi ${escapeHtml(firstName)}, your order <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; color: #141416;">${escapeHtml(params.orderNumber)}</span> has been cancelled by our operations team.`,
      bodyHtml: renderKeyValueRows([
        { label: 'Order Reference', value: params.orderNumber, mono: true },
        { label: 'Status', value: 'Cancelled' },
        {
          label: 'Reason',
          value: params.reason?.trim() || 'Cancelled upon request',
        },
      ]),
      cta: { label: 'View My Orders', href: `${siteUrl}/orders` },
      noteBox: {
        bodyHtml:
          'If you paid online or believe this cancellation was made in error, simply reply to this email and our support desk will assist you right away.',
      },
      footerNote:
        'This is a mandatory transactional notice for your Sui Dhagaa order.',
    }),
    text: `Order Cancelled — ${params.orderNumber}\n\nOrder ${params.orderNumber} has been cancelled.\nReason: ${params.reason?.trim() || 'Cancelled upon request'}\n\nView orders: ${siteUrl}/orders`,
  };
}

/* =========================================================================
   5. CUSTOMER — 7-DAY FREE ALTERATION REQUEST RECEIVED
   ========================================================================= */
export function alterationRequestedEmail(params: {
  orderNumber: string;
  customerName: string;
  notes: string;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const firstName = params.customerName.trim().split(/\s+/)[0] || 'Customer';

  return {
    subject: `Alteration Request Received — ${params.orderNumber}`,
    html: renderEmailLayout({
      preheader: `We received your complimentary alteration request for order ${params.orderNumber}.`,
      refCode: params.orderNumber,
      eyebrow: 'Fit Assurance',
      title: `We have recorded your alteration request, ${firstName}.`,
      leadHtml: `Your 7-day complimentary alteration request for order <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; color: #141416;">${escapeHtml(params.orderNumber)}</span> is logged. Our courier team will contact you shortly to arrange doorstep pickup.`,
      bodyHtml: renderKeyValueRows([
        { label: 'Order Reference', value: params.orderNumber, mono: true },
        { label: 'Service Fee', value: 'Complimentary (PKR 0)', accent: true },
        { label: 'Instructions', value: params.notes },
      ]),
      cta: { label: 'View Order Details', href: `${siteUrl}/orders` },
      footerNote:
        'You received this notice because an alteration request was submitted for your order.',
    }),
    text: `Alteration Request Received — ${params.orderNumber}\n\nYour 7-day complimentary alteration request has been recorded.\nInstructions: ${params.notes}\n\nView orders: ${siteUrl}/orders`,
  };
}

/* =========================================================================
   6. CUSTOMER — REFERRAL CREDIT EARNED
   ========================================================================= */
export function referralRewardEmail(params: {
  referrerName: string;
  rewardAmount: number;
  newBalance: number;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const firstName = params.referrerName.trim().split(/\s+/)[0] || 'Friend';

  return {
    subject: `You Earned ${formatPkr(params.rewardAmount)} Tailoring Credit`,
    html: renderEmailLayout({
      preheader: `A friend used your referral code — ${formatPkr(params.rewardAmount)} has been credited to your account.`,
      refCode: 'REFERRAL CREDIT',
      eyebrow: 'Atelier Rewards',
      title: `You earned ${formatPkr(params.rewardAmount)} credit, ${firstName}.`,
      leadHtml:
        'A friend just placed their first bespoke order using your Sui Dhagaa referral code. Your tailoring credit has been added automatically to your account.',
      bodyHtml: renderKeyValueRows([
        {
          label: 'Reward Credited',
          value: formatPkr(params.rewardAmount),
          mono: true,
          accent: true,
        },
        {
          label: 'Available Credit Balance',
          value: formatPkr(params.newBalance),
          mono: true,
        },
      ]),
      cta: { label: 'Start Your Next Order', href: `${siteUrl}/new-order` },
      footerNote:
        'You received this notice because your Sui Dhagaa referral code was redeemed.',
    }),
    text: `You earned ${formatPkr(params.rewardAmount)} Sui Dhagaa tailoring credit! Your updated balance is ${formatPkr(params.newBalance)}. Use it on your next order at ${siteUrl}/new-order.`,
  };
}

/* =========================================================================
   7. HQ / SUPER ADMIN — NEW ORDER RECEIVED
   ========================================================================= */
export function hqNewOrderAlertEmail(params: {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  city: string;
  garmentLabel: string;
  totalAmount: number;
  autoAssignedUnitName?: string | null;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const orderUrl = `${siteUrl}/admin/orders/${params.orderId}`;

  return {
    subject: `New Order ${params.orderNumber} — ${formatPkr(params.totalAmount)} (${params.city})`,
    html: renderEmailLayout({
      preheader: `New order ${params.orderNumber} placed by ${params.customerName} (${formatPkr(params.totalAmount)}).`,
      refCode: 'HQ OPERATIONS',
      eyebrow: 'New Order Received',
      title: `Order ${params.orderNumber} requires review.`,
      leadHtml: params.autoAssignedUnitName
        ? `A new unit-stock order has been placed and auto-routed to <strong class="em-ink" style="color: #141416;">${escapeHtml(params.autoAssignedUnitName)}</strong>.`
        : 'A new customer order has arrived at Headquarter and is awaiting assignment to a Tailoring Unit.',
      bodyHtml: renderKeyValueRows([
        { label: 'Order Reference', value: params.orderNumber, mono: true },
        {
          label: 'Customer',
          value: `${params.customerName} (${params.customerPhone})`,
        },
        { label: 'Garment', value: params.garmentLabel },
        { label: 'Delivery City', value: params.city },
        {
          label: 'Total Amount',
          value: formatPkr(params.totalAmount),
          mono: true,
        },
        {
          label: 'Unit Routing',
          value: params.autoAssignedUnitName || 'Unassigned — Action Required',
          accent: !params.autoAssignedUnitName,
        },
      ]),
      cta: { label: 'Open in HQ Portal', href: orderUrl },
      footerNote: 'Internal operational alert for Sui Dhagaa Headquarter.',
    }),
    text: `New Order ${params.orderNumber}\nCustomer: ${params.customerName} (${params.customerPhone})\nGarment: ${params.garmentLabel}\nCity: ${params.city}\nTotal: ${formatPkr(params.totalAmount)}\nUnit: ${params.autoAssignedUnitName || 'Unassigned'}\n\nOpen order: ${orderUrl}`,
  };
}

/* =========================================================================
   8. HQ / SUPER ADMIN — CANCELLATION OR ALTERATION ALERT
   ========================================================================= */
export function hqOrderExceptionAlertEmail(params: {
  orderId: string;
  orderNumber: string;
  kind: 'cancelled' | 'alteration';
  customerName: string;
  assignedUnitName?: string | null;
  details: string;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const orderUrl = `${siteUrl}/admin/orders/${params.orderId}`;
  const isCancel = params.kind === 'cancelled';

  return {
    subject: isCancel
      ? `Order Cancelled by Customer — ${params.orderNumber}`
      : `7-Day Alteration Requested — ${params.orderNumber}`,
    html: renderEmailLayout({
      preheader: `${isCancel ? 'Customer cancelled' : 'Alteration requested for'} order ${params.orderNumber}.`,
      refCode: 'HQ ALERT',
      eyebrow: isCancel ? 'Customer Cancellation' : 'Alteration Request',
      title: isCancel
        ? `Order ${params.orderNumber} was cancelled.`
        : `Alteration requested for ${params.orderNumber}.`,
      leadHtml: isCancel
        ? 'The customer has cancelled this order. Ensure any assigned workshop halts work immediately.'
        : 'A customer submitted a 7-day free alteration request. Please coordinate courier collection and workshop handling.',
      bodyHtml: renderKeyValueRows([
        { label: 'Order Reference', value: params.orderNumber, mono: true },
        { label: 'Customer', value: params.customerName },
        {
          label: 'Assigned Unit',
          value: params.assignedUnitName || 'Unassigned',
        },
        {
          label: isCancel ? 'Cancellation Reason' : 'Alteration Notes',
          value: params.details,
        },
      ]),
      cta: { label: 'Inspect Order', href: orderUrl },
      footerNote: 'Internal operational alert for Sui Dhagaa Headquarter.',
    }),
    text: `${isCancel ? 'Order Cancelled' : 'Alteration Requested'} — ${params.orderNumber}\nCustomer: ${params.customerName}\nUnit: ${params.assignedUnitName || 'Unassigned'}\nDetails: ${params.details}\n\nInspect order: ${orderUrl}`,
  };
}

/* =========================================================================
   9. HQ / SUPER ADMIN — UNIT SUBMITTED NEW FABRIC STOCK
   ========================================================================= */
export function hqStockSubmittedAlertEmail(params: {
  productName: string;
  brand: string;
  price: number;
  unitName: string;
  unitCity: string;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const stockUrl = `${siteUrl}/admin/stock`;

  return {
    subject: `Stock Approval Needed — ${params.productName} (${params.unitName})`,
    html: renderEmailLayout({
      preheader: `${params.unitName} submitted "${params.productName}" for HQ review and publishing.`,
      refCode: 'STOCK REVIEW',
      eyebrow: 'Unit Stock Submission',
      title: 'New fabric article awaiting approval.',
      leadHtml: `<strong class="em-ink" style="color: #141416;">${escapeHtml(params.unitName)}</strong> submitted a new unstitched article for Headquarter review. It remains hidden from the storefront until approved.`,
      bodyHtml: renderKeyValueRows([
        { label: 'Article Name', value: params.productName },
        { label: 'Brand', value: params.brand },
        { label: 'Retail Price', value: formatPkr(params.price), mono: true },
        {
          label: 'Submitted By',
          value: `${params.unitName} (${params.unitCity})`,
        },
      ]),
      cta: { label: 'Review in Stock Studio', href: stockUrl },
      footerNote: 'Internal operational alert for Sui Dhagaa Headquarter.',
    }),
    text: `Stock Approval Needed\nArticle: ${params.productName} (${params.brand})\nPrice: ${formatPkr(params.price)}\nUnit: ${params.unitName} (${params.unitCity})\n\nReview: ${stockUrl}`,
  };
}

/* =========================================================================
   10. UNIT ADMIN — WELCOME / ONBOARDING
   ========================================================================= */
export function unitWelcomeEmail(params: {
  managerName: string;
  managerEmail: string;
  unitName: string;
  location: string;
  city: string;
  maxDailyCapacity: number;
  hasStockAccess: boolean;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const loginUrl = `${siteUrl}/admin/login`;
  const firstName = params.managerName.trim().split(/\s+/)[0] || 'Manager';

  return {
    subject: `Your Sui Dhagaa Workshop Portal is Ready — ${params.unitName}`,
    html: renderEmailLayout({
      preheader: `Welcome to Sui Dhagaa Partner Workshops. Sign in at ${loginUrl}.`,
      refCode: 'UNIT ONBOARDING',
      eyebrow: 'Partner Workshop',
      title: `Welcome aboard, ${firstName}.`,
      leadHtml: `Headquarter has activated your Unit Admin portal for <strong class="em-ink" style="color: #141416;">${escapeHtml(params.unitName)}</strong>. You can now manage your unit's tailors (darzis), receive assigned orders, and update stitching progress.`,
      bodyHtml: renderKeyValueRows([
        { label: 'Workshop Unit', value: params.unitName },
        { label: 'Location', value: `${params.location}, ${params.city}` },
        {
          label: 'Daily Capacity',
          value: `${params.maxDailyCapacity} suits / day`,
        },
        {
          label: 'Fabric Stock Submissions',
          value: params.hasStockAccess ? 'Enabled' : 'Stitching Only',
        },
        { label: 'Portal Login Email', value: params.managerEmail, mono: true },
      ]),
      cta: { label: 'Open Workshop Portal', href: loginUrl },
      noteBox: {
        bodyHtml:
          'For your security, your initial password is not sent via email. Please obtain it directly from Sui Dhagaa Headquarter.',
      },
      footerNote:
        'Internal onboarding notice for Sui Dhagaa Partner Workshops.',
    }),
    text: `Welcome to Sui Dhagaa Partner Workshops, ${firstName}.\n\nUnit: ${params.unitName} (${params.location}, ${params.city})\nLogin Email: ${params.managerEmail}\nPortal: ${loginUrl}\n\nObtain your initial password directly from Sui Dhagaa Headquarter.`,
  };
}

/* =========================================================================
   11. UNIT ADMIN — ORDER ASSIGNED TO UNIT
   ========================================================================= */
export function unitOrderAssignedEmail(params: {
  managerName: string;
  unitName: string;
  orderId: string;
  orderNumber: string;
  garmentLabel: string;
  fabricSource: string;
  city: string;
  priorityLevel?: number;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const orderUrl = `${siteUrl}/admin/orders/${params.orderId}`;
  const firstName = params.managerName.trim().split(/\s+/)[0] || 'Manager';

  return {
    subject: `Order Assigned — ${params.orderNumber} (${params.unitName})`,
    html: renderEmailLayout({
      preheader: `Order ${params.orderNumber} has been assigned to ${params.unitName}. Assign a tailor to begin stitching.`,
      refCode: 'UNIT DISPATCH',
      eyebrow: 'Workshop Assignment',
      title: 'New commission assigned to your unit.',
      leadHtml: `Assalam-o-Alaikum ${escapeHtml(firstName)} — order <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; color: #141416;">${escapeHtml(params.orderNumber)}</span> has been assigned to <strong class="em-ink" style="color: #141416;">${escapeHtml(params.unitName)}</strong>. Please review the measurement sheet and assign a tailor (darzi).`,
      bodyHtml: renderKeyValueRows([
        { label: 'Order Reference', value: params.orderNumber, mono: true },
        { label: 'Garment', value: params.garmentLabel },
        { label: 'Fabric Source', value: params.fabricSource, accent: true },
        {
          label: 'Destination & Priority',
          value: `${params.city}${params.priorityLevel && params.priorityLevel > 0 ? ` · Priority P${params.priorityLevel}` : ''}`,
        },
        { label: 'Next Step', value: 'Assign Darzi & Begin Stitching' },
      ]),
      cta: { label: 'Open in Workshop Portal', href: orderUrl },
      footerNote:
        'Internal operational notice for Sui Dhagaa Partner Workshops.',
    }),
    text: `Order Assigned — ${params.orderNumber}\nUnit: ${params.unitName}\nGarment: ${params.garmentLabel}\nFabric Source: ${params.fabricSource}\nCity: ${params.city}\n\nOpen order to assign a tailor: ${orderUrl}`,
  };
}

/* =========================================================================
   12. UNIT ADMIN — ASSIGNED ORDER CANCELLED
   ========================================================================= */
export function unitOrderCancelledEmail(params: {
  managerName: string;
  unitName: string;
  orderId: string;
  orderNumber: string;
  reason?: string | null;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const orderUrl = `${siteUrl}/admin/orders/${params.orderId}`;
  const firstName = params.managerName.trim().split(/\s+/)[0] || 'Manager';

  return {
    subject: `Stop Work — Order ${params.orderNumber} Cancelled`,
    html: renderEmailLayout({
      preheader: `Order ${params.orderNumber} assigned to ${params.unitName} has been cancelled. Halt stitching immediately.`,
      refCode: 'STOP WORK',
      eyebrow: 'Order Cancelled',
      title: `Halt work on order ${params.orderNumber}.`,
      leadHtml: `Assalam-o-Alaikum ${escapeHtml(firstName)} — order <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-weight: 600; color: #141416;">${escapeHtml(params.orderNumber)}</span> assigned to <strong class="em-ink" style="color: #141416;">${escapeHtml(params.unitName)}</strong> has been cancelled. Please notify the assigned tailor immediately.`,
      bodyHtml: renderKeyValueRows([
        { label: 'Order Reference', value: params.orderNumber, mono: true },
        { label: 'Status', value: 'Cancelled', accent: true },
        { label: 'Reason', value: params.reason?.trim() || 'Cancelled' },
      ]),
      cta: { label: 'View Order Record', href: orderUrl },
      footerNote:
        'Internal operational notice for Sui Dhagaa Partner Workshops.',
    }),
    text: `STOP WORK — Order ${params.orderNumber} Cancelled\nUnit: ${params.unitName}\nReason: ${params.reason?.trim() || 'Cancelled'}\n\nView order: ${orderUrl}`,
  };
}

/* =========================================================================
   13. UNIT ADMIN — STOCK APPROVED / REJECTED
   ========================================================================= */
export function unitStockDecisionEmail(params: {
  managerName: string;
  unitName: string;
  productName: string;
  decision: 'approved' | 'rejected';
  rejectionNote?: string | null;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const stockUrl = `${siteUrl}/admin/stock`;
  const firstName = params.managerName.trim().split(/\s+/)[0] || 'Manager';
  const approved = params.decision === 'approved';

  return {
    subject: approved
      ? `Fabric Stock Published — ${params.productName}`
      : `Fabric Stock Revision Needed — ${params.productName}`,
    html: renderEmailLayout({
      preheader: approved
        ? `"${params.productName}" is now live on the Sui Dhagaa storefront.`
        : `"${params.productName}" was not approved by Headquarter.`,
      refCode: 'STOCK DECISION',
      eyebrow: approved ? 'Stock Published' : 'Stock Review',
      title: approved
        ? 'Your fabric article is now live.'
        : 'Your stock submission requires revision.',
      leadHtml: approved
        ? `Assalam-o-Alaikum ${escapeHtml(firstName)} — Headquarter has approved <strong class="em-ink" style="color: #141416;">${escapeHtml(params.productName)}</strong>. It is now published on the Sui Dhagaa storefront, and customer orders for this article will auto-route to ${escapeHtml(params.unitName)}.`
        : `Assalam-o-Alaikum ${escapeHtml(firstName)} — Headquarter reviewed <strong class="em-ink" style="color: #141416;">${escapeHtml(params.productName)}</strong> and marked it as rejected. Please review the feedback below before resubmitting.`,
      bodyHtml: renderKeyValueRows([
        { label: 'Article Name', value: params.productName },
        { label: 'Unit', value: params.unitName },
        {
          label: 'Decision',
          value: approved ? 'Approved & Live' : 'Rejected',
          accent: true,
        },
        ...(!approved && params.rejectionNote
          ? [{ label: 'Headquarter Feedback', value: params.rejectionNote }]
          : []),
      ]),
      cta: { label: 'Open Unit Stock', href: stockUrl },
      footerNote: 'Internal stock review notice from Sui Dhagaa Headquarter.',
    }),
    text: `Stock ${approved ? 'Approved' : 'Rejected'} — ${params.productName}\nUnit: ${params.unitName}${!approved && params.rejectionNote ? `\nFeedback: ${params.rejectionNote}` : ''}\n\nView stock: ${stockUrl}`,
  };
}

/* =========================================================================
   14. ACCOUNT — BLOCKED / REACTIVATED
   ========================================================================= */
export function accountStatusEmail(params: {
  userName: string;
  isBlocked: boolean;
  reason?: string | null;
}): RenderedEmail {
  const siteUrl = getSiteUrl();
  const firstName = params.userName.trim().split(/\s+/)[0] || 'Customer';

  return {
    subject: params.isBlocked
      ? 'Important Notice — Your Sui Dhagaa Account Access Was Suspended'
      : 'Your Sui Dhagaa Account Has Been Reactivated',
    html: renderEmailLayout({
      preheader: params.isBlocked
        ? 'Your Sui Dhagaa account access has been temporarily suspended.'
        : 'Your Sui Dhagaa account has been reactivated and is ready for sign-in.',
      refCode: 'ACCOUNT NOTICE',
      eyebrow: 'Account Status',
      title: params.isBlocked
        ? `Account access suspended, ${firstName}.`
        : `Your account has been reactivated, ${firstName}.`,
      leadHtml: params.isBlocked
        ? 'Access to your Sui Dhagaa account has been temporarily restricted by our administration team.'
        : 'Your Sui Dhagaa account is active again. You may sign in and resume managing your orders and measurements.',
      bodyHtml: renderKeyValueRows([
        {
          label: 'Account Status',
          value: params.isBlocked ? 'Suspended' : 'Active',
          accent: true,
        },
        ...(params.isBlocked && params.reason
          ? [{ label: 'Reason', value: params.reason }]
          : []),
      ]),
      cta: params.isBlocked
        ? undefined
        : { label: 'Sign In to Account', href: `${siteUrl}/login` },
      footerNote: 'This is an automated account notice from Sui Dhagaa.',
    }),
    text: params.isBlocked
      ? `Your Sui Dhagaa account access has been suspended.${params.reason ? ` Reason: ${params.reason}` : ''} Contact ${getSupportEmail()} for assistance.`
      : `Your Sui Dhagaa account has been reactivated. Sign in at ${siteUrl}/login.`,
  };
}

/* =========================================================================
   15. ADMIN DIAGNOSTIC TEST EMAIL
   ========================================================================= */
export function adminTestEmail(params: {
  recipientEmail: string;
  triggeredBy: string;
}): RenderedEmail {
  const siteUrl = getSiteUrl();

  return {
    subject: 'Sui Dhagaa Email System — Live Delivery Verified',
    html: renderEmailLayout({
      preheader:
        'Your Resend transactional email setup for Sui Dhagaa is working cleanly.',
      refCode: 'SYSTEM CHECK',
      eyebrow: 'Email Diagnostics',
      title: 'Transactional email delivery is active.',
      leadHtml:
        'This verification message confirms that your Sui Dhagaa Resend configuration, sender identity, and light/dark editorial template are delivering properly.',
      bodyHtml: renderKeyValueRows([
        { label: 'Recipient', value: params.recipientEmail, mono: true },
        { label: 'Triggered By', value: params.triggeredBy },
        { label: 'Site URL', value: siteUrl, mono: true },
        { label: 'Timestamp', value: new Date().toISOString(), mono: true },
      ]),
      cta: { label: 'Open Admin Command', href: `${siteUrl}/admin/dashboard` },
      footerNote: 'Diagnostic email triggered from Sui Dhagaa Super Admin.',
    }),
    text: `Sui Dhagaa Email System Verified.\nRecipient: ${params.recipientEmail}\nTriggered by: ${params.triggeredBy}\nSite: ${siteUrl}`,
  };
}

/* =========================================================================
   16. AUTH — PASSWORD RESET
   ========================================================================= */
export function passwordResetEmail(params: {
  recipientEmail: string;
  resetUrl: string;
  customerName?: string | null;
}): RenderedEmail {
  const firstName = params.customerName?.trim().split(/\s+/)[0] || 'there';

  return {
    subject: 'Reset Your Sui Dhagaa Password',
    html: renderEmailLayout({
      preheader:
        'Use this secure one-time link to choose a new password for your Sui Dhagaa account.',
      refCode: 'PASSWORD RESET',
      eyebrow: 'Account Security',
      title: 'Reset your password.',
      leadHtml: `Assalam-o-Alaikum ${escapeHtml(firstName)} — we received a request to reset the password for <span class="em-ink" style="font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: #141416;">${escapeHtml(params.recipientEmail)}</span>. Click below to choose a new password.`,
      bodyHtml: renderKeyValueRows([
        { label: 'Account', value: params.recipientEmail, mono: true },
        { label: 'Link Validity', value: 'Single-use, expires shortly' },
      ]),
      cta: { label: 'Reset Password', href: params.resetUrl },
      noteBox: {
        title: 'Did Not Request This?',
        bodyHtml:
          'You can safely ignore this message — your current password will remain unchanged.',
      },
      footerNote:
        'This security email was triggered by a password reset request on Sui Dhagaa.',
    }),
    text: `Reset Your Sui Dhagaa Password\n\nAssalam-o-Alaikum ${firstName},\n\nUse the link below to set a new password for ${params.recipientEmail}:\n${params.resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
  };
}
