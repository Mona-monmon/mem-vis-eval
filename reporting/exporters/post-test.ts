import { enhanceHTMLReport } from './html-enhancer';
import { exportReportToPDF } from './pdf-exporter';

async function main() {
  console.log('\n📊 Processing test reports...\n');
  
  // Step 1: Enhance HTML report
  console.log('1️⃣ Enhancing HTML report...');
  enhanceHTMLReport();
  
  // Step 2: Export to PDF
  console.log('\n2️⃣ Exporting to PDF...');
  await exportReportToPDF();
  
  console.log('\n✅ Report processing complete!\n');
  console.log('📁 Generated Files:');
  console.log('   - playwright-report/index.html (Enhanced)');
  console.log('   - reporting/outputs/pdf/usability-report-*.pdf');
  console.log('   - reporting/outputs/json/*.json (Metrics data)');
  console.log('   - reporting/outputs/json/*.csv (Metrics CSV)\n');
}

main().catch((error) => {
  console.error('❌ Report processing failed:', error);
  process.exit(1);
});
