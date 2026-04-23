import { promises as fs } from 'fs';
import * as path from 'path';

interface TestResult {
  title: string;
  duration: number;
  status: 'pass' | 'fail' | 'skipped';
  specOk?: boolean;
}

interface AggregatedTest {
  testKey: string;
  metric: string;
  benchmark: string;
  durations: number[];
  average: number;
  stdDev: number;
  cv: number;
  passCount?: number;
  skipCount?: number;
  failCount?: number;
  passRate?: number;
  skipRate?: number;
  isConformity?: boolean;
  type?: string;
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

type RunSelectionMode = 'checkpoints' | 'explicit' | 'all';

type RunSelection =
  | { mode: 'all' }
  | { mode: 'checkpoints'; runCounts: number[] }
  | { mode: 'explicit'; folders: string[] };

function parseRunSelection(args: string[], allRunFolders: string[]): RunSelection {
  if (args.length === 0) {
    console.log('📊 Mode: All reports (run-* folders)');
    return { mode: 'all' };
  }

  const isNumeric = args.every(arg => !isNaN(parseInt(arg, 10)));

  if (isNumeric) {
    const runCounts = args.map(arg => parseInt(arg, 10)).sort((a, b) => a - b);
    console.log(`📊 Mode: Multiple checkpoints at ${runCounts.join(', ')} runs (from run-* folders)`);
    return { mode: 'checkpoints', runCounts };
  }

  // Non-numeric args => treat as explicit folder names
  console.log(`📊 Mode: Explicit folders (${args.length}): ${args.join(', ')}`);
  return { mode: 'explicit', folders: args };
}

// Title-to-TestKey mapping: long-form test titles → short-form test keys
const TEST_TITLE_MAP: Record<string, string> = {
  // Accessibility
  'A11Y-01': 'A11Y-01',
  'A11Y-02': 'A11Y-02',
  'A11Y-03': 'A11Y-03',
  'A11Y-04': 'A11Y-04',
  'A11Y-05': 'A11Y-05',
  'A11Y-06': 'A11Y-06',
  'A11Y-07': 'A11Y-07',

  // Effectiveness
  'EFF-01': 'EFF-01',
  'EFF-02': 'EFF-02',
  'EFF-03': 'EFF-03',
  'EFF-04': 'EFF-04',
  'EFF-05': 'EFF-05',
  'EFF-06': 'EFF-06',
  'EFF-07': 'EFF-07',

  // Efficiency (long-form → short-form)
  'EFFICIENCY-01': 'EFCY-01',
  'EFFICIENCY-02': 'EFCY-02',
  'EFFICIENCY-03': 'EFCY-03',
  'EFFICIENCY-04': 'EFCY-04',
  'EFFICIENCY-05': 'EFCY-05',
  'EFFICIENCY-06': 'EFCY-06',
  'EFFICIENCY-07': 'EFCY-07',

  // Error Recovery
  'ERROR-01': 'ERROR-01',
  'ERROR-02': 'ERROR-02',
  'ERROR-03': 'ERROR-03',
  'ERROR-04': 'ERROR-04',
  'ERROR-05': 'ERROR-05',

  // Learnability (long-form → short-form)
  'LEARNABILITY-01': 'LEARN-01',
  'LEARNABILITY-02': 'LEARN-02',
  'LEARNABILITY-03': 'LEARN-03',
  'LEARNABILITY-04': 'LEARN-04',
  'LEARNABILITY-05': 'LEARN-05',
  'LEARNABILITY-06': 'LEARN-06',
  'LEARNABILITY-07': 'LEARN-07',

  // Satisfaction (long-form → short-form)
  'SATISFACTION-01': 'SAT-01',
  'SATISFACTION-02': 'SAT-02',
  'SATISFACTION-03': 'SAT-03',
  'SATISFACTION-04': 'SAT-04',
  'SATISFACTION-05': 'SAT-05',
  'SATISFACTION-06': 'SAT-06',

  // Domain Workflows (long-form → short-form)
  'WORKFLOW-01': 'WRKFLW-01',
  'WORKFLOW-02': 'WRKFLW-02',
  'WORKFLOW-03': 'WRKFLW-03',
  'WORKFLOW-04': 'WRKFLW-04',
  'SHARED-01': 'SHMEM-01',
  'SHARED-02': 'SHMEM-02',
  'SHARED-03': 'SHMEM-03',
  'SHARED-04': 'SHMEM-04',
  'SHARED-05': 'SHMEM-05',
  'FORENSICS-01': 'DF-01',
  'FORENSICS-02': 'DF-02',
  'FORENSICS-03': 'DF-03',
  'FORENSICS-04': 'DF-04',
  'FORENSICS-05': 'DF-05',

  // User Profiles
  'ANALYST-01': 'ANALYST-01',
  'ANALYST-02': 'ANALYST-02',
  'ANALYST-03': 'ANALYST-03',
  'ANALYST-04': 'ANALYST-04',
  'STUDENT-01': 'STUDENT-01',
  'STUDENT-02': 'STUDENT-02',
  'STUDENT-03': 'STUDENT-03',
  'STUDENT-04': 'STUDENT-04',

  // Widget Management
  'WIDGET-01': 'WIDGET-01',
  'WIDGET-02': 'WIDGET-02',
  'WIDGET-03': 'WIDGET-03',
  'WIDGET-04': 'WIDGET-04',
  'WIDGET-05': 'WIDGET-05'
};

const TEST_CATEGORIES = {
  accessibility: {
    name: 'Accessibility',
    tests: {
      'A11Y-01': { 
        metric: 'No critical or serious violations (initial)', 
        benchmark: 'No failures for applicable WCAG 2.1 A/AA Success Criteria (target: AA)', 
        unit: 'pass/fail', 
        type: 'conformity' 
      },
      'A11Y-02': { 
        metric: 'No violations after interaction', 
        benchmark: 'No failures for applicable WCAG 2.1 A/AA Success Criteria (target: AA)', 
        unit: 'pass/fail', 
        type: 'conformity' 
      },
      'A11Y-03': { 
        metric: 'Color contrast ratios meet WCAG AA', 
        benchmark: '4.5:1 (normal text), 3:1 (large text)', 
        unit: 'pass/fail', 
        type: 'conformity' 
      },
      'A11Y-04': { 
        metric: 'ARIA labels present on interactive elements', 
        benchmark: 'WCAG 2.1 AA conformance (SC-based)', 
        unit: 'pass/fail', 
        type: 'conformity' 
      },
      'A11Y-05': { 
        metric: 'Tab order is logical', 
        benchmark: 'Focus order preserves meaning and operability (SC 2.4.3)', 
        unit: 'pass/fail', 
        type: 'conformity' 
      },
      'A11Y-06': { 
        metric: 'Focus indicators visible', 
        benchmark: 'Keyboard focus indicator is visible (SC 2.4.7)', 
        unit: 'pass/fail', 
        type: 'conformity' 
      },
      'A11Y-07': { 
        metric: 'Keyboard-only workflow completes', 
        benchmark: 'All functionality operable via keyboard (SC 2.1.1)', 
        unit: 'seconds', 
        type: 'performance' 
      }
    }
  },
  effectiveness: {
    name: 'Effectiveness',
    tests: {
      'EFF-01': { 
        metric: 'Load Memory Dump Success', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'EFF-02': { 
        metric: 'Identify Suspicious Processes', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'EFF-03': { 
        metric: 'Drill Down Process Details', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'EFF-04': { 
        metric: 'Details Panel Completeness', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'EFF-05': { 
        metric: 'Tooltip Info Completeness', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'EFF-06': { 
        metric: 'Handle Missing Data Gracefully', 
        benchmark: 'Clear error messaging (no data, invalid state): Error is visible, understandable, and does not block recovery', 
        unit: 'pass/fail', 
        type: 'conformity' 
      },
      'EFF-07': { 
        metric: 'State Persistence Across Navigation', 
        benchmark: 'MISSING', 
        unit: 'pass/fail', 
        type: 'conformity' 
      }
    }
  },
  efficiency: {
    name: 'Efficiency',
    tests: {
      'EFCY-01': { 
        metric: 'Time to First Interaction', 
        benchmark: '≤ 0.1s (100ms, feels instantaneous)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'EFCY-02': { 
        metric: 'Complete Workflow Time', 
        benchmark: '≤ 10s (keep attention focused)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'EFCY-03': { 
        metric: 'Clicks to Completion', 
        benchmark: 'Low interaction count and non-redundant path relative to defined core workflow', 
        unit: 'clicks', 
        type: 'performance' 
      },
      'EFCY-04': { 
        metric: 'Navigation Path Efficiency', 
        benchmark: 'Low interaction count and non-redundant path relative to defined core workflow', 
        unit: 'percent', 
        type: 'performance' 
      },
      'EFCY-05': { 
        metric: 'Click to Panel Display Time', 
        benchmark: '≤ 1s (keeps flow of thought uninterrupted)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'EFCY-06': { 
        metric: 'Filter Application Speed', 
        benchmark: '≤ 1s (keeps flow of thought uninterrupted)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'EFCY-07': { 
        metric: 'Tooltip Latency', 
        benchmark: '≤ 1s (keeps flow of thought uninterrupted)', 
        unit: 'seconds', 
        type: 'performance' 
      }
    }
  },
  errorRecovery: {
    name: 'Error Recovery',
    tests: {
      'ERROR-01': { 
        metric: 'Wrong Selection Recovery', 
        benchmark: '≤ 0.1s for immediate feedback; ≤ 1s to preserve flow', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'ERROR-02': { 
        metric: 'Error Message Clarity', 
        benchmark: 'Error is visible, understandable, and does not block recovery', 
        unit: 'percent', 
        type: 'conformity' 
      },
      'ERROR-03': { 
        metric: 'Crash-Free Rate', 
        benchmark: 'No crashes; no broken UI state; workflow remains usable', 
        unit: 'percent', 
        type: 'conformity' 
      },
      'ERROR-04': { 
        metric: 'Invalid State Recovery', 
        benchmark: 'No crashes; no broken UI state; workflow remains usable', 
        unit: 'percent', 
        type: 'conformity' 
      },
      'ERROR-05': { 
        metric: 'Graceful Degradation', 
        benchmark: 'App remains stable; previously loaded information stays accessible where applicable', 
        unit: 'percent', 
        type: 'conformity' 
      }
    }
  },
  learnability: {
    name: 'Learnability',
    tests: {
      'LEARN-01': { 
        metric: 'First-Time User Success', 
        benchmark: 'First-time user success (no help)', 
        unit: 'percent', 
        type: 'performance' 
      },
      'LEARN-02': { 
        metric: 'Image Dropdown Discovery', 
        benchmark: 'Feature discovery time (key UI controls)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'LEARN-03': { 
        metric: 'Tooltip Helpfulness', 
        benchmark: 'Feature discovery time (key UI controls)', 
        unit: 'percent', 
        type: 'performance' 
      },
      'LEARN-04': { 
        metric: 'Visual Feedback Clarity', 
        benchmark: 'Feature discovery time (key UI controls)', 
        unit: 'percent', 
        type: 'performance' 
      },
      'LEARN-05': { 
        metric: 'Learning Curve Improvement', 
        benchmark: 'Attempt 2 faster than Attempt 1 (T2 < T1); report Δ% improvement', 
        unit: 'percent', 
        type: 'performance' 
      },
      'LEARN-06': { 
        metric: 'Range Selector Discovery', 
        benchmark: 'Feature discovery time (key UI controls)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'LEARN-07': { 
        metric: 'Suspicious Filter Discovery', 
        benchmark: 'Feature discovery time (key UI controls)', 
        unit: 'seconds', 
        type: 'performance' 
      }
    }
  },
  satisfaction: {
    name: 'Satisfaction',
    tests: {
      'SAT-01': { 
        metric: 'Frustration-Free Completion', 
        benchmark: 'Automated workflows complete without application crashes or broken UI state', 
        unit: 'percent', 
        type: 'conformity' 
      },
      'SAT-02': { 
        metric: 'Confidence Score', 
        benchmark: 'MISSING', 
        unit: 'score', 
        type: 'performance' 
      },
      'SAT-03': { 
        metric: 'Perceived Ease', 
        benchmark: 'MISSING', 
        unit: 'score', 
        type: 'performance' 
      },
      'SAT-04': { 
        metric: 'Error-Free Execution', 
        benchmark: 'No uncaught exceptions during scripted interactions', 
        unit: 'percent', 
        type: 'conformity' 
      },
      'SAT-05': { 
        metric: 'UI Consistency Score', 
        benchmark: 'MISSING', 
        unit: 'score', 
        type: 'performance' 
      },
      'SAT-06': { 
        metric: 'Aesthetic Score', 
        benchmark: 'No missing critical UI elements, no severe layout breakage/overlap during interactions', 
        unit: 'score', 
        type: 'performance' 
      }
    }
  },
  domainWorkflows: {
    name: 'Domain Workflows',
    tests: {
      'WRKFLW-01': { 
        metric: 'Suspicious Region Analysis', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'WRKFLW-02': { 
        metric: 'Memory Range Exploration', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'WRKFLW-03': { 
        metric: 'Multi-Region Analysis', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'WRKFLW-04': { 
        metric: 'Hidden Process Identification', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'SHMEM-01': { 
        metric: 'Shared Memory Filter Works', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'percent', 
        type: 'conformity' 
      },
      'SHMEM-02': { 
        metric: 'Sharing PIDs List Available', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'percent', 
        type: 'performance' 
      },
      'SHMEM-03': { 
        metric: 'ControlArea Display Rate', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'percent', 
        type: 'performance' 
      },
      'SHMEM-04': { 
        metric: 'Offset Display Rate', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'percent', 
        type: 'performance' 
      },
      'SHMEM-05': { 
        metric: 'Cross-Process Sharing ID', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'percent', 
        type: 'performance' 
      },
      'DF-01': { 
        metric: 'Suspicious Visual Indicator', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'percent', 
        type: 'conformity' 
      },
      'DF-02': { 
        metric: 'Suspicious Label Display', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'percent', 
        type: 'performance' 
      },
      'DF-03': { 
        metric: 'Suspicious Filter Isolation', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'percent', 
        type: 'performance' 
      },
      'DF-04': { 
        metric: 'Base Address Display Rate', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'percent', 
        type: 'performance' 
      },
      'DF-05': { 
        metric: 'Malicious Pattern Preview', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'percent', 
        type: 'performance' 
      }
    }
  },
  userProfiles: {
    name: 'User Profiles',
    tests: {
      'ANALYST-01': { 
        metric: 'Suspicious Region ID Speed', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'ANALYST-02': { 
        metric: 'Multi-Process Analysis Time', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'ANALYST-03': { 
        metric: 'Advanced Filter Workflow', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'ANALYST-04': { 
        metric: 'Shared Memory Analysis', 
        benchmark: 'Task success rate (completion of core tasks)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'STUDENT-01': { 
        metric: 'Student Exploratory Time', 
        benchmark: 'First-time user success (no help)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'STUDENT-02': { 
        metric: 'Legend Learning Time', 
        benchmark: 'Feature discovery time (key UI controls)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'STUDENT-03': { 
        metric: 'Trial and Error Time', 
        benchmark: 'Feature discovery time (key UI controls)', 
        unit: 'seconds', 
        type: 'performance' 
      },
      'STUDENT-04': { 
        metric: 'Filter Discovery Time', 
        benchmark: 'Feature discovery time (key UI controls)', 
        unit: 'seconds', 
        type: 'performance' 
      }
    }
  },
  widgetManagement: {
    name: 'Widget Management',
    tests: {
      'WIDGET-01': { 
        metric: 'Widget Collapse/Expand', 
        benchmark: 'No missing critical UI elements, no severe layout breakage/overlap during interactions', 
        unit: 'percent', 
        type: 'conformity' 
      },
      'WIDGET-02': { 
        metric: 'Drag and Reposition', 
        benchmark: 'No missing critical UI elements, no severe layout breakage/overlap during interactions', 
        unit: 'percent', 
        type: 'performance' 
      },
      'WIDGET-03': { 
        metric: 'Resize Success', 
        benchmark: 'No missing critical UI elements, no severe layout breakage/overlap during interactions', 
        unit: 'percent', 
        type: 'performance' 
      },
      'WIDGET-04': { 
        metric: 'Functionality After Manip', 
        benchmark: 'No crashes; no broken UI state; workflow remains usable', 
        unit: 'percent', 
        type: 'performance' 
      },
      'WIDGET-05': { 
        metric: 'Widgets Visible Response', 
        benchmark: 'No missing critical UI elements, no severe layout breakage/overlap during interactions', 
        unit: 'percent', 
        type: 'conformity' 
      }
    }
  }
};

function extractTestKey(testTitle: string): string | null {
  // Pattern order: try longer patterns first, then shorter ones
  const patterns = [
    { regex: /EFFICIENCY-(\d{2})/, key: 'EFFICIENCY' },
    { regex: /LEARNABILITY-(\d{2})/, key: 'LEARNABILITY' },
    { regex: /SATISFACTION-(\d{2})/, key: 'SATISFACTION' },
    { regex: /WORKFLOW-(\d{2})/, key: 'WORKFLOW' },
    { regex: /FORENSICS-(\d{2})/, key: 'FORENSICS' },
    { regex: /SHARED-(\d{2})/, key: 'SHARED' },
    { regex: /(A11Y|EFF|ERROR|ANALYST|STUDENT|WIDGET)-(\d{2})/, key: null }
  ];

  for (const { regex, key } of patterns) {
    const match = testTitle.match(regex);
    if (match) {
      let fullKey = '';
      if (key) {
        fullKey = `${key}-${match[1]}`;
      } else {
        fullKey = match[0];
      }
      
      // Map to short form if it exists
      return TEST_TITLE_MAP[fullKey] || fullKey;
    }
  }

  return null;
}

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
                    const durationMs = result.duration || 0;

                    // Extract test key to identify accessibility tests
                    const testKey = extractTestKey(spec.title);
                    const isA11yTest = testKey?.startsWith('A11Y-') || false;

                    // For A11Y tests, use spec.ok from report.json
                    // For other tests, use result.status
                    let status: 'pass' | 'fail' | 'skipped';
                    if (isA11yTest) {
                      // Use spec.ok for A11Y tests: true = pass, false = fail
                      status = spec.ok ? 'pass' : 'fail';
                    } else {
                      // Use result.status for other tests
                      status = result.status === 'passed' ? 'pass' : result.status === 'skipped' ? 'skipped' : 'fail';
                    }

                    results.push({
                      title: spec.title || 'unknown',
                      duration: durationMs,
                      status,
                      specOk: spec.ok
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

function calculatePassSkipFailStats(statuses: ('pass' | 'fail' | 'skipped')[]): {
  passCount: number;
  skipCount: number;
  failCount: number;
  passRate: number;
  skipRate: number;
} {
  if (statuses.length === 0) return { passCount: 0, skipCount: 0, failCount: 0, passRate: 0, skipRate: 0 };

  const passCount = statuses.filter(s => s === 'pass').length;
  const skipCount = statuses.filter(s => s === 'skipped').length;
  const failCount = statuses.filter(s => s === 'fail').length;

  // Calculate pass rate only from executed tests (not skipped)
  const executedCount = passCount + failCount;
  const passRate = executedCount > 0 ? (passCount / executedCount) * 100 : 0;
  const skipRate = (skipCount / statuses.length) * 100;

  return { passCount, skipCount, failCount, passRate, skipRate };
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
      // Skip conformity tests from stability calculations
      if (test.isConformity) {
        continue;
      }

      totalTests++;
      const cvValue = test.cv || 0;

      if (cvValue <= 10) {
        stableCount++;
      } else if (cvValue <= 20) {
        acceptableCount++;
        acceptableTestKeys.push(test.testKey);
      } else {
        unstableCount++;
        unstableTestKeys.push(test.testKey);
      }
    }
  }

  const stablePercent = totalTests > 0 ? (stableCount / totalTests) * 100 : 0;
  const acceptablePercent = totalTests > 0 ? (acceptableCount / totalTests) * 100 : 0;
  const unstablePercent = totalTests > 0 ? (unstableCount / totalTests) * 100 : 0;

  let recommendation = '';
  let riskLevel: 'low' | 'medium' | 'high' = 'low';

  if (stablePercent >= 95 && unstableCount === 0) {
    recommendation = `EXCELLENT --- ${stablePercent.toFixed(1)}% stable (${stableCount}/${totalTests}), no unstable tests. Results are highly reliable for reporting.`;
    riskLevel = 'low';
  } else if (stablePercent >= 85 && unstablePercent <= 3) {
    recommendation = `ACCEPTABLE --- ${stablePercent.toFixed(1)}% stable (${stableCount}/${totalTests}), ${unstablePercent.toFixed(1)}% unstable (${unstableCount}/${totalTests}). Can report with confidence.`;
    riskLevel = 'low';
  } else if (stablePercent >= 75 && unstablePercent <= 5) {
    recommendation = `BORDERLINE --- ${stablePercent.toFixed(1)}% stable (${stableCount}/${totalTests}), ${acceptablePercent.toFixed(1)}% acceptable. Recommend 1-2 additional runs.`;
    riskLevel = 'medium';
  } else if (stablePercent >= 70) {
    recommendation = `NEEDS MORE RUNS --- ${stablePercent.toFixed(1)}% stable. Too much variability across ${acceptableCount + unstableCount} tests. Recommend 2-3 additional runs.`;
    riskLevel = 'medium';
  } else {
    recommendation = `INSUFFICIENT STABILITY --- Only ${stablePercent.toFixed(1)}% stable. High variability detected. Recommend 3-5 additional runs.`;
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
  const zScore = 1.96;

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

  const meanWidths = ciWidths.map(widths =>
    widths.length > 0 ? widths.reduce((a, b) => a + b) / widths.length : 0
  );

  for (let i = 1; i < meanWidths.length; i++) {
    if (meanWidths[i - 1] > 0) {
      const reduction = (meanWidths[i - 1] - meanWidths[i]) / meanWidths[i - 1];
      if (reduction < 0.05) {
        return i;
      }
    }
  }

  return tables.length;
}

function rankingStability(rank1: string[], rank2: string[]): number {
  if (rank1.length === 0) return 0;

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

    const ranked = allTests.sort((a, b) => b.average - a.average).map(t => t.testKey);
    rankings.push(ranked);
  }

  for (let i = 2; i < rankings.length; i++) {
    const stability1 = rankingStability(rankings[i - 2], rankings[i - 1]);
    const stability2 = rankingStability(rankings[i - 1], rankings[i]);

    if (stability2 > 0.95) {
      return i;
    }
  }

  return rankings.length;
}

async function analyzeSaturation(tables: TableData[]): Promise<SaturationAnalysis> {
  const cvTrajectory = tables.map(table => {
    let totalCV = 0;
    let count = 0;
    for (const category of table.categories) {
      for (const test of category.tests) {
        totalCV += test.cv;
        count++;
      }
    }
    return count > 0 ? totalCV / count : 0;
  });

  const stabilityIndices = tables.map(table => {
    const { stable, acceptable, total } = table.overallStability;
    return total > 0 ? (stable * 100 + acceptable * 50) / total : 0;
  });

  const saturationPointCV = detectSaturationCV(cvTrajectory);
  const saturationPointCI = detectCISaturation(tables);
  const saturationPointRank = detectRankSaturation(tables);

  const saturationVotes = [saturationPointCV, saturationPointCI, saturationPointRank].filter(p => p > 0);
  const recommendedRuns = saturationVotes.length > 0
    ? Math.round(saturationVotes.reduce((a, b) => a + b) / saturationVotes.length)
    : tables.length;

  const confidenceValues = saturationVotes.map(p =>
    Math.abs(p - recommendedRuns) <= 1 ? 0.9 : 0.6
  );
  const confidence = confidenceValues.length > 0 ? Math.min(...confidenceValues) : 0.5;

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

function generateLatexDocument(tables: TableData[]): string {
  let latex = `\\documentclass[landscape]{article}
\\usepackage{geometry}
\\geometry{margin=0.4in, top=0.4in, bottom=0.4in}
\\usepackage{booktabs}
\\usepackage[table]{xcolor}
\\usepackage{colortbl}
\\usepackage{array}
\\usepackage{longtable}
\\usepackage{fancyhdr}
\\usepackage{amsmath}
\\usepackage[hidelinks]{hyperref}
\\usepackage{amssymb}

\\definecolor{darkgreen}{RGB}{34,139,34}
\\definecolor{darkorange}{RGB}{255,165,0}
\\definecolor{darkred}{RGB}{220,20,60}
\\definecolor{lightgray}{gray}{0.95}
\\definecolor{lightblue}{RGB}{173,216,230}

\\pagestyle{fancy}
\\fancyhead[C]{Usability Metrics Report}
\\fancyfoot[C]{\\thepage}

\\setlength{\\arraycolsep}{2pt}
\\renewcommand{\\arraystretch}{1.1}
\\setlength{\\LTpost}{0pt}
\\setlength{\\arrayrulewidth}{0.5pt}

\\begin{document}

\\title{Usability Evaluation: Aggregated Performance Metrics}
\\author{}
\\date{\\today}
\\maketitle

\\section*{Executive Summary}

This report aggregates usability test results across multiple test runs. All metrics are expressed in \\textbf{seconds (s)}.

\\subsection*{Note}

Conformity tests (Pass/Fail tests) are excluded from stability calculations as they measure binary pass/fail outcomes rather than performance variability.
Stability metrics (CV) apply only to performance tests.

\\subsection*{Color Legend for Performance Test Stability}

\\begin{table}[ht]
\\centering
\\begin{tabular}{|l|l|l|}
\\hline
\\rowcolor{white} \\textbf{Row Color} & \\textbf{Condition} & \\textbf{Meaning} \\\\
\\hline
\\rowcolor{white} \\cellcolor{lightgray} None (white) & CV $\\leq$ 10\\% & \\textbf{Stable} --- Highly reliable \\\\
\\hline
\\rowcolor{orange!15} Orange tint & CV 10--20\\% & \\textbf{Acceptable} --- Usable with caution \\\\
\\hline
\\rowcolor{red!15} Red tint & CV $>$ 20\\% & \\textbf{Unstable} --- Recommend more runs \\\\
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
\\section{Measurement Methodology}

\\subsection{Conformity Tests}

Conformity tests measure binary pass/fail outcomes:

\\begin{itemize}
  \\item \\textbf{Pass} = Test specification passed (conformity requirement met)
  \\item \\textbf{Fail} = Test specification failed (conformity requirement NOT met)
  \\item \\textbf{Skipped} = Test was skipped (not executed due to data unavailability or test conditions)
\\end{itemize}

Pass rates are calculated only from executed tests (pass + fail), with skipped tests tracked separately.

\\subsection{Performance Tests}

Performance metrics measure task completion times and efficiency. Stability is assessed using Coefficient of Variation (CV):

\\[
\\text{CV} = \\frac{\\text{Standard Deviation}}{\\text{Mean}} \\times 100\\%
\\]

\\begin{itemize}
  \\item \\textbf{Stable} (CV $\\leq$ 10\\%): Measurements are consistent and reliable
  \\item \\textbf{Acceptable} (10\\% $<$ CV $\\leq$ 20\\%): Measurements show moderate variability
  \\item \\textbf{Unstable} (CV $>$ 20\\%): High variability; recommend additional test runs
\\end{itemize}

\\subsection{Stability Assessment}

Stability assessment is performed only on performance tests (not conformity tests). The overall risk level is determined by:

\\begin{itemize}
  \\item \\textbf{Low Risk}: $\\geq$95\\% stable with 0 unstable tests, OR $\\geq$85\\% stable with $\\leq$3\\% unstable
  \\item \\textbf{Medium Risk}: 75-84\\% stable, OR 70-74\\% stable with moderate variability
  \\item \\textbf{High Risk}: <70\\% stable with high variability
\\end{itemize}

Conformity tests are excluded from stability calculations as they measure binary pass/fail outcomes rather than performance variability.

\\section{Test Categories}

\\subsection{Accessibility (A11Y)}

WCAG 2.1 AA Level compliance testing - 7 tests covering initial load, interaction, contrast, ARIA, keyboard navigation, focus, and keyboard-only workflows.

\\subsection{Effectiveness (EFF)}

Task success metrics - 7 tests covering memory dump loading, suspicious process identification, drill-down navigation, details panel completeness, tooltips, error handling, and state persistence.

\\subsection{Efficiency (EFCY)}

Performance metrics for common workflows - 7 tests covering time to first interaction, complete workflow time, click count, navigation path efficiency, panel display latency, filter application speed, and tooltip latency.

\\subsection{Error Recovery (ERROR)}

Robustness and error handling - 5 tests covering wrong selection recovery, error message clarity, crash-free execution, invalid state recovery, and graceful degradation.

\\subsection{Learnability (LEARN)}

First-time user success and feature discoverability - 7 tests covering task completion, dropdown discovery, tooltip helpfulness, visual feedback, learning curve, range selector, and filter discovery.

\\subsection{Satisfaction (SAT)}

User experience quality - 6 tests covering frustration-free completion, confidence, perceived ease, error-free execution, UI consistency, and aesthetic appeal.

\\subsection{Domain Workflows (WRKFLW, SHMEM, DF)}

Domain-specific forensics analysis workflows - 14 tests covering suspicious region analysis, memory exploration, multi-region analysis, hidden processes, shared memory filtering, and forensic detection.

\\subsection{User Profiles (ANALYST, STUDENT)}

User-profile-specific task performance - 8 tests covering analyst suspicious region speed, multi-process analysis, advanced filtering, shared memory analysis, and student exploratory, learning, trial-and-error, and discovery workflows.

\\subsection{Widget Management (WIDGET)}

Interactive component functionality - 5 tests covering collapse/expand, drag/reposition, resize, post-manipulation functionality, and visibility.

\\end{document}
`;

  return latex;
}

function generateTableSection(table: TableData, runIndex: number): string {
  let latex = `\\section{Run ${runIndex}: ${table.runCount} Test Run(s)}

`;

  for (const category of table.categories) {
    latex += `\\subsection{${sanitizeLatexText(category.category)}}

\\begin{longtable}{|p{2.3cm}|p{5.0cm}|p{2.5cm}|p{1.6cm}|p{1.0cm}|p{1.3cm}|}
\\hline
\\rowcolor{white}
\\textbf{Test Key} & \\textbf{Metric} & \\textbf{Benchmark} & \\textbf{Measure} & \\textbf{Value} & \\textbf{Stability} \\\\
\\hline
\\endhead

`;

    for (const test of category.tests) {
      let rowColor = '';
      let measureValue = '';
      let measureLabel = '';
      let stabilityLabel = '';

      if (test.isConformity) {
        // Accessibility conformity test - no color
        rowColor = 'white';
        stabilityLabel = 'N/A';

        let skipStr = '';
        if (test.skipCount && test.skipCount > 0) {
          skipStr = ` (${test.skipCount} skip)`;
        }

        measureValue = `${test.passCount}P/${test.failCount}F${skipStr}`;
        measureLabel = 'Pass/Fail';
      } else {
        // Performance test
        const avg = test.average / 1000; // Convert ms to seconds
        const stdDev = test.stdDev / 1000;

        if (test.cv <= 10) {
          rowColor = 'white';
        } else if (test.cv <= 20) {
          rowColor = 'orange!15';
        } else {
          rowColor = 'red!15';
        }

        measureValue = `${avg.toFixed(2)}s`;
        stabilityLabel = `${test.cv.toFixed(1)}\\%`;
        measureLabel = 'Avg';
      }

      latex += `\\rowcolor{${rowColor}}
${sanitizeLatexText(test.testKey)} & ${sanitizeLatexText(test.metric)} & ${sanitizeLatexText(test.benchmark)} & ${measureLabel} & ${measureValue} & ${stabilityLabel} \\\\
\\cline{1-1}\\cline{2-2}\\cline{3-6}
`;
    }

    latex += `\\end{longtable}

`;
  }

  // Add stability summary
  const { stable, acceptable, unstable, total, recommendation, riskLevel } = table.overallStability;
  const stablePercent = total > 0 ? (stable / total) * 100 : 0;

  latex += `\\subsection{Stability Assessment (${table.runCount} run(s))}

\\textbf{Overall Statistics:}

\\begin{itemize}
  \\item Stable Tests (CV ≤ 10\\%): ${stable}/${total} (${stablePercent.toFixed(1)}\\%)
  \\item Acceptable Tests (CV 10-20\\%): ${acceptable}/${total}
  \\item Unstable Tests (CV > 20\\%): ${unstable}/${total}
  \\item \\textbf{Risk Level}: ${riskLevel.toUpperCase()}
\\end{itemize}

\\textbf{Recommendation:}

${sanitizeLatexText(recommendation)}

`;

  if (table.saturation) {
    latex += `\\subsection{Saturation Analysis}

\\begin{itemize}
  \\item Recommended Runs: ${table.saturation.recommendedRuns}
  \\item Confidence Level: ${table.saturation.confidenceLevel}
  \\item ${sanitizeLatexText(table.saturation.explanation)}
\\end{itemize}

`;
  }

  return latex;
}

function generateCsvDocument(tables: TableData[]): string {
  let csv = 'Run,Category,Test ID,Metric,Type,Pass Count,Fail Count,Skip Count,Pass Rate,Skip Rate,Average (s),Std Dev (s),CV (%)\\n';

  for (const table of tables) {
    for (const category of table.categories) {
      for (const test of category.tests) {
        const type = test.isConformity ? 'Conformity' : 'Performance';

        if (test.isConformity) {
          const passRate = test.passRate?.toFixed(1) || '0.0';
          const skipRate = test.skipRate?.toFixed(1) || '0.0';
          csv += `${table.runCount},"${category.category}","${test.testKey}","${test.metric}","${type}",${test.passCount},${test.failCount},${test.skipCount},"${passRate}%","${skipRate}%","---","---","---"\n`;
        } else {
          const avg = (test.average / 1000).toFixed(2);
          const stdDev = (test.stdDev / 1000).toFixed(2);
          const cv = test.cv.toFixed(1);
          csv += `${table.runCount},"${category.category}","${test.testKey}","${test.metric}","${type}","---","---","---","---","---","${avg}","${stdDev}","${cv}%"\n`;
        }
      }
    }
  }

  return csv;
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

async function aggregateReports(): Promise<void> {
  const reportsDir = 'test-reports-multiple';

  try {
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
    const matchedTests = new Set<string>();
    const unmatchedTitles: string[] = [];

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

      console.log(`✅ Processed ${runCount} reports (${allResults.length} result sets)\n`);

      // Track matched vs unmatched tests
      for (const runResults of allResults) {
        for (const result of runResults) {
          const testKey = extractTestKey(result.title);
          if (testKey) {
            matchedTests.add(testKey);
          } else {
            if (!unmatchedTitles.includes(result.title)) {
              unmatchedTitles.push(result.title);
            }
          }
        }
      }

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
          const statuses: ('pass' | 'fail' | 'skipped')[] = [];

          for (const runResults of allResults) {
            for (const result of runResults) {
              const resultTestKey = extractTestKey(result.title);
              if (resultTestKey === testKey) {
                durations.push(result.duration);
                statuses.push(result.status);
              }
            }
          }

          if (durations.length > 0) {
            const { mean, stdDev, cv } = calculateStats(durations);

            // Determine if conformity test
            const isConformity = (testInfo as any).type === 'conformity';

            const aggregatedTest: AggregatedTest = {
              testKey,
              metric: testInfo.metric,
              benchmark: testInfo.benchmark,
              durations,
              average: mean,
              stdDev,
              cv,
              isConformity,
              type: (testInfo as any).type
            };

            // Add pass/skip/fail stats for conformity tests
            if (isConformity && statuses.length > 0) {
              const { passCount, skipCount, failCount, passRate, skipRate } = calculatePassSkipFailStats(statuses);
              aggregatedTest.passCount = passCount;
              aggregatedTest.skipCount = skipCount;
              aggregatedTest.failCount = failCount;
              aggregatedTest.passRate = passRate;
              aggregatedTest.skipRate = skipRate;

              let statusStr = `${passCount} pass, ${failCount} fail`;
              if (skipCount > 0) {
                statusStr += `, ${skipCount} skip`;
              }
              const passRateStr = passRate.toFixed(1);
              const skipRateStr = skipRate.toFixed(1);

              if (skipCount > 0) {
                console.log(`   [${testKey}] ${statusStr} = ${passRateStr}% pass rate (${skipRateStr}% skipped)`);
              } else {
                console.log(`   [${testKey}] ${statusStr} = ${passRateStr}% pass rate`);
              }
            } else if (!isConformity && durations.length > 0) {
              const avg = (mean / 1000).toFixed(2);
              const cvStr = cv.toFixed(1);
              console.log(`   [${testKey}] Avg ${avg}s, CV ${cvStr}%`);
            }

            categoryMetrics.push(aggregatedTest);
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

    // Print test matching summary
    console.log('\n📊 TEST MATCHING SUMMARY:');
    console.log(`✅ Matched: ${matchedTests.size} unique tests`);
    if (unmatchedTitles.length > 0) {
      console.log(`\n⚠️  Unmatched Tests (${unmatchedTitles.length}):`);
      unmatchedTitles.slice(0, 10).forEach(title => console.log(`   - ${title}`));
      if (unmatchedTitles.length > 10) {
        console.log(`   ... and ${unmatchedTitles.length - 10} more`);
      }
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
          type: test.isConformity ? 'conformity' : 'performance',
          ...(test.isConformity ? {
            passCount: test.passCount,
            skipCount: test.skipCount,
            failCount: test.failCount,
            passRate: `${test.passRate?.toFixed(1)}%`,
            skipRate: `${test.skipRate?.toFixed(1)}%`
          } : {
            average: `${(test.average / 1000).toFixed(2)}s`,
            stdDev: `${(test.stdDev / 1000).toFixed(2)}s`,
            cv: `${test.cv.toFixed(2)}%`
          })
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

aggregateReports().catch(console.error);
