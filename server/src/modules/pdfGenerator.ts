import PDFDocument from 'pdfkit';

function createPdfBuffer(builder: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));
      builder(doc);
      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

export class PdfGenerator {
  /**
   * Real Tax Invoice PDF
   */
  static async generateInvoicePdf(invoice: any, client: any, isUnconfirmed = true): Promise<Buffer> {
    return createPdfBuffer((doc) => {
      // Header
      doc.fontSize(18).font('Helvetica-Bold').text('SONALI ENTERPRISES', { align: 'left' });
      doc.fontSize(9).font('Helvetica').text('Industrial Manpower & Technical Staffing Solutions', { align: 'left' });
      doc.text('Gat No. 1323, Yashwant Colony, Morewasti, Chikhali, Pune - 411062, Maharashtra');
      doc.text('GSTIN: 27GFYPS8107D1ZR | PAN: GFYPS8107D');
      doc.moveDown(0.5);

      // Title
      doc.fontSize(13).font('Helvetica-Bold').text('TAX INVOICE', { align: 'center' });
      if (isUnconfirmed) {
        doc.fontSize(8).font('Helvetica-Bold').fillColor('red').text('DRAFT - statutory formats pending CA confirmation', { align: 'center' });
        doc.fillColor('black');
      }
      doc.moveDown(0.5);

      // Invoice Details Block
      const y = doc.y;
      doc.fontSize(9).font('Helvetica-Bold').text(`Invoice No: ${invoice.invoiceNo}`, 40, y);
      doc.font('Helvetica').text(`Date: ${invoice.date instanceof Date ? invoice.date.toISOString().split('T')[0] : String(invoice.date).split('T')[0]}`);
      doc.text(`Due Date: ${invoice.dueDate instanceof Date ? invoice.dueDate.toISOString().split('T')[0] : String(invoice.dueDate).split('T')[0]}`);
      doc.text(`Status: ${invoice.status}`);

      doc.font('Helvetica-Bold').text('Billed To:', 320, y);
      doc.font('Helvetica').text(client.name, 320);
      doc.text(`GSTIN: ${client.gstin || 'Unregistered'}`);
      doc.text(`Address: ${client.billingAddress || 'Pune, Maharashtra'}`);
      doc.moveDown(1.5);

      // Table Header
      const tableY = doc.y + 10;
      doc.rect(40, tableY, 515, 20).fill('#f1f5f9');
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9);
      doc.text('Item Description', 50, tableY + 5);
      doc.text('SAC', 280, tableY + 5);
      doc.text('Qty', 350, tableY + 5);
      doc.text('Rate (INR)', 410, tableY + 5);
      doc.text('Amount (INR)', 480, tableY + 5);

      let currentY = tableY + 25;
      doc.font('Helvetica').fontSize(8);

      const items = invoice.lineItems?.length ? invoice.lineItems : [
        {
          description: invoice.description || `Industrial Manpower Supply for ${invoice.month || 'Month'}`,
          sacCode: '998519',
          quantity: invoice.workerCount || 1,
          rate: invoice.ratePerDay || 75000,
          amount: invoice.subtotal,
        },
      ];

      for (const item of items) {
        doc.text(String(item.description).slice(0, 45), 50, currentY);
        doc.text(String(item.sacCode || '998519'), 280, currentY);
        doc.text(String(item.quantity || 1), 350, currentY);
        doc.text((Math.round(Number(item.rate || 0) / 100)).toLocaleString('en-IN'), 410, currentY);
        doc.text((Math.round(Number(item.amount || 0) / 100)).toLocaleString('en-IN'), 480, currentY);
        currentY += 18;
      }

      doc.moveDown(2);
      const totalY = Math.max(currentY + 15, doc.y);
      doc.rect(340, totalY, 215, 80).stroke('#cbd5e1');

      doc.font('Helvetica').fontSize(9);
      doc.text('Subtotal:', 350, totalY + 8);
      doc.text(`Rs. ${(Math.round(invoice.subtotal / 100)).toLocaleString('en-IN')}`, 460, totalY + 8);

      doc.text('CGST (9%):', 350, totalY + 24);
      doc.text(`Rs. ${(Math.round(invoice.cgst / 100)).toLocaleString('en-IN')}`, 460, totalY + 24);

      doc.text('SGST (9%):', 350, totalY + 40);
      doc.text(`Rs. ${(Math.round(invoice.sgst / 100)).toLocaleString('en-IN')}`, 460, totalY + 40);

      doc.font('Helvetica-Bold');
      doc.text('Grand Total:', 350, totalY + 58);
      doc.text(`Rs. ${(Math.round(invoice.total / 100)).toLocaleString('en-IN')}`, 460, totalY + 58);

      doc.y = totalY + 100;
      doc.fontSize(8).font('Helvetica').fillColor('#64748b');
      doc.text('Payment Mode: NEFT / RTGS to Bank of Maharashtra A/C: 60199201928, IFSC: MAHB0000123');
      doc.text('This is a system-generated computer invoice backed by authenticated attendance muster.');
    });
  }

  /**
   * Worker Billing Annexure PDF
   */
  static async generateAnnexurePdf(invoices: any[], clientName: string, month: string, isUnconfirmed = true): Promise<Buffer> {
    return createPdfBuffer((doc) => {
      doc.fontSize(16).font('Helvetica-Bold').text('WORKER BILLING ANNEXURE', { align: 'center' });
      doc.fontSize(9).font('Helvetica').text(`Client: ${clientName} | Billing Month: ${month}`, { align: 'center' });
      if (isUnconfirmed) {
        doc.fontSize(8).font('Helvetica-Bold').fillColor('red').text('DRAFT - statutory formats pending CA confirmation', { align: 'center' });
        doc.fillColor('black');
      }
      doc.moveDown(1);

      const tableY = doc.y;
      doc.rect(40, tableY, 515, 18).fill('#f1f5f9');
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(8);
      doc.text('Worker Code', 45, tableY + 5);
      doc.text('Worker Name', 110, tableY + 5);
      doc.text('Skill', 230, tableY + 5);
      doc.text('Days', 330, tableY + 5);
      doc.text('OT (h)', 370, tableY + 5);
      doc.text('Rate/Day', 420, tableY + 5);
      doc.text('Total (INR)', 480, tableY + 5);

      let currentY = tableY + 22;
      doc.font('Helvetica').fontSize(8);

      let totalDays = 0;
      let totalOt = 0;
      let grandTotal = 0;

      for (const inv of invoices) {
        const annex = (inv.annexureData as any[]) || [];
        for (const a of annex) {
          const days = Number(a.daysWorked || a.days || 0);
          const ot = Number(a.otHours || 0);
          const rate = Number(a.ratePerDay || a.baseRate || 0);
          const amt = Number(a.totalAmount || a.lineTotal || (days * rate));

          totalDays += days;
          totalOt += ot;
          grandTotal += amt;

          doc.text(String(a.workerCode || '').slice(0, 10), 45, currentY);
          doc.text(String(a.workerName || '').slice(0, 20), 110, currentY);
          doc.text(String(a.skillCategory || a.trade || '').slice(0, 15), 230, currentY);
          doc.text(String(days), 330, currentY);
          doc.text(String(ot), 370, currentY);
          doc.text((Math.round(rate / 100)).toLocaleString('en-IN'), 420, currentY);
          doc.text((Math.round(amt / 100)).toLocaleString('en-IN'), 480, currentY);

          currentY += 15;
          if (currentY > 750) {
            doc.addPage();
            currentY = 40;
          }
        }
      }

      doc.moveDown(1);
      doc.font('Helvetica-Bold').fontSize(9);
      doc.text(`Total Man-Days: ${totalDays.toFixed(1)} | Total Overtime: ${totalOt} hrs | Billed Total: Rs. ${(Math.round(grandTotal / 100)).toLocaleString('en-IN')}`, 45, currentY + 10);
    });
  }

  /**
   * Neutral Attendance Register PDF (Formerly Form D)
   */
  static async generateAttendanceRegisterPdf(certifiedMuster: any[], client: any, month: string, isUnconfirmed = true): Promise<Buffer> {
    return createPdfBuffer((doc) => {
      doc.fontSize(16).font('Helvetica-Bold').text('ATTENDANCE REGISTER', { align: 'center' });
      doc.fontSize(9).font('Helvetica').text(`Establishment: Sonali Enterprises | Client Site: ${client.name} | Month: ${month}`, { align: 'center' });
      if (isUnconfirmed) {
        doc.fontSize(8).font('Helvetica-Bold').fillColor('red').text('DRAFT - statutory formats pending CA confirmation', { align: 'center' });
        doc.fillColor('black');
      }
      doc.moveDown(1);

      const tableY = doc.y;
      doc.rect(40, tableY, 515, 18).fill('#f1f5f9');
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(8);
      doc.text('Site / Unit', 45, tableY + 5);
      doc.text('Worker ID', 180, tableY + 5);
      doc.text('Certified Days', 320, tableY + 5);
      doc.text('Approved Overtime (Hours)', 410, tableY + 5);

      let currentY = tableY + 22;
      doc.font('Helvetica').fontSize(8);

      for (const m of certifiedMuster) {
        const siteName = client.sites?.find((s: any) => s.id === m.siteId)?.name || 'Plant Site';
        doc.text(siteName.slice(0, 24), 45, currentY);
        doc.text(String(m.workerId).slice(0, 18), 180, currentY);
        doc.text(String(m.certifiedDays), 320, currentY);
        doc.text(String(m.overtimeHours || 0), 410, currentY);
        currentY += 15;
      }
    });
  }

  /**
   * Neutral Wage Register PDF (Formerly Form B)
   */
  static async generateWageRegisterPdf(payrollLines: any[], clientName: string, month: string, isUnconfirmed = true): Promise<Buffer> {
    return createPdfBuffer((doc) => {
      doc.fontSize(16).font('Helvetica-Bold').text('WAGE REGISTER', { align: 'center' });
      doc.fontSize(9).font('Helvetica').text(`Contractor: Sonali Enterprises | Client: ${clientName} | Wage Month: ${month}`, { align: 'center' });
      if (isUnconfirmed) {
        doc.fontSize(8).font('Helvetica-Bold').fillColor('red').text('DRAFT - statutory formats pending CA confirmation', { align: 'center' });
        doc.fillColor('black');
      }
      doc.moveDown(1);

      const tableY = doc.y;
      doc.rect(40, tableY, 515, 18).fill('#f1f5f9');
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(7);
      doc.text('Code', 45, tableY + 5);
      doc.text('Name', 85, tableY + 5);
      doc.text('Days', 165, tableY + 5);
      doc.text('Gross', 195, tableY + 5);
      doc.text('PF', 245, tableY + 5);
      doc.text('ESI', 285, tableY + 5);
      doc.text('PT', 325, tableY + 5);
      doc.text('Net Pay', 355, tableY + 5);
      doc.text('Emp PF', 405, tableY + 5);
      doc.text('Emp ESI', 445, tableY + 5);
      doc.text('CTC', 495, tableY + 5);

      let currentY = tableY + 22;
      doc.font('Helvetica').fontSize(7);

      for (const l of payrollLines) {
        doc.text(String(l.worker?.workerId || '').slice(0, 8), 45, currentY);
        doc.text(String(l.worker?.name || 'Worker').slice(0, 14), 85, currentY);
        doc.text(String(l.daysWorked), 165, currentY);
        doc.text(String(Math.round(l.grossPay / 100)), 195, currentY);
        doc.text(String(Math.round(l.pfDeduction / 100)), 245, currentY);
        doc.text(String(Math.round(l.esiDeduction / 100)), 285, currentY);
        doc.text(String(Math.round(l.ptDeduction / 100)), 325, currentY);
        doc.text(String(Math.round(l.netPay / 100)), 355, currentY);
        doc.text(String(Math.round((l.employerPf || 0) / 100)), 405, currentY);
        doc.text(String(Math.round((l.employerEsi || 0) / 100)), 445, currentY);
        doc.text(String(Math.round((l.employerCost || 0) / 100)), 495, currentY);
        currentY += 14;
      }
    });
  }

  /**
   * Individual Worker Payslip PDF
   */
  static async generateWorkerPayslipPdf(line: any, month: string, isUnconfirmed = true): Promise<Buffer> {
    return createPdfBuffer((doc) => {
      doc.fontSize(16).font('Helvetica-Bold').text('SONALI ENTERPRISES', { align: 'center' });
      doc.fontSize(9).font('Helvetica').text('SALARY PAYSLIP / WAGE EARNING STATEMENT', { align: 'center' });
      doc.fontSize(8).text(`Salary Month: ${month}`, { align: 'center' });
      if (isUnconfirmed) {
        doc.fontSize(8).font('Helvetica-Bold').fillColor('red').text('DRAFT - statutory formats pending CA confirmation', { align: 'center' });
        doc.fillColor('black');
      }
      doc.moveDown(1);

      // Worker Box
      doc.rect(40, doc.y, 515, 55).stroke('#cbd5e1');
      const boxY = doc.y + 8;
      doc.fontSize(9).font('Helvetica-Bold');
      doc.text(`Employee Name: ${line.worker?.name || 'Worker'}`, 50, boxY);
      doc.font('Helvetica');
      doc.text(`Worker ID: ${line.worker?.workerId || 'EMP-000'}`, 50, boxY + 15);
      doc.text(`Skill Category: ${line.worker?.skillCategory || 'General'}`, 50, boxY + 30);

      doc.font('Helvetica-Bold');
      doc.text(`Days Worked: ${line.daysWorked}`, 320, boxY);
      doc.font('Helvetica');
      doc.text(`Overtime Hours: ${line.otHours || 0} hrs`, 320, boxY + 15);
      doc.text(`Payment Mode: NEFT Bank Disbursement`, 320, boxY + 30);

      doc.y = boxY + 55;
      doc.moveDown(1);

      // Earnings & Deductions
      const startY = doc.y;
      doc.rect(40, startY, 250, 20).fill('#f1f5f9');
      doc.rect(305, startY, 250, 20).fill('#f1f5f9');

      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9);
      doc.text('Earnings', 50, startY + 5);
      doc.text('Amount (INR)', 210, startY + 5);
      doc.text('Deductions', 315, startY + 5);
      doc.text('Amount (INR)', 470, startY + 5);

      doc.font('Helvetica').fontSize(9);
      let rowY = startY + 28;

      doc.text('Basic Wages', 50, rowY);
      doc.text(`Rs. ${(Math.round(line.grossPay / 100)).toLocaleString('en-IN')}`, 210, rowY);

      doc.text('Provident Fund (PF)', 315, rowY);
      doc.text(`Rs. ${(Math.round(line.pfDeduction / 100)).toLocaleString('en-IN')}`, 470, rowY);

      rowY += 18;
      doc.text('Overtime Wages', 50, rowY);
      doc.text(`Rs. ${(Math.round((line.otPay || 0) / 100)).toLocaleString('en-IN')}`, 210, rowY);

      doc.text('ESIC Deduction', 315, rowY);
      doc.text(`Rs. ${(Math.round(line.esiDeduction / 100)).toLocaleString('en-IN')}`, 470, rowY);

      rowY += 18;
      doc.text('Professional Tax (PT)', 315, rowY);
      doc.text(`Rs. ${(Math.round(line.ptDeduction / 100)).toLocaleString('en-IN')}`, 470, rowY);

      rowY += 18;
      doc.text('Salary Advance Recovery', 315, rowY);
      doc.text(`Rs. ${(Math.round(line.advanceDeduction / 100)).toLocaleString('en-IN')}`, 470, rowY);

      rowY += 30;
      doc.rect(40, rowY, 515, 30).fill('#e2e8f0');
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(11);
      doc.text('NET TAKE-HOME PAY:', 50, rowY + 9);
      doc.text(`Rs. ${(Math.round(line.netPay / 100)).toLocaleString('en-IN')}`, 400, rowY + 9);
    });
  }

  static async generatePaymentProofPdf(payment: {
    workerName: string;
    workerCode: string;
    month: string;
    amountPaise: number;
    transactionDate: Date;
    transactionReference: string;
    narration?: string | null;
  }): Promise<Buffer> {
    return createPdfBuffer((doc) => {
      doc.fontSize(16).font('Helvetica-Bold').fillColor('#0f5132').text('SONALI ENTERPRISES', { align: 'center' });
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#0f172a').text('SALARY PAYMENT CONFIRMATION', { align: 'center' });
      doc.moveDown(1);
      doc.roundedRect(48, doc.y, 500, 190, 12).fillAndStroke('#f0fdf4', '#86efac');
      const top = doc.y + 18;
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(10).text('Verified transaction extract', 68, top);
      doc.font('Helvetica').fontSize(9);
      const rows = [
        ['Worker', `${payment.workerName} (${payment.workerCode})`],
        ['Salary month', payment.month],
        ['Amount credited', `Rs. ${(payment.amountPaise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`],
        ['Transaction date', payment.transactionDate.toLocaleDateString('en-IN')],
        ['UTR / reference', payment.transactionReference],
        ['Bank narration', payment.narration || 'Salary payment'],
      ];
      let rowY = top + 28;
      for (const [label, value] of rows) {
        doc.font('Helvetica-Bold').text(label, 68, rowY);
        doc.font('Helvetica').text(value, 210, rowY, { width: 310 });
        rowY += 24;
      }
      doc.fillColor('#475569').fontSize(8).text('This proof contains only the matched salary transaction. It does not include any other bank-statement entries.', 68, top + 165, { width: 450 });
    });
  }
}
