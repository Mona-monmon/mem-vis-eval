// scripts/multi-test.ts

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const runs = parseInt(process.argv[2] || '1', 10);
const reportsDir = 'test-reports-multiple';

if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

console.log(`\n${'='.repeat(70)}`);
console.log(`🧪 USABILITY TESTING - ${runs} MEASUREMENT RUN(S) (+ 2 WARMUP)`);
console.log(`${'='.repeat(70)}\n`);

// ============================================================
// WARMUP RUNS (Results discarded)
// ============================================================

console.log(`🔥 WARMUP PHASE (2 runs - results will be DISCARDED)\n`);

for (let warmup = 1; warmup <= 2; warmup++) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const runDir = path.join(reportsDir, `warmup-${warmup}-${timestamp}`);
  
  console.log(`   🔥 Warmup run ${warmup}/2`);
  console.log(`      Output: ${runDir}\n`);
  
  process.env.PLAYWRIGHT_JSON_REPORT = path.join(runDir, 'report.json');
  
  try {
    execSync('playwright test', { stdio: 'inherit' });
  } catch (error) {
    console.log(`\n   ⚠️  Warmup run ${warmup} had failures (continuing anyway)\n`);
  }
}

console.log(`\n✅ Warmup complete. Results discarded.\n`);
console.log(`${'='.repeat(70)}\n`);

// ============================================================
// MEASUREMENT RUNS (Results recorded)
// ============================================================

console.log(`📊 MEASUREMENT PHASE (${runs} run(s) - results RECORDED)\n`);

for (let i = 1; i <= runs; i++) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const runDir = path.join(reportsDir, `run-${i}-${timestamp}`);
  
  console.log(`   📊 Measurement run ${i}/${runs}`);
  console.log(`      Output: ${runDir}\n`);
  
  process.env.PLAYWRIGHT_JSON_REPORT = path.join(runDir, 'report.json');
  
  try {
    execSync('playwright test', { stdio: 'inherit' });
  } catch (error) {
    console.log(`\n   ⚠️  Test run ${i} had failures (continuing anyway)\n`);
  }
}

console.log(`\n${'='.repeat(70)}`);
console.log(`✅ All ${runs} measurement run(s) completed!`);
console.log(`${'='.repeat(70)}\n`);
console.log(`📁 Reports saved to: ${reportsDir}\n`);
console.log(`📊 File naming:`);
console.log(`   - warmup-1-*   (discarded)`);
console.log(`   - warmup-2-*   (discarded)`);
console.log(`   - run-1-*      (recorded)`);
console.log(`   - run-2-*      (recorded)`);
console.log(`   - ...etc\n`);
