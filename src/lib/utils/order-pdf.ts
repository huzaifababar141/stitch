'use client';

import {
  groupMeasurementSnapshot,
  splitMeasurementSnapshotKey,
} from '@/lib/constants/measurement-labels';
import {
  formatGarmentDisplay,
  formatStitchingTierDisplay,
  formatStyleSnapshotEntries,
  getOrderFabricFee,
  getOrderSuits,
  resolveStyleOptionImage,
} from '@/lib/utils/order-display';

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface OrderPdfOptions {
  role: 'admin' | 'super_admin' | 'tailor';
  scopedUnitId?: string | null;
}

/**
 * Prints an HTML document in a new tab, falling back to a hidden same-page
 * iframe when popups are blocked (such as on iPhone Safari).
 */
export function printHtmlDocument(html: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  try {
    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      return true;
    }
  } catch {
    // Fall through to hidden iframe fallback
  }

  try {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const cleanup = () => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      cleanup();
      return false;
    }

    iframe.contentWindow?.addEventListener('afterprint', cleanup, {
      once: true,
    });
    setTimeout(cleanup, 60000);

    doc.open();
    doc.write(html);
    doc.close();
    return true;
  } catch {
    return false;
  }
}

/**
 * Opens a formatted Sui Dhagaa printable order job-sheet window and triggers
 * browser Print / Save as PDF for Super Admin, Admin, and Tailor roles.
 */
