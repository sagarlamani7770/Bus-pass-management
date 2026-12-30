import type { Application } from '../types/database';
import { formatDate, formatDateTime, formatSerialNumber, maskAadhaar } from './utils';

function escapeHtml(value: string | null | undefined): string {
  return (value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Opens the browser print dialog for an individual application & delivery receipt
 * using a hidden iframe so it prints cleanly without background UI or popup blockers.
 */
export function printApplicationReceipt(app: Application): void {
  const serial = formatSerialNumber(app.serial_number);
  const printedAt = formatDateTime(new Date().toISOString());

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Bus Pass Receipt - ${escapeHtml(app.application_number)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "Segoe UI", Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      padding: 24px;
      line-height: 1.45;
    }
    .receipt {
      max-width: 720px;
      margin: 0 auto;
      border: 2px solid #0f2942;
      border-radius: 10px;
      overflow: hidden;
    }
    .header {
      background: #0f2942;
      color: #ffffff;
      padding: 18px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .header h1 { font-size: 18px; font-weight: 700; letter-spacing: 0.2px; }
    .header p { font-size: 12px; color: #cbd5e1; margin-top: 2px; }
    .badge-box { text-align: right; }
    .serial {
      display: inline-block;
      background: #ffffff;
      color: #0f2942;
      font-weight: 700;
      font-size: 13px;
      padding: 4px 10px;
      border-radius: 6px;
      font-family: monospace;
    }
    .app-id {
      font-family: monospace;
      font-size: 12px;
      color: #e2e8f0;
      margin-top: 4px;
    }
    .section {
      padding: 18px 24px;
      border-bottom: 1px solid #e2e8f0;
    }
    .section:last-child { border-bottom: none; }
    .section-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #475569;
      margin-bottom: 12px;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px 20px;
    }
    .field-label {
      font-size: 11px;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }
    .field-value {
      font-size: 14px;
      font-weight: 600;
      color: #0f172a;
      margin-top: 2px;
    }
    .mono { font-family: monospace; }
    .full-width { grid-column: 1 / -1; }
    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 32px;
      margin-top: 28px;
    }
    .sig-box {
      border-top: 1px dashed #94a3b8;
      padding-top: 8px;
      font-size: 12px;
      color: #475569;
    }
    .footer {
      background: #f8fafc;
      padding: 10px 24px;
      font-size: 11px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      body { padding: 0; }
      .receipt { border-width: 1.5px; }
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="header">
      <div>
        <h1>Bus Pass Management System</h1>
        <p>Computer Centre — Application &amp; Delivery Receipt</p>
      </div>
      <div class="badge-box">
        <div class="serial">S.No: ${escapeHtml(serial)}</div>
        <div class="app-id">${escapeHtml(app.application_number)}</div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Student &amp; Pass Details</div>
      <div class="grid">
        <div>
          <div class="field-label">Student Name</div>
          <div class="field-value">${escapeHtml(app.student_name)}</div>
        </div>
        <div>
          <div class="field-label">Current Status</div>
          <div class="field-value">${escapeHtml(app.status)}</div>
        </div>
        <div>
          <div class="field-label">Mobile Number</div>
          <div class="field-value mono">${escapeHtml(app.phone_number)}</div>
        </div>
        <div>
          <div class="field-label">Aadhaar (Masked)</div>
          <div class="field-value mono">${escapeHtml(maskAadhaar(app.aadhaar_last_four))}</div>
        </div>
        <div>
          <div class="field-label">College / School</div>
          <div class="field-value">${escapeHtml(app.college_name)}</div>
        </div>
        <div>
          <div class="field-label">Bus Route</div>
          <div class="field-value">${escapeHtml(app.bus_route)}</div>
        </div>
        <div>
          <div class="field-label">Application Date</div>
          <div class="field-value">${escapeHtml(formatDate(app.application_date))}</div>
        </div>
        <div>
          <div class="field-label">Delivered At</div>
          <div class="field-value">${escapeHtml(app.delivered_at ? formatDateTime(app.delivered_at) : 'Not yet delivered')}</div>
        </div>
        ${
          app.remarks
            ? `<div class="full-width">
                 <div class="field-label">Remarks</div>
                 <div class="field-value">${escapeHtml(app.remarks)}</div>
               </div>`
            : ''
        }
      </div>
    </div>

    <div class="section">
      <div class="section-title">Counter Handling &amp; Delivery</div>
      <div class="grid">
        <div>
          <div class="field-label">Received By (Name)</div>
          <div class="field-value">${escapeHtml(app.received_by || '—')}</div>
        </div>
        <div>
          <div class="field-label">Delivered To (Name)</div>
          <div class="field-value">${escapeHtml(app.delivered_to || '—')}</div>
        </div>
      </div>

      <div class="signatures">
        <div class="sig-box">
          Received By Signature (${escapeHtml(app.received_by || 'Staff')})
        </div>
        <div class="sig-box">
          Delivered To / Recipient Signature (${escapeHtml(app.delivered_to || 'Student')})
        </div>
      </div>
    </div>

    <div class="footer">
      <span>Printed on ${escapeHtml(printedAt)}</span>
      <span>BusPass Centre Portal</span>
    </div>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  setTimeout(triggerPrint, 150);
}
