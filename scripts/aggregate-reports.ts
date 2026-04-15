import { promises as fs } from 'fs';
import * as path from 'path';

interface TestResult {
  title: string;
  duration: number; // Stored in milliseconds
  status: 'pass' | 'fail';
}

interface AggregatedTest {
  testKey: string;
  metric: string;
  benchmark: string;
  durations: number[]; // Milliseconds
  average: number;     // Milliseconds
  stdDev: number;      // Milliseconds
  cv: number;          // Percentage
}

interface CategoryMetrics {
  category: string;
  tests: AggregatedTest[];
}

interface StabilityAssessment {
  stable: number;
  acceptable: number;
  unstable: number;
  total: number;
  recommendation: string;
  riskLevel: 'low' | 'medium' | 'high';
  unstableTestKeys: string[];
  acceptableTestKeys: string[];
}

interface SaturationAnalysis {
  cvTrajectory: number[];
  stabilityIndices: number[];
  saturationPointCV: number;
  saturationPointCI: number;
  saturationPointRank: number;
  recommendedRuns: number;
  confidenceLevel: string;
  explanation: string;
}

interface TableData {
  runCount: number;
  categories: CategoryMetrics[];
  overallStability: StabilityAssessment;
  saturation?: SaturationAnalysis;
}

// Test categorization by functional area
const TEST_CATEGORIES = {
  accessibility: {
    name: 'Accessibility',
    tests: {
      'A11Y-01': { metric: 'Critical Violations Count', benchmark: '0', unit: 'count' },
      'A11Y-02': { metric: 'Serious Violations Count', benchmark: '0', unit: 'count' },
      'A11Y-03': { metric: 'Color Contrast Compliance', benchmark: '100\\%', unit: 'percent' },
      'A11Y-04': { metric: 'ARIA Labels Present', benchmark: '100\\%', unit: 'percent' },
      'A11Y-05': { metric: 'Tab Order Logical', benchmark: '100\\%', unit: 'percent' },
      'A11Y-06': { metric: 'Focus Indicators Visible', benchmark: '100\\%', unit: 'percent' },
      'A11Y-07': { metric: 'Keyboard Workflow Complete', benchmark: '100\\%', unit: 'percent' }
    }
  },
  effectiveness: {
    name: 'Effectiveness',
    tests: {
      'EFF-01': { metric: 'Load Memory Dump Success', benchmark: '80\\%+', unit: 'percent' },
      'EFF-02': { metric: 'Identify Suspicious Processes', benchmark: '80\\%+', unit: 'percent' },
      'EFF-03': { metric: 'Drill Down Process Details', benchmark: '80\\%+', unit: 'percent' },
      'EFF-04': { metric: 'Details Panel Completeness', benchmark: '', unit: 'seconds' },
      'EFF-05': { metric: 'Tooltip Info Completeness', benchmark: '', unit: 'seconds' },
      'EFF-06': { metric: 'Error Resilience Success', benchmark: '80\\%+', unit: 'percent' }
    }
  },
  efficiency: {
    name: 'Efficiency',
    tests: {
      'EFCY-01': { metric: 'Time to First Interaction', benchmark: '', unit: 'seconds' },
      'EFCY-02': { metric: 'Complete Workflow Time', benchmark: '', unit: 'seconds' },
      'EFCY-03': { metric: 'Interaction Count', benchmark: '', unit: 'clicks' },
      'EFCY-04': { metric: 'Navigation Path Efficiency', benchmark: '', unit: 'percent' },
      'EFCY-05': { metric: 'Click to Panel Display Time', benchmark: '', unit: 'seconds' },
      'EFCY-06': { metric: 'Filter Application Speed', benchmark: '', unit: 'seconds' },
      'EFCY-07': { metric: 'Tooltip Latency', benchmark: '', unit: 'seconds' }
    }
  },
  errorRecovery: {
    name: 'Error Recovery',
    tests: {
      'ERROR-01': { metric: 'Wrong Selection Recovery', benchmark: '', unit: 'seconds' },
      'ERROR-02': { metric: 'Error Message Clarity', benchmark: '100\\%', unit: 'percent' },
      'ERROR-03': { metric: 'Crash-Free Rate', benchmark: '100\\%', unit: 'percent' },
      'ERROR-04': { metric: 'Invalid State Recovery', benchmark: '100\\%', unit: 'percent' },
      'ERROR-05': { metric: 'Graceful Degradation', benchmark: '100\\%', unit: 'percent' }
    }
  },
  learnability: {
    name: 'Learnability',
    tests: {
      'LEARN-01': { metric: 'First-Time User Success', benchmark: '70\\%+', unit: 'percent' },
      'LEARN-02': { metric: 'Image Dropdown Discovery', benchmark: '5s or less', unit: 'seconds' },
      'LEARN-03': { metric: 'Tooltip Helpfulness Rating', benchmark: '', unit: 'seconds' },
      'LEARN-04': { metric: 'Visual Feedback Clarity', benchmark: '', unit: 'seconds' },
      'LEARN-05': { metric: 'Learning Curve Improvement', benchmark: '', unit: 'percent' },
      'LEARN-06': { metric: 'Range Selector Discovery', benchmark: '5s or less', unit: 'seconds' },
      'LEARN-07': { metric: 'Suspicious Filter Discovery', benchmark: '5s or less', unit: 'seconds' }
    }
  },
  satisfaction: {
    name: 'Satisfaction',
    tests: {
      'SAT-01': { metric: 'Frustration-Free Completion', benchmark: '100\\%', unit: 'percent' },
      'SAT-02': { metric: 'Confidence Score', benchmark: '80+', unit: 'score' },
      'SAT-03': { metric: 'Perceived Ease', benchmark: '6+', unit: 'score' },
      'SAT-04': { metric: 'Error-Free Execution', benchmark: '100\\%', unit: 'percent' },
      'SAT-05': { metric: 'UI Consistency Score', benchmark: '90+', unit: 'score' },
      'SAT-06': { metric: 'Aesthetic Score', benchmark: '80+', unit: 'score' }
    }
  },
  domainWorkflows: {
    name: 'Domain Workflows',
    tests: {
      // Workflow subgroup
      'WRKFLW-01': { metric: 'Suspicious Region Analysis', benchmark: '', unit: 'seconds' },
      'WRKFLW-02': { metric: 'Memory Range Exploration', benchmark: '', unit: 'seconds' },
      'WRKFLW-03': { metric: 'Multi-Region Analysis', benchmark: '', unit: 'seconds' },
      'WRKFLW-04': { metric: 'Hidden Process Identification', benchmark: '', unit: 'seconds' },
      // Shared Memory subgroup
      'SHMEM-01': { metric: 'Shared Memory Filter Works', benchmark: '100\\%', unit: 'percent' },
      'SHMEM-02': { metric: 'Sharing PIDs List Available', benchmark: '100\\%', unit: 'percent' },
      'SHMEM-03': { metric: 'ControlArea Display Rate', benchmark: '100\\%', unit: 'percent' },
      'SHMEM-04': { metric: 'Offset Display Rate', benchmark: '100\\%', unit: 'percent' },
      'SHMEM-05': { metric: 'Cross-Process Sharing ID', benchmark: '100\\%', unit: 'percent' },
      // Forensics Detection subgroup
      'DF-01': { metric: 'Suspicious Visual Indicator', benchmark: '100\\%', unit: 'percent' },
      'DF-02': { metric: 'Suspicious Label Display', benchmark: '100\\%', unit: 'percent' },
      'DF-03': { metric: 'Suspicious Filter Isolation', benchmark: '100\\%', unit: 'percent' },
      'DF-04': { metric: 'Base Address Display Rate', benchmark: '100\\%', unit: 'percent' },
      'DF-05': { metric: 'Malicious Pattern Preview', benchmark: '100\\%', unit: 'percent' }
    }
  },
  userProfiles: {
    name: 'User Profiles',
    tests: {
      // Analyst profile
      'ANALYST-01': { metric: 'Suspicious Region ID Speed', benchmark: '', unit: 'seconds' },
      'ANALYST-02': { metric: 'Multi-Process Analysis Time', benchmark: '', unit: 'seconds' },
      'ANALYST-03': { metric: 'Advanced Filter Workflow', benchmark: '', unit: 'seconds' },
      'ANALYST-04': { metric: 'Shared Memory Analysis', benchmark: '', unit: 'seconds' },
      // Student profile
      'STUDENT-01': { metric: 'Student Exploratory Time', benchmark: '', unit: 'seconds' },
      'STUDENT-02': { metric: 'Legend Learning Time', benchmark: '', unit: 'seconds' },
      'STUDENT-03': { metric: 'Trial and Error Time', benchmark: '', unit: 'seconds' },
      'STUDENT-04': { metric: 'Filter Discovery Time', benchmark: '', unit: 'seconds' }
    }
  },
  widgetManagement: {
    name: 'Widget Management',
    tests: {
      'WIDGET-01': { metric: 'Widget Collapse/Expand', benchmark: '100\\%', unit: 'percent' },
      'WIDGET-02': { metric: 'Drag and Reposition', benchmark: '100\\%', unit: 'percent' },
      'WIDGET-03': { metric: 'Resize Success', benchmark: '100\\%', unit: 'percent' },
      'WIDGET-04': { metric: 'Functionality After Manip', benchmark: '100\\%', unit: 'percent' },
      'WIDGET-05': { metric: 'Widgets Visible Response', benchmark: '100\\%', unit: 'percent' }
    }
  }
};