export function downloadOrderPdf(
  order: any,
  options: OrderPdfOptions
): boolean {
  if (typeof window === 'undefined' || !order) return false;

  const orderNumber =
    order.orderNumber || order.id?.substring(0, 12)?.toUpperCase() || 'ORDER';
  const isInHouse =
    Boolean(order.productSnapshot?.isInHouseStock) ||
    String(orderNumber).startsWith('STK-');
  const style = (order.styleSnapshot || {}) as Record<string, unknown>;
  const product = (order.productSnapshot || order.product || {}) as Record<
    string,
    unknown
  >;
  const measurement = (order.measurementSnapshot || {}) as Record<
    string,
    unknown
  >;
  const address = (order.deliveryAddressSnapshot || {}) as Record<
    string,
    unknown
  >;

  const multiSuits = getOrderSuits(order);
  const origin = window.location.origin;
  const toAbsImg = (src: string) =>
    src.startsWith('/') ? `${origin}${src}` : src;

  const includeCustomer = options.role !== 'tailor';
  const includeBilling = options.role === 'super_admin';
  const customerName = order.customer
    ? `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim()
    : String(address.fullName || 'Customer');

  const tailorName = order.assignedTailor
    ? `${order.assignedTailor.firstName || ''} ${order.assignedTailor.lastName || ''}`.trim()
    : 'Unassigned';

  const specialInstr =
    (typeof style.specialInstructions === 'string' &&
      style.specialInstructions) ||
    (typeof order.specialInstructions === 'string' &&
      order.specialInstructions) ||
    (typeof order.internalNotes === 'string' && order.internalNotes) ||
    '';

  const renderKvGrid = (
    rows: { label: string; value: string }[],
    isMeasurement = false
  ) =>
    rows.length === 0
      ? '<p class="muted">No details recorded.</p>'
      : `<div class="kv-grid">${rows
          .map((r) => {
            if (!isMeasurement) {
              return `<div class="kv-cell"><span class="kv-label">${esc(r.label)}</span><span class="kv-val">${esc(r.value)}</span></div>`;
            }
            const { english, urdu } = splitMeasurementSnapshotKey(r.label);
            const labelHtml = urdu
              ? `<span class="kv-label"><span class="kv-en">${esc(english)}</span><span class="kv-sep">/</span><span class="kv-urdu" dir="rtl" lang="ur">${esc(urdu)}</span></span>`
              : `<span class="kv-label">${esc(english)}</span>`;
            return `<div class="kv-cell">${labelHtml}<span class="kv-val">${esc(r.value)}</span></div>`;
          })
          .join('')}</div>`;

  const renderSuitSectionsHtml = (
    suitStyle: Record<string, unknown>,
    suitProduct: Record<string, unknown>,
    suitMeasurement: Record<string, unknown>,
    suitGarmentType: unknown,
    suitNotes: string,
    suitHeader?: {
      index: number;
      total: number;
      title: string;
      brand?: string | null;
      assignedUnitName?: string | null;
      assignedTailorName?: string | null;
    }
  ) => {
    const gHint =
      (typeof suitStyle.garmentSubtype === 'string' &&
        suitStyle.garmentSubtype) ||
      (typeof suitGarmentType === 'string' && suitGarmentType) ||
      undefined;
    const { groups: mGroups, profileLabel: pLabel } = groupMeasurementSnapshot(
      suitMeasurement,
      gHint
    );
    const sRows = formatStyleSnapshotEntries(suitStyle, {
      includeSpecialInstructions: false,
    });
    const sWithImg = sRows.map((row) => {
      const relImg = resolveStyleOptionImage(row.label, row.value, {
        gender: suitStyle.gender,
        garmentSubtype: suitStyle.garmentSubtype,
        waistcoatStyle: suitStyle.waistcoatStyle,
      });
      return { ...row, imageUrl: relImg ? toAbsImg(relImg) : null };
    });
    const visEntries = sWithImg.filter((e) => e.imageUrl);
    const txtEntries = sWithImg.filter((e) => !e.imageUrl);

    const refImgs = Array.isArray(suitStyle.referenceImages)
      ? suitStyle.referenceImages.filter(
          (u): u is string => typeof u === 'string' && u.length > 0
        )
      : [];
    const prodImgs = Array.isArray(suitProduct.images)
      ? suitProduct.images.filter(
          (u): u is string => typeof u === 'string' && u.length > 0
        )
      : [];
    const photos = refImgs.length > 0 ? refImgs : prodImgs.slice(0, 2);

    const headerBanner = suitHeader
      ? `<div class="suit-banner">
          <div>
            <span class="suit-num">Suit #${suitHeader.index} of ${suitHeader.total}</span>
            <span class="suit-title">${esc(suitHeader.title)}</span>
          </div>
          <div class="suit-meta">
            ${suitHeader.brand ? `${esc(suitHeader.brand)} · ` : ''}${esc(formatGarmentDisplay(suitStyle.garmentSubtype, suitGarmentType, suitStyle.gender))}${formatStitchingTierDisplay(suitStyle.stitchingTier, suitStyle.serviceType) ? ` · ${esc(formatStitchingTierDisplay(suitStyle.stitchingTier, suitStyle.serviceType))}` : ''}${suitHeader.assignedUnitName ? ` · Unit: ${esc(suitHeader.assignedUnitName)}` : ''}${suitHeader.assignedTailorName ? ` · Tailor: ${esc(suitHeader.assignedTailorName)}` : ''}
          </div>
        </div>`
      : '';

    return `
      <div class="${suitHeader ? 'suit-block' : ''}">
        ${headerBanner}
        <div class="section">
          <div class="section-title">Body Measurements (Inches)</div>
          ${pLabel ? `<div class="profile-pill">Profile: ${esc(pLabel)}</div>` : ''}
          ${
            mGroups.length === 0
              ? '<p class="muted">No measurements recorded.</p>'
              : mGroups
                  .map((group) => {
                    const rows = group.entries.map((entry) => {
                      const v = entry.value;
                      const valStr = Array.isArray(v)
                        ? v.map((x) => String(x)).join(', ')
                        : typeof v === 'boolean'
                          ? v
                            ? 'Yes'
                            : 'No'
                          : `${v}${!isNaN(Number(v)) ? '"' : ''}`;
                      return { label: entry.key, value: valStr };
                    });
                    return `
                      <div class="meas-group">
                        <div class="meas-group-title">
                          <span>${esc(group.titleEn)}</span>
                          <span class="kv-urdu" dir="rtl" lang="ur">${esc(group.titleUr)}</span>
                        </div>
                        ${renderKvGrid(rows, true)}
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>

        <div class="section">
          <div class="section-title">Style & Stitching Directives</div>
          ${
            sRows.length === 0
              ? '<p class="muted">No details recorded.</p>'
              : `${
                  visEntries.length > 0
                    ? `<div class="style-grid">${visEntries
                        .map(
                          (e) => `
                        <div class="style-card">
                          <img src="${esc(e.imageUrl)}" alt="${esc(e.value)}"${/daman/i.test(e.label) ? ' style="object-position: bottom center;"' : ''} />
                          <div class="style-card-body">
                            <span class="style-card-label">${esc(e.label)}</span>
                            <span class="style-card-val">${esc(e.value)}</span>
                          </div>
                        </div>`
                        )
                        .join('')}</div>`
                    : ''
                }${txtEntries.length > 0 ? renderKvGrid(txtEntries) : ''}`
          }
        </div>

        ${
          suitNotes
            ? `<div class="section"><div class="section-title">Special Instructions</div><div class="notes">${esc(suitNotes)}</div></div>`
            : ''
        }

        ${
          photos.length > 0
            ? `<div class="section"><div class="section-title">Reference Photos</div><div class="photos">${photos
                .map(
                  (u, i) => `<img src="${esc(u)}" alt="Reference ${i + 1}" />`
                )
                .join('')}</div></div>`
            : ''
        }
      </div>
    `;
  };

  const visibleSuits =
    multiSuits && options?.scopedUnitId
      ? multiSuits.filter(
          (s) =>
            (s.assignedUnitId ?? order.assignedUnit?.id ?? null) ===
            options.scopedUnitId
        )
      : multiSuits;

  const allSuitsBodyHtml =
    visibleSuits && visibleSuits.length > 0
      ? visibleSuits
          .map((s, idx) =>
            renderSuitSectionsHtml(
              (s.styleSnapshot || {}) as Record<string, unknown>,
              (s.productSnapshot || {}) as Record<string, unknown>,
              (s.measurementSnapshot || {}) as Record<string, unknown>,
              s.garmentType,
              (typeof s.styleSnapshot?.specialInstructions === 'string' &&
                s.styleSnapshot.specialInstructions) ||
                s.internalNotes ||
                '',
              options.scopedUnitId && visibleSuits.length === 1
                ? undefined
                : {
                    index: options.scopedUnitId ? idx + 1 : s.index,
                    total: visibleSuits.length,
                    title: s.title,
                    brand: s.brand,
                    assignedUnitName: s.assignedUnitName,
                    assignedTailorName: s.assignedTailorName,
                  }
            )
          )
          .join('')
      : renderSuitSectionsHtml(
          style,
          product,
          measurement,
          order.garmentType,
          specialInstr
        );

  const fabricFee = getOrderFabricFee(order);
  const billingHtml = includeBilling
    ? `
      <div class="section">
        <div class="section-title">Pricing & Payment Summary</div>
        <table class="price-table">
          ${
            fabricFee > 0
              ? `<tr><td>${isInHouse ? 'In-House Suit Fabric' : 'Suit Fabric / Retail'}</td><td class="num">PKR ${fabricFee.toLocaleString()}</td></tr>`
              : ''
          }
          <tr><td>Custom Stitching Fee</td><td class="num">PKR ${Number(order.stitchingFee || 0).toLocaleString()}</td></tr>
          ${
            Number(order.addonFee || 0) > 0
              ? `<tr><td>Design Add-Ons</td><td class="num">PKR ${Number(order.addonFee).toLocaleString()}</td></tr>`
              : ''
          }
          <tr><td>Delivery Fee</td><td class="num">PKR ${Number(order.deliveryFee || 0).toLocaleString()}</td></tr>
          ${
            Number(order.discountAmount || 0) > 0
              ? `<tr><td>Discount</td><td class="num">- PKR ${Number(order.discountAmount).toLocaleString()}</td></tr>`
              : ''
          }
          <tr class="total-row"><td>Total Amount (${order.metadata?.paymentMethod === 'safepay' || order.payments?.some((p: any) => p.method === 'safepay' && p.status === 'completed') ? 'Online Payment' : 'Bank Transfer'})</td><td class="num">PKR ${Number(order.totalAmount || 0).toLocaleString()}</td></tr>
        </table>
      </div>
    `
    : '';

  const addressLine = [
    address.addressLine1,
    address.addressLine2,
    address.city,
    address.province,
  ]
    .filter(Boolean)
    .join(', ');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Sui Dhagaa Order - ${esc(orderNumber)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; padding: 32px; max-width: 840px; margin: 0 auto; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #7E153A; padding-bottom: 16px; margin-bottom: 20px; }
    .brand { font-size: 24px; font-weight: 900; color: #7E153A; letter-spacing: -0.4px; }
    .sub { font-size: 12px; color: #6B7280; margin-top: 2px; }
    .order-meta { text-align: right; }
    .order-num { font-family: monospace; font-size: 18px; font-weight: 900; color: #111827; }
    .badge { display: inline-block; margin-top: 4px; padding: 3px 9px; border-radius: 999px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; background: #FDF2F4; color: #7E153A; border: 1px solid #F5C2CE; }
    .stock-badge { background: #ECFDF5; color: #065F46; border-color: #A7F3D0; margin-left: 4px; }
    .summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 18px; }
    .box { border: 1px solid #E5E7EB; border-radius: 12px; padding: 12px 14px; background: #FAFAFA; }
    .box-label { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #6B7280; margin-bottom: 4px; }
    .box-val { font-size: 13px; font-weight: 700; color: #111827; }
    .box-sub { font-size: 11px; color: #4B5563; margin-top: 2px; }
    .section { margin-top: 18px; page-break-inside: avoid; }
    .section-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.6px; color: #7E153A; border-bottom: 1px solid #E5E7EB; padding-bottom: 5px; margin-bottom: 10px; }
    .profile-pill { display: inline-block; font-size: 11px; font-weight: 600; color: #4B5563; background: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 999px; padding: 3px 10px; margin-bottom: 10px; }
    .meas-group { border: 1px solid #E5E7EB; border-radius: 10px; padding: 10px 12px; background: #FAFAFA; margin-bottom: 12px; page-break-inside: avoid; }
    .meas-group:last-child { margin-bottom: 0; }
    .meas-group-title { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; border-bottom: 1px solid #E5E7EB; padding-bottom: 6px; margin-bottom: 9px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; color: #111827; }
    .meas-group-title .kv-urdu { font-size: 13.5px; font-weight: 700; color: #7E153A; }
    .kv-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .kv-cell { border: 1px solid #E5E7EB; border-radius: 8px; padding: 7px 10px; background: #FFFFFF; }
    .kv-label { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 6px; font-size: 10.5px; font-weight: 700; color: #4B5563; }
    .kv-en { text-transform: uppercase; letter-spacing: 0.3px; }
    .kv-sep { color: #D1D5DB; font-weight: 400; }
    .kv-urdu { font-family: 'Noto Naskh Arabic', 'Segoe UI', Tahoma, sans-serif; font-size: 13px; font-weight: 600; color: #7E153A; text-transform: none; letter-spacing: 0; line-height: 1.75; }
    .kv-val { display: block; font-size: 13px; font-weight: 800; color: #111827; margin-top: 2px; word-break: break-word; }
    .style-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 10px; }
    .style-card { border: 1px solid #E5E7EB; border-radius: 10px; overflow: hidden; background: #FFFFFF; page-break-inside: avoid; }
    .style-card img { width: 100%; height: 96px; object-fit: cover; object-position: top center; display: block; background: #F3F4F6; border-bottom: 1px solid #F3F4F6; }
    .style-card-body { padding: 7px 9px; }
    .style-card-label { display: block; font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.35px; color: #6B7280; }
    .style-card-val { display: block; font-size: 12px; font-weight: 800; color: #111827; margin-top: 1px; line-height: 1.3; }
    .suit-block { border: 1.5px solid #E5E7EB; border-radius: 14px; padding: 14px 16px; margin-top: 18px; page-break-inside: avoid; }
    .suit-banner { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 6px; border-bottom: 2px solid #7E153A; padding-bottom: 8px; margin-bottom: 6px; }
    .suit-num { display: inline-block; background: #7E153A; color: #FFFFFF; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; padding: 2px 8px; border-radius: 999px; margin-right: 8px; }
    .suit-title { font-size: 14px; font-weight: 900; color: #111827; }
    .suit-meta { font-size: 11px; font-weight: 600; color: #4B5563; }
    .notes { background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 10px; padding: 10px 12px; font-size: 12px; color: #78350F; }
    .photos { display: flex; flex-wrap: wrap; gap: 10px; }
    .photos img { width: 120px; height: 155px; object-fit: cover; border-radius: 8px; border: 1px solid #E5E7EB; }
    .price-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    .price-table td { padding: 7px 4px; border-bottom: 1px solid #F3F4F6; }
    .price-table .num { text-align: right; font-family: monospace; font-weight: 700; }
    .price-table .total-row td { border-top: 2px solid #E5E7EB; border-bottom: none; padding-top: 10px; font-size: 14px; font-weight: 900; color: #7E153A; }
    .muted { font-size: 12px; color: #6B7280; }
    .footer { margin-top: 28px; border-top: 1px dashed #D1D5DB; padding-top: 12px; font-size: 11px; color: #6B7280; display: flex; justify-content: space-between; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Sui Dhagaa</div>
      <div class="sub">${options.role === 'tailor' ? 'Workshop Tailoring Blueprint & Spec Sheet' : 'Bespoke Tailoring Order Sheet'}</div>
    </div>
    <div class="order-meta">
      <div class="order-num">${esc(orderNumber)}</div>
      <div>
        <span class="badge">${esc(String(order.status || '').replace(/_/g, ' '))}</span>
        ${isInHouse ? '<span class="badge stock-badge">In-House Stock</span>' : ''}
      </div>
      <div class="sub">Placed: ${order.createdAt ? esc(new Date(order.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })) : 'Recent'}</div>
    </div>
  </div>

  <div class="summary-grid">
    <div class="box">
      <div class="box-label">Garment & Fabric</div>
      <div class="box-val">${visibleSuits && visibleSuits.length > 0 ? (visibleSuits.length === 1 ? esc(visibleSuits[0].title) : `Multi-Suit Order (${visibleSuits.length} Suits)`) : esc(product.name || formatGarmentDisplay(style.garmentSubtype, order.garmentType, style.gender))}</div>
      <div class="box-sub">
        ${
          visibleSuits && visibleSuits.length > 0
            ? visibleSuits.map((s) => esc(s.title)).join(' · ')
            : `${product.brand ? `${esc(product.brand)} · ` : ''}${esc(formatGarmentDisplay(style.garmentSubtype, order.garmentType, style.gender))}${formatStitchingTierDisplay(style.stitchingTier, style.serviceType) ? ` · ${esc(formatStitchingTierDisplay(style.stitchingTier, style.serviceType))}` : ''}`
        }
      </div>
    </div>
    <div class="box">
      <div class="box-label">${includeCustomer ? 'Customer & Delivery' : 'Customer & Workshop'}</div>
      <div class="box-val">${esc(customerName)}</div>
      <div class="box-sub">
        ${includeCustomer && (order.customer?.phone || address.phone) ? `Phone: ${esc(order.customer?.phone || address.phone)}<br/>` : ''}
        ${includeCustomer && addressLine ? `${esc(addressLine)}<br/>` : ''}
        ${order.assignedUnit?.name ? `Unit: ${esc(order.assignedUnit.name)} · ` : ''}Tailor: ${esc(tailorName)}
      </div>
    </div>
  </div>

  ${allSuitsBodyHtml}

  ${billingHtml}

  <div class="footer">
    <span>Generated for ${esc(options.role.replace('_', ' ').toUpperCase())}</span>
    <span>Sui Dhagaa Digital Atelier</span>
  </div>

  <script>
    window.addEventListener('load', function () {
      var imgs = Array.prototype.slice.call(document.images || []);
      var waitImgs = imgs.map(function (img) {
        if (img.complete) return Promise.resolve();
        return new Promise(function (resolve) {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
      });
      var timeout = new Promise(function (resolve) { setTimeout(resolve, 1500); });
      Promise.race([Promise.all(waitImgs), timeout]).then(function () {
        setTimeout(function () { window.print(); }, 200);
      });
    });
  </script>
</body>
</html>`;

  return printHtmlDocument(html);
}
