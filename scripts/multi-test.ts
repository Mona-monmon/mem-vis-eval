import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const runs = parseInt(process.argv[2] || '1', 10);
const reportsDir = 'test-reports-multiple';

if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

for (let i = 1; i <= runs; i++) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const runDir = path.join(reportsDir, `run-${i}-${timestamp}`);
  
  console.log(`\n🧪 Running test ${i}/${runs}...\n`);
  
  process.env.PLAYWRIGHT_HTML_REPORT = runDir;
  process.env.PLAYWRIGHT_JSON_REPORT = path.join(runDir, 'report.json');
  
  try {
    execSync('playwright test', { stdio: 'inherit' });
  } catch (error) {
    // Continue even if tests fail - we still want the report
    console.log(`\n⚠️  Test run ${i} had failures, but continuing...\n`);
  }
}

console.log(`\n✅ All ${runs} test runs completed!\n`);
console.log(`📁 Reports saved to: ${reportsDir}\n`);
