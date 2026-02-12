import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';

export async function exportReportToPDF(
  htmlPath: string = 'playwright-report/index.html',
  outputDir: string = 'reporting/outputs/pdf'
) {
  if (!fs.existsSync(htmlPath)) {
    console.error('❌ HTML report not found:', htmlPath);
    return;
  }

  // Ensure output directory exists
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const outputPath = path.join(outputDir, `usability-report-${timestamp}.pdf`);

  console.log('📄 Generating PDF report...');

  // ✅ Add --no-sandbox for Linux compatibility
  const browser = await puppeteer.launch({ 
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--disable-gpu'
    ]
  });
  
  const page = await browser.newPage();

  // Load the HTML report
  const fileUrl = `file://${path.resolve(htmlPath)}`;
  await page.goto(fileUrl, { waitUntil: 'networkidle0' });

  // Inject custom styles for PDF
  await page.addStyleTag({
    content: `
      @media print {
        body { font-size: 12pt; }
        h1 { page-break-before: always; }
        .test-case { page-break-inside: avoid; }
      }
    `,
  });

  // Generate PDF
  await page.pdf({
    path: outputPath,
    format: 'A4',
    printBackground: true,
    margin: {
      top: '20mm',
      right: '15mm',
      bottom: '20mm',
      left: '15mm',
    },
  });

  await browser.close();

  console.log('✅ PDF report generated:', outputPath);
  return outputPath;
}

// CLI usage
if (require.main === module) {
  exportReportToPDF()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('❌ PDF generation failed:', error);
      process.exit(1);
    });
}