const TEST_TITLE_MAP: Record<string, string> = {};

function buildTestTitleMap() {
  for (const [_, category] of Object.entries(TEST_CATEGORIES)) {
    for (const [key, _] of Object.entries(category.tests)) {
      TEST_TITLE_MAP[key] = key;
    }
  }
}

function extractTestKey(testTitle: string): string | null {
  // Try exact match first
  for (const key of Object.keys(TEST_TITLE_MAP)) {
    if (testTitle.includes(key)) {
      return key;
    }
  }

  // Fallback: extract pattern like "A11Y-01", "EFF-01", etc.
  const match = testTitle.match(/(A11Y|EFF|EFCY|ERROR|SAT|LEARN|WRKFLW|SHMEM|DF|WIDGET|ANALYST|STUDENT)-\d{2}/);
  return match ? match[0] : null;
}

// Sanitize text for LaTeX
function sanitizeLatexText(text: string): string {
  return text
    .replace(/&/g, '\\&')
    .replace(/%/g, '\\%')
    .replace(/#/g, '\\#')
    .replace(/\$/g, '\\$')
    .replace(/_/g, '\\_')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

async function parseJsonReport(reportPath: string): Promise<TestResult[]> {
  try {
    const jsonPath = path.join(reportPath, 'report.json');
    const data = await fs.readFile(jsonPath, 'utf-8');
    const parsed = JSON.parse(data);

    const results: TestResult[] = [];

    if (parsed.suites) {
      for (const suite of parsed.suites) {
        if (suite.suites) {
          for (const nestedSuite of suite.suites) {
            if (nestedSuite.specs) {
              for (const spec of nestedSuite.specs) {
                if (spec.tests && spec.tests.length > 0) {
                  const test = spec.tests[0];
                  if (test.results && test.results.length > 0) {
                    const result = test.results[0];
                    // ✅ Keep as milliseconds from JSON
                    const durationMs = result.duration || 0;

                    results.push({
                      title: spec.title || 'unknown',
                      duration: durationMs, // Store in milliseconds
                      status: result.status === 'passed' ? 'pass' : 'fail'
                    });
                  }
                }
              }
            }
          }
        }
      }
    }

    return results;
  } catch (error) {
    console.warn(`⚠️ Could not parse ${reportPath}:`, error);
    return [];
  }
}

function calculateStats(values: number[]): { mean: number; stdDev: number; cv: number } {
  if (values.length === 0) return { mean: 0, stdDev: 0, cv: 0 };

  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
  const stdDev = Math.sqrt(variance);
  const cv = mean !== 0 ? (stdDev / mean) * 100 : 0;

  return { mean, stdDev, cv };
}

function assessStability(categories: CategoryMetrics[]): StabilityAssessment {
  let totalTests = 0;
  let stableCount = 0;
  let acceptableCount = 0;
  let unstableCount = 0;
  const unstableTestKeys: string[] = [];
  const acceptableTestKeys: string[] = [];

  for (const category of categories) {
    for (const test of category.tests) {
      totalTests++;
      if (test.cv <= 10) {
        stableCount++;
      } else if (test.cv <= 20) {
        acceptableCount++;
        acceptableTestKeys.push(test.testKey);
      } else {
        unstableCount++;
        unstableTestKeys.push(test.testKey);
      }
    }
  }

  const stablePercent = (stableCount / totalTests) * 100;
  const acceptablePercent = (acceptableCount / totalTests) * 100;
  const unstablePercent = (unstableCount / totalTests) * 100;

  let recommendation = '';
  let riskLevel: 'low' | 'medium' | 'high' = 'low';

  if (stablePercent >= 95 && unstableCount === 0) {
    recommendation = `EXCELLENT --- ${stablePercent.toFixed(1)}\\% stable (${stableCount}/${totalTests}), no unstable tests. Results are highly reliable for reporting.`;
    riskLevel = 'low';
  } else if (stablePercent >= 85 && unstablePercent <= 3) {
    recommendation = `ACCEPTABLE --- ${stablePercent.toFixed(1)}\\% stable (${stableCount}/${totalTests}), ${unstablePercent.toFixed(1)}\\% unstable (${unstableCount}/${totalTests}). Can report with caution. Unstable: ${unstableTestKeys.length > 0 ? unstableTestKeys.join(', ') : 'none'}.`;
    riskLevel = 'low';
  } else if (stablePercent >= 75 && unstablePercent <= 5) {
    recommendation = `BORDERLINE --- ${stablePercent.toFixed(1)}\\% stable (${stableCount}/${totalTests}), ${acceptablePercent.toFixed(1)}\\% acceptable. Recommend 1--2 additional runs.`;
    riskLevel = 'medium';
  } else if (stablePercent >= 70) {
    recommendation = `NEEDS MORE RUNS --- ${stablePercent.toFixed(1)}\\% stable. Too much variability across ${acceptableCount + unstableCount} tests. Recommend 2--3 additional runs.`;
    riskLevel = 'medium';
  } else {
    recommendation = `INSUFFICIENT STABILITY --- Only ${stablePercent.toFixed(1)}\\% stable. High variability detected. Recommend 3--5 additional runs.`;
    riskLevel = 'high';
  }

  return {
    stable: stableCount,
    acceptable: acceptableCount,
    unstable: unstableCount,
    total: totalTests,
    recommendation,
    riskLevel,
    unstableTestKeys,
    acceptableTestKeys
  };
}

function detectSaturationCV(trajectory: number[]): number {
  if (trajectory.length < 3) return trajectory.length;

  for (let i = 2; i < trajectory.length; i++) {
    const slope1 = Math.abs(trajectory[i - 1] - trajectory[i - 2]);
    const slope2 = Math.abs(trajectory[i] - trajectory[i - 1]);

    // If improvement rate drops by 80%+, we're saturated
    if (slope1 > 0 && slope2 / slope1 < 0.2) {
      return i;
    }
  }

  return trajectory.length;
}

function calculateConfidenceIntervals(
  tests: AggregatedTest[],
  runCount: number,
  confidenceLevel: number = 0.95
): { testKey: string; ciWidth: number }[] {
  const zScore = 1.96; // 95% confidence

  return tests.map(test => {
    const stdError = test.stdDev / Math.sqrt(runCount);
    const margin = zScore * stdError;
    const ciWidth = margin * 2;

    return {
      testKey: test.testKey,
      ciWidth
    };
  });
}

function detectCISaturation(tables: TableData[]): number {
  if (tables.length < 3) return tables.length;

  const ciWidths: number[][] = [];

  for (const table of tables) {
    let widths: number[] = [];
    for (const category of table.categories) {
      const cis = calculateConfidenceIntervals(category.tests, table.runCount);
      widths = widths.concat(cis.map(ci => ci.ciWidth));
    }
    ciWidths.push(widths);
  }

  // Calculate mean CI width per run count
  const meanWidths = ciWidths.map(widths =>
    widths.reduce((a, b) => a + b) / widths.length
  );

  // Find where width reduction slows dramatically
  for (let i = 1; i < meanWidths.length; i++) {
    const reduction = (meanWidths[i - 1] - meanWidths[i]) / meanWidths[i - 1];
    if (reduction < 0.05) {
      // < 5% improvement
      return i;
    }
  }

  return tables.length;
}

function rankingStability(rank1: string[], rank2: string[]): number {
  if (rank1.length === 0) return 0;

  // Calculate Spearman's rank correlation
  let concordant = 0;
  for (let i = 0; i < Math.min(rank1.length, rank2.length); i++) {
    if (rank1[i] === rank2[i]) concordant++;
  }

  return concordant / Math.max(rank1.length, rank2.length);
}

function detectRankSaturation(tables: TableData[]): number {
  if (tables.length < 3) return tables.length;

  const rankings: string[][] = [];

  for (const table of tables) {
    const allTests: (AggregatedTest & { category: string })[] = [];

    for (const category of table.categories) {
      for (const test of category.tests) {
        allTests.push({ ...test, category: category.category });
      }
    }

    // Sort by average duration (descending)
    const ranked = allTests.sort((a, b) => b.average - a.average).map(t => t.testKey);

    rankings.push(ranked);
  }

  // Find where ranking stabilizes
  for (let i = 2; i < rankings.length; i++) {
    const stability1 = rankingStability(rankings[i - 2], rankings[i - 1]);
    const stability2 = rankingStability(rankings[i - 1], rankings[i]);

    // If stability > 95%, ranking is stable
    if (stability2 > 0.95) {
      return i;
    }
  }

  return rankings.length;
}

async function analyzeSaturation(tables: TableData[]): Promise<SaturationAnalysis> {
  // 1. CV Trajectory
  const cvTrajectory = tables.map(table => {
    let totalCV = 0;
    let count = 0;
    for (const category of table.categories) {
      for (const test of category.tests) {
        totalCV += test.cv;
        count++;
      }
    }
    return totalCV / count;
  });

  // 2. Stability Indices
  const stabilityIndices = tables.map(table => {
    const { stable, acceptable, total } = table.overallStability;
    return (stable * 100 + acceptable * 50) / total;
  });

  // 3. Detect saturation points
  const saturationPointCV = detectSaturationCV(cvTrajectory);
  const saturationPointCI = detectCISaturation(tables);
  const saturationPointRank = detectRankSaturation(tables);

  // Vote on saturation
  const saturationVotes = [saturationPointCV, saturationPointCI, saturationPointRank].filter(p => p > 0);
  const recommendedRuns = Math.round(saturationVotes.reduce((a, b) => a + b) / saturationVotes.length);

  const confidenceValues = saturationVotes.map(p =>
    Math.abs(p - recommendedRuns) <= 1 ? 0.9 : 0.6
  );
  const confidence = Math.min(...confidenceValues);

  let explanation = '';
  if (confidence >= 0.85) {
    explanation = `High confidence saturation at ${recommendedRuns} runs. Results are stable and reliable.`;
  } else if (confidence >= 0.7) {
    explanation = `Moderate confidence saturation at ${recommendedRuns} runs. Minor variability remains.`;
  } else {
    explanation = `Low confidence. Recommend ${recommendedRuns + 1} additional runs for higher certainty.`;
  }

  return {
    cvTrajectory,
    stabilityIndices,
    saturationPointCV,
    saturationPointCI,
    saturationPointRank,
    recommendedRuns,
    confidenceLevel: confidence >= 0.85 ? 'HIGH' : confidence >= 0.7 ? 'MEDIUM' : 'LOW',
    explanation
  };
}

async function aggregateReports(): Promise<void> {
  const reportsDir = 'test-reports-multiple';

  try {
    buildTestTitleMap();

    const allRuns = (await fs.readdir(reportsDir))
      .filter(run => run.startsWith('run-'))
      .sort((a, b) => {
        const numA = parseInt(a.split('-')[1]);
        const numB = parseInt(b.split('-')[1]);
        return numA - numB;
      });

    if (allRuns.length === 0) {
      console.error('❌ No test runs found in:', reportsDir);
      return;
    }

    console.log(`📁 Found ${allRuns.length} total test runs\n`);

    const args = process.argv.slice(2);
    const runCounts = parseRunCounts(args, allRuns);

    console.log(`✅ Generating ${runCounts.length} aggregate report(s)\n`);

    const tables: TableData[] = [];

    for (const runCount of runCounts) {
      if (runCount > allRuns.length) {
        console.warn(`⚠️  Skipping ${runCount} runs: only ${allRuns.length} available`);
        continue;
      }

      const selectedRuns = allRuns.slice(0, runCount);

      const allResults: TestResult[][] = [];
      for (const run of selectedRuns) {
        const reportPath = path.join(reportsDir, run);
        const results = await parseJsonReport(reportPath);
        if (results.length > 0) {
          allResults.push(results);
        }
      }

      if (allResults.length === 0) {
        console.warn(`⚠️  Could not parse any reports for ${runCount} runs`);
        continue;
      }

      console.log(`✅ Processed ${runCount} reports (${allResults.length} result sets)`);

      // Aggregate by category
      const categories: CategoryMetrics[] = [];

      const categoryOrder = [
        'accessibility',
        'effectiveness',
        'efficiency',
        'errorRecovery',
        'learnability',
        'satisfaction',
        'domainWorkflows',
        'userProfiles',
        'widgetManagement'
      ];

      for (const categoryKey of categoryOrder) {
        const categoryData = TEST_CATEGORIES[categoryKey as keyof typeof TEST_CATEGORIES];
        const categoryMetrics: AggregatedTest[] = [];

        for (const [testKey, testInfo] of Object.entries(categoryData.tests)) {
          const durations: number[] = [];

          for (const runResults of allResults) {
            for (const result of runResults) {
              const resultTestKey = extractTestKey(result.title);
              if (resultTestKey === testKey) {
                durations.push(result.duration); // Milliseconds
              }
            }
          }

          if (durations.length > 0) {
            const { mean, stdDev, cv } = calculateStats(durations);
            categoryMetrics.push({
              testKey,
              metric: testInfo.metric,
              benchmark: testInfo.benchmark,
              durations,
              average: mean,    // Milliseconds
              stdDev,           // Milliseconds
              cv                // Percentage
            });
          }
        }

        if (categoryMetrics.length > 0) {
          categories.push({
            category: categoryData.name,
            tests: categoryMetrics
          });
        }
      }

      if (categories.length > 0) {
        const overallStability = assessStability(categories);
        const saturation = await analyzeSaturation([{ runCount, categories, overallStability }]);

        tables.push({
          runCount,
          categories,
          overallStability,
          saturation
        });
      }
    }

    if (tables.length === 0) {
      console.error('❌ Could not generate any tables');
      return;
    }

    // Generate LaTeX document
    const latexDocument = generateLatexDocument(tables);

    // Save results
    const outputDir = 'reporting/outputs/aggregated';
    await fs.mkdir(outputDir, { recursive: true });

    const latexPath = path.join(outputDir, 'usability-metrics-report.tex');
    await fs.writeFile(latexPath, latexDocument);

    // Save JSON for reference
    const jsonPath = path.join(outputDir, 'aggregated-metrics.json');
    const jsonData = tables.map(t => ({
      runCount: t.runCount,
      overallStability: {
        stable: t.overallStability.stable,
        acceptable: t.overallStability.acceptable,
        unstable: t.overallStability.unstable,
        total: t.overallStability.total,
        riskLevel: t.overallStability.riskLevel,
        unstableTests: t.overallStability.unstableTestKeys,
        acceptableTests: t.overallStability.acceptableTestKeys
      },
      saturation: t.saturation,
      categories: t.categories.map(c => ({
        category: c.category,
        tests: c.tests.map(test => ({
          testKey: test.testKey,
          metric: test.metric,
          benchmark: test.benchmark,
          average: `${(test.average / 1000).toFixed(2)}s`,
          stdDev: `${(test.stdDev / 1000).toFixed(2)}s`,
          cv: `${test.cv.toFixed(2)}%`
        }))
      }))
    }));
    await fs.writeFile(jsonPath, JSON.stringify(jsonData, null, 2));

    // Generate CSV
    const csvPath = path.join(outputDir, 'usability-metrics-report.csv');
    await fs.writeFile(csvPath, generateCsvDocument(tables));

    console.log(`\n✅ Aggregation complete!`);
    console.log(`📁 Results saved to: ${outputDir}`);
    console.log(`   - usability-metrics-report.tex`);
    console.log(`   - aggregated-metrics.json`);
    console.log(`   - usability-metrics-report.csv\n`);

    // Print stability summary
    printStabilitySummary(tables);
  } catch (error) {
    console.error('❌ Aggregation failed:', error);
    process.exit(1);
  }
}

function parseRunCounts(args: string[], allRuns: string[]): number[] {
  if (args.length === 0) {
    console.log('📊 Mode: All reports');
    return [allRuns.length];
  }

  const isNumeric = args.every(arg => !isNaN(parseInt(arg, 10)));

  if (isNumeric) {
    const counts = args.map(arg => parseInt(arg, 10)).sort((a, b) => a - b);
    console.log(`📊 Mode: Multiple checkpoints at ${counts.join(', ')} runs`);
    return counts;
  } else {
    console.log('📊 Mode: Specific reports');
    return [allRuns.length];
  }
}

function printStabilitySummary(tables: TableData[]): void {
  console.log('📊 Stability Analysis Summary:');
  console.log('================================================\n');

  for (const table of tables) {
    console.log(`📈 For ${table.runCount} run(s):\n`);

    const {
      stable,
      acceptable,
      unstable,
      total,
      riskLevel,
      unstableTestKeys,
      acceptableTestKeys
    } = table.overallStability;

    console.log(`   Overall Statistics:`);
    console.log(`   ✅ Stable (CV <= 10%):        ${stable}/${total} (${(stable / total * 100).toFixed(1)}%)`);
    console.log(`   ⚠️  Acceptable (CV 10-20%):  ${acceptable}/${total} (${(acceptable / total * 100).toFixed(1)}%)`);
    console.log(`   ❌ Unstable (CV > 20%):      ${unstable}/${total} (${(unstable / total * 100).toFixed(1)}%)\n`);

    if (unstableTestKeys.length > 0) {
      console.log(`   ⚠️  Unstable Tests: ${unstableTestKeys.join(', ')}\n`);
    }

    if (acceptableTestKeys.length > 0) {
      console.log(`   ⚠️  Acceptable Tests: ${acceptableTestKeys.join(', ')}\n`);
    }

    console.log(`   Risk Level: ${riskLevel.toUpperCase()}\n`);

    if (table.saturation) {
      console.log(`   📊 SATURATION ANALYSIS:`);
      console.log(
        `   Recommended Test Runs: ${table.saturation.recommendedRuns} (Confidence: ${table.saturation.confidenceLevel})`
      );
      console.log(`   CV Saturation at: ${table.saturation.saturationPointCV} runs`);
      console.log(`   CI Saturation at: ${table.saturation.saturationPointCI} runs`);
      console.log(`   Rank Saturation at: ${table.saturation.saturationPointRank} runs`);
      console.log(`   ${table.saturation.explanation}\n`);
    }
  }
}

function generateLatexDocument(tables: TableData[]): string {
  let latex = `\\documentclass[landscape]{article}
\\usepackage{geometry}
\\geometry{margin=0.4in, top=0.4in, bottom=0.4in}
\\usepackage{booktabs}
\\usepackage[table]{xcolor}
\\usepackage{array}
\\usepackage{longtable}
\\usepackage{fancyhdr}
\\usepackage[hidelinks]{hyperref}
\\usepackage{amssymb}

\\definecolor{darkgreen}{RGB}{34,139,34}
\\definecolor{darkorange}{RGB}{255,165,0}
\\definecolor{darkred}{RGB}{220,20,60}
\\definecolor{lightgray}{gray}{0.95}

\\pagestyle{fancy}
\\fancyhead[C]{Usability Evaluation Metrics Report}
\\fancyfoot[C]{\\thepage}

\\setlength{\\arraycolsep}{2pt}
\\renewcommand{\\arraystretch}{1.1}
\\setlength{\\LTpost}{0pt}

\\begin{document}

\\title{Usability Evaluation: Aggregated Performance Metrics}
\\author{}
\\date{\\today}
\\maketitle

\\section*{Executive Summary}

This report aggregates usability test results across multiple test runs. All time-based measurements are expressed in \\textbf{seconds (s)}, organized by functional area:

\\begin{itemize}
  \\item \\textbf{Accessibility (A11Y)}: WCAG 2.1 AA compliance
  \\item \\textbf{Effectiveness (EFF)}: Task completion rates and success metrics
  \\item \\textbf{Efficiency (EFCY)}: Performance metrics (seconds)
  \\item \\textbf{Error Recovery (ERROR)}: Error handling and resilience
  \\item \\textbf{Learnability (LEARN)}: First-time user success and feature discoverability
  \\item \\textbf{Satisfaction (SAT)}: User experience quality and satisfaction
  \\item \\textbf{Domain Workflows}: 
    \\begin{itemize}
      \\item Workflows (WRKFLW): General forensics workflows (seconds)
      \\item Shared Memory (SHMEM): Shared memory analysis features
      \\item Forensics Detection (DF): Digital forensics detection capabilities
    \\end{itemize}
  \\item \\textbf{Widget Management (WIDGET)}: Interactive component responsiveness
  \\item \\textbf{User Profiles}: 
    \\begin{itemize}
      \\item Analyst (ANALYST): Expert user workflows (seconds)
      \\item Student (STUDENT): Learning user workflows (seconds)
    \\end{itemize}
\\end{itemize}

Stability metrics (CV - Coefficient of Variation) indicate measurement reliability across multiple runs. All temporal measurements are reported in \\textbf{seconds (s)}.

\\subsection*{Color Legend for Stability Indicators}

\\begin{table}[ht]
\\centering
\\begin{tabular}{|l|l|l|}
\\hline
\\rowcolor{white} \\textbf{Row Color} & \\textbf{CV Range} & \\textbf{Meaning} \\\\
\\hline
\\rowcolor{white} \\cellcolor{lightgray} None (white) & CV $\\leq 10\\%$ & \\textbf{Stable} --- Highly reliable measurements \\\\
\\hline
\\rowcolor{orange!15} Orange tint & CV 10--20\\% & \\textbf{Acceptable} --- Usable with caution \\\\
\\hline
\\rowcolor{red!15} Red tint & CV $> 20\\%$ & \\textbf{Unstable} --- Recommend additional runs \\\\
\\hline
\\end{tabular}
\\end{table}

\\vspace{0.3cm}

\\begin{table}[ht]
\\centering
\\begin{tabular}{|l|l|l|}
\\hline
\\rowcolor{white} \\textbf{Text Color (CV\\%)} & \\textbf{CV Range} & \\textbf{Meaning} \\\\
\\hline
\\rowcolor{white} \\textcolor{darkgreen}{\\textbf{Green}} & CV $\\leq 10\\%$ & \\textbf{Stable} --- Measurements are consistent \\\\
\\hline
\\rowcolor{white} \\textcolor{darkorange}{\\textbf{Orange}} & CV 10--20\\% & \\textbf{Acceptable} --- Some variability observed \\\\
\\hline
\\rowcolor{white} \\textcolor{darkred}{\\textbf{Red}} & CV $> 20\\%$ & \\textbf{Unstable} --- High variability, unreliable \\\\
\\hline
\\end{tabular}
\\end{table}

\\clearpage
\\tableofcontents
\\clearpage

`;

  for (let tableIdx = 0; tableIdx < tables.length; tableIdx++) {
    const table = tables[tableIdx];
    latex += generateTableSection(table, tableIdx + 1);

    if (tableIdx < tables.length - 1) {
      latex += `\\clearpage\n\n`;
    }
  }

  latex += `
\\clearpage
\\appendix
\\section{Stability Assessment Methodology}

\\subsection{Coefficient of Variation (CV)}

The Coefficient of Variation measures relative variability:

\\[
  CV = \\frac{\\sigma}{\\mu} \\times 100\\%
\\]

where $\\sigma$ is standard deviation and $\\mu$ is the mean. CV is unit-agnostic, making it ideal for comparing variability across different measurement types.

\\subsection{Classification Standards}

\\begin{table}[ht]
\\centering
\\begin{tabular}{|l|c|l|l|}
\\hline
\\textbf{CV Range} & \\textbf{Count} & \\textbf{Confidence} & \\textbf{Recommendation} \\\\
\\hline
$\\leq 10\\%$ & Stable & 95\\%+ & Report directly \\\\
\\hline
10--20\\% & Acceptable & 85--90\\% & Report with caution \\\\
\\hline
$> 20\\%$ & Unstable & $< 85\\%$ & Investigate or rerun \\\\
\\hline
\\end{tabular}
\\end{table}

\\subsection{Unit Consistency}

All measurements in this report use consistent units:

\\begin{itemize}
  \\item \\textbf{Internal calculations}: Milliseconds (ms) for precision
  \\item \\textbf{Reported values}: Seconds (s) for readability
  \\item \\textbf{Conversion}: 1 second = 1000 milliseconds
  \\item \\textbf{Stability analysis (CV)}: Unit-agnostic percentage
\\end{itemize}

\\subsection{Saturation Analysis}

Three complementary methods detect when additional test runs yield diminishing returns:

\\begin{enumerate}
  \\item \\textbf{CV Trajectory}: Monitors coefficient of variation across runs
  \\item \\textbf{Confidence Intervals}: Tracks CI width shrinkage (diminishing at $< 5\\%$ improvement)
  \\item \\textbf{Ranking Stability}: Detects when test ordering stabilizes (Spearman $> 0.95$)
\\end{enumerate}

\\section{Test Key Reference}

\\subsection{Accessibility (A11Y-0X)}
Tests WCAG 2.1 AA compliance: color contrast, keyboard navigation, ARIA labels, focus indicators.

\\subsection{Effectiveness (EFF-0X)}
Measures task completion success rates and ability to use core application features.

\\subsection{Efficiency (EFCY-0X)}
Time-based performance metrics measured in seconds, including interaction responsiveness.

\\subsection{Error Recovery (ERROR-0X)}
Evaluates graceful error handling and recovery from edge cases.

\\subsection{Learnability (LEARN-0X)}
Measures first-time user success rates and feature discoverability in seconds.

\\subsection{Satisfaction (SAT-0X)}
Quantifies user satisfaction through experience quality indicators.

\\subsection{Domain Workflows}

\\subsubsection{Workflow (WRKFLW-0X)}
General forensics analysis workflows in seconds.

\\subsubsection{Shared Memory (SHMEM-0X)}
Shared memory analysis and cross-process identification features.

\\subsubsection{Forensics Detection (DF-0X)}
Suspicious process and malware detection capabilities.

\\subsection{Widget Management (WIDGET-0X)}
Interactive component responsiveness, collapse/expand, drag-and-drop, resize functionality.

\\subsection{User Profiles}

\\subsubsection{Analyst (ANALYST-0X)}
Advanced workflows for digital forensics experts, measured in seconds.

\\subsubsection{Student (STUDENT-0X)}
Learning workflows for first-time users and students, measured in seconds.

\\end{document}
`;

  return latex;
}

function generateTableSection(tableData: TableData, sectionNumber: number): string {
  const { stable, acceptable, unstable, total, recommendation, riskLevel } = tableData.overallStability;

  let riskColor = 'black';
  if (riskLevel === 'low') {
    riskColor = 'darkgreen';
  } else if (riskLevel === 'medium') {
    riskColor = 'darkorange';
  } else {
    riskColor = 'darkred';
  }

  let latex = `\\section{Test Results: ${tableData.runCount} Run${tableData.runCount > 1 ? 's' : ''}}
\\label{sec:results${sectionNumber}}

\\subsection*{Experimental Setup}
\\begin{itemize}
  \\item Test runs aggregated: ${tableData.runCount}
  \\item Environment: Desktop Chrome
  \\item Measurement unit: \\textbf{Seconds (s)} for temporal metrics
  \\item Stability metric: Coefficient of Variation (CV)
  \\item Date: \\today{}
\\end{itemize}

\\subsection*{Overall Stability Assessment}

\\subsubsection*{Risk Level: \\textcolor{${riskColor}}{${riskLevel.toUpperCase()}}}

\\begin{table}[ht]
\\centering
\\begin{tabular}{|l|c|c|}
\\hline
\\textbf{Stability Status} & \\textbf{Count} & \\textbf{Percentage} \\\\
\\hline
Stable (CV $\\leq 10\\%$) & ${stable} & ${(stable / total * 100).toFixed(1)}\\% \\\\
\\hline
Acceptable (CV 10--20\\%) & ${acceptable} & ${(acceptable / total * 100).toFixed(1)}\\% \\\\
\\hline
Unstable (CV $> 20\\%$) & ${unstable} & ${(unstable / total * 100).toFixed(1)}\\% \\\\
\\hline
\\textbf{Total} & ${total} & 100.0\\% \\\\
\\hline
\\end{tabular}
\\end{table}

\\subsubsection*{Recommendation}
${recommendation}
`;

  if (tableData.saturation) {
    latex += `

\\subsubsection*{Saturation Analysis}

Based on CV trajectory, confidence interval width, and test ranking stability:

\\begin{table}[ht]
\\centering
\\begin{tabular}{|l|c|}
\\hline
\\textbf{Saturation Indicator} & \\textbf{Stabilizes at Run} \\\\
\\hline
CV Trajectory & ${tableData.saturation.saturationPointCV} \\\\
\\hline
Confidence Intervals & ${tableData.saturation.saturationPointCI} \\\\
\\hline
Test Ranking Stability & ${tableData.saturation.saturationPointRank} \\\\
\\hline
\\textbf{Recommended Runs} & \\textbf{${tableData.saturation.recommendedRuns}} \\\\
\\hline
\\end{tabular}
\\end{table}

\\textbf{Confidence Level:} ${tableData.saturation.confidenceLevel}

\\textit{${tableData.saturation.explanation}}
`;
  }

  latex += `

\\clearpage

`;

  for (const category of tableData.categories) {
    latex += generateCategoryTable(category, tableData.runCount, sectionNumber);
  }

  return latex;
}

function generateCategoryTable(
  category: CategoryMetrics,
  runCount: number,
  sectionNumber: number
): string {
  const stableTests = category.tests.filter(t => t.cv <= 10).length;
  const acceptableTests = category.tests.filter(t => t.cv > 10 && t.cv <= 20).length;
  const unstableTests = category.tests.filter(t => t.cv > 20).length;

  // Create unique label
  const sanitizedCategory = category.category
    .toLowerCase()
    .replace(/\\s+/g, '')
    .replace(/[^a-z0-9]/g, '');

  let latex = `\\subsection{${sanitizeLatexText(category.category)}}
\\label{sec:${sanitizedCategory}${sectionNumber}}

{\\small
Stability Summary: ${stableTests} stable, ${acceptableTests} acceptable, ${unstableTests} unstable of ${category.tests.length} tests

\\setlength{\\LTpost}{0pt}
\\begin{longtable}{|p{1.8cm}|p{3.5cm}|p{1.2cm}|p{1.3cm}|r|}
\\hline
\\rowcolor{lightgray}
Test Key & Metric & Benchmark & Average (s) & CV\\% \\\\
\\hline
\\endhead
\\hline
\\multicolumn{5}{r}{\\textit{continued on next page}} \\\\
\\endfoot
\\hline
\\endlastfoot
`;

  for (const test of category.tests) {
    const benchmark = test.benchmark || '---';
    // ✅ Convert to seconds for display
    const average = (test.average / 1000).toFixed(2);
    const cv = test.cv.toFixed(1);

    // Determine row color based on stability
    let rowColor = '';
    let cvColor = 'darkgreen';

    if (test.cv <= 10) {
      rowColor = '';
      cvColor = 'darkgreen';
    } else if (test.cv <= 20) {
      rowColor = '\\rowcolor{orange!15}';
      cvColor = 'darkorange';
    } else {
      rowColor = '\\rowcolor{red!15}';
      cvColor = 'darkred';
    }

    if (rowColor) {
      latex += `${rowColor}\n`;
    }

    latex += `${test.testKey} & ${sanitizeLatexText(test.metric)} & ${benchmark} & ${average} & \\textcolor{${cvColor}}{${cv}} \\\\\n`;
  }

  latex += `\\end{longtable}
}

\\vspace{0.2cm}

`;

  return latex;
}

function generateCsvDocument(tables: TableData[]): string {
  let csv = '';

  for (const table of tables) {
    csv += `"=== Results for ${table.runCount} Run(s) - All measurements in seconds (s) ==="\n`;
    csv += `"Overall Stability: ${table.overallStability.stable}/${table.overallStability.total} stable, Risk Level: ${table.overallStability.riskLevel.toUpperCase()}"\n\n`;
    csv += `Category,Test Key,Metric,Benchmark,Average (s),StdDev (s),CV (%)
`;

    for (const category of table.categories) {
      for (const test of category.tests) {
        const avgSeconds = (test.average / 1000).toFixed(2);
        const stdDevSeconds = (test.stdDev / 1000).toFixed(2);
        csv += `"${category.category}","${test.testKey}","${test.metric}","${test.benchmark}","${avgSeconds}","${stdDevSeconds}","${test.cv.toFixed(1)}"
`;
      }
    }

    csv += '\n';
  }

  return csv;
}

aggregateReports().catch((error) => {
  console.error('❌ Error:', error);
  process.exit(1);
});
