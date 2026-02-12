import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';
import fs from 'fs';
import path from 'path';

interface TestMetadata {
  test: string;
  suite: string;
  status: string;
  duration: number;
  acceptableRange?: Record<string, any>;
  actualValues?: Record<string, any>;
  interpretation: string;
  skipReason?: string;
  category?: string;
  metric?: string;
  screenshots: string[];
  grade?: string;
}

/**
 * Enhanced Usability Reporter for Playwright
 * Adds acceptable ranges, interpretations, and detailed metadata
 */
export class EnhancedUsabilityReporter implements Reporter {
  private results: TestMetadata[] = [];
  private startTime: number = 0;
  private outputDir = 'reporting/outputs';

  onBegin(config: FullConfig, suite: Suite) {
    this.startTime = Date.now();
    console.log(`\n${'='.repeat(80)}`);
    console.log('📊 USABILITY TEST SUITE');
    console.log('='.repeat(80));
    console.log(`Starting ${suite.allTests().length} tests\n`);
    
    // Ensure output directories exist
    this.ensureDirectories();
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const metadata = this.extractMetadata(test, result);
    this.results.push(metadata);
    this.printTestResult(metadata);
  }

  onEnd(result: FullResult) {
    const duration = Date.now() - this.startTime;
    
    console.log(`\n${'='.repeat(80)}`);
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(80));
    
    this.printSummary(duration);
    this.printCategoryBreakdown();
    this.printGradeInterpretation();
    
    // Export reports
    this.exportJSONReport();
    this.exportMetricsCSV();
    
    console.log(`\n${'='.repeat(80)}`);
    console.log('📁 Reports Generated:');
    console.log(`   - JSON: ${path.join(this.outputDir, 'json', this.getTimestamp() + '.json')}`);
    console.log(`   - CSV: ${path.join(this.outputDir, 'json', this.getTimestamp() + '.csv')}`);
    console.log(`   - HTML: playwright-report/index.html`);
    console.log(`\nRun 'npm run export-pdf' to generate PDF report`);
    console.log('='.repeat(80) + '\n');
  }

  private ensureDirectories() {
    const dirs = [
      'reporting/outputs/html',
      'reporting/outputs/pdf',
      'reporting/outputs/json',
      'reporting/outputs/screenshots',
    ];
    
    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  private extractMetadata(test: TestCase, result: TestResult): TestMetadata {
    const annotations = this.parseAnnotations(test);
    const screenshots = this.extractScreenshots(result);
    
    return {
      test: test.title,
      suite: test.parent.title,
      status: result.status,
      duration: result.duration,
      acceptableRange: annotations.acceptableRange,
      actualValues: annotations.actualValues,
      interpretation: this.generateInterpretation(test, result, annotations),
      skipReason: this.extractSkipReason(result, annotations),
      category: annotations.category,
      metric: annotations.metric,
      screenshots,
      grade: this.calculateTestGrade(result, annotations),
    };
  }

  private parseAnnotations(test: TestCase): any {
    const annotations: any = {
      acceptableRange: {},
      actualValues: {},
      category: '',
      metric: '',
      skipReason: '',
    };

    for (const annotation of test.annotations) {
      try {
        if (annotation.type === 'acceptable') {
          annotations.acceptableRange = JSON.parse(annotation.description || '{}');
        } else if (annotation.type === 'actual') {
          annotations.actualValues = JSON.parse(annotation.description || '{}');
        } else if (annotation.type === 'category') {
          annotations.category = annotation.description;
        } else if (annotation.type === 'metric') {
          annotations.metric = annotation.description;
        } else if (annotation.type === 'skip-reason') {
          annotations.skipReason = annotation.description;
        }
      } catch (e) {
        console.error(`Failed to parse annotation: ${annotation.type}`, e);
      }
    }

    return annotations;
  }

  private extractScreenshots(result: TestResult): string[] {
    return result.attachments
      .filter(a => a.contentType.startsWith('image/'))
      .map(a => a.path || '')
      .filter(p => p);
  }

  private extractSkipReason(result: TestResult, annotations: any): string | undefined {
    if (result.status === 'skipped') {
      return annotations.skipReason || 
             result.error?.message || 
             'Test was skipped - no data available';
    }
    return undefined;
  }

  private generateInterpretation(test: TestCase, result: TestResult, annotations: any): string {
    const title = test.title.toLowerCase();
    const status = result.status;

    // Category-based interpretations
    const interpretations: Record<string, { pass: string; fail: string }> = {
      effectiveness: {
        pass: '✅ Users can successfully complete tasks - system is EFFECTIVE',
        fail: '❌ CRITICAL: Users cannot complete tasks - effectiveness below threshold',
      },
      efficiency: {
        pass: '⚡ Users complete tasks quickly with minimal effort - system is EFFICIENT',
        fail: '⚠️ Users take too long or use too many interactions - efficiency needs improvement',
      },
      satisfaction: {
        pass: '😊 Users report positive experience - meets satisfaction standards',
        fail: '😞 Users report negative experience - satisfaction below acceptable threshold',
      },
      learnability: {
        pass: '🎓 First-time users can learn the system - good learnability',
        fail: '📚 First-time users struggle - learnability barriers detected',
      },
      accessibility: {
        pass: '♿ System is accessible - WCAG 2.1 Level AA compliant',
        fail: '♿ CRITICAL: Accessibility violations detected - WCAG non-compliant',
      },
      suspicious: {
        pass: '🔍 Analysts can identify suspicious regions quickly - detection effective',
        fail: '🔴 CRITICAL: Analysts cannot identify threats - detection ineffective',
      },
      shared: {
        pass: '🔗 Cross-process analysis works - sharing information visible',
        fail: '⚠️ Shared memory analysis inefficient - information unclear',
      },
      analyst: {
        pass: '👨‍💼 Expert users perform optimally - meets analyst requirements',
        fail: '⚠️ Expert workflow suboptimal - slows down professionals',
      },
      student: {
        pass: '👨‍🎓 Novice users can learn and explore - meets student needs',
        fail: '📉 Novice users face learning barriers - needs simplification',
      },
    };

    for (const [key, messages] of Object.entries(interpretations)) {
      if (title.includes(key)) {
        return status === 'passed' ? messages.pass : messages.fail;
      }
    }

    if (status === 'passed') {
      return '✅ Test passed - meets usability requirements';
    } else if (status === 'failed') {
      return '❌ Test failed - usability requirements not met';
    } else {
      return '○ Test skipped - see reason below';
    }
  }

  private calculateTestGrade(result: TestResult, annotations: any): string {
    if (result.status === 'passed') return 'A';
    if (result.status === 'failed') return 'F';
    return 'N/A';
  }

  private printTestResult(metadata: TestMetadata) {
    const statusSymbol = metadata.status === 'passed' ? '✓' : 
                        metadata.status === 'failed' ? '✗' : '○';
    const color = metadata.status === 'passed' ? '\x1b[32m' : 
                  metadata.status === 'failed' ? '\x1b[31m' : '\x1b[33m';
    const reset = '\x1b[0m';

    console.log(`${color}${statusSymbol} ${metadata.test}${reset}`);
    console.log(`   Duration: ${metadata.duration}ms`);
    
    if (metadata.acceptableRange && Object.keys(metadata.acceptableRange).length > 0) {
      console.log(`   Acceptable: ${this.formatObject(metadata.acceptableRange)}`);
    }
    
    if (metadata.actualValues && Object.keys(metadata.actualValues).length > 0) {
      console.log(`   Actual: ${this.formatObject(metadata.actualValues)}`);
    }
    
    console.log(`   ${metadata.interpretation}`);
    
    if (metadata.skipReason) {
      console.log(`   ⊘ Skip Reason: ${metadata.skipReason}`);
    }
    
    if (metadata.screenshots.length > 0) {
      console.log(`   📸 Screenshots: ${metadata.screenshots.length}`);
    }
    
    console.log('');
  }

  private formatObject(obj: Record<string, any>): string {
    return Object.entries(obj)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
  }

  private printSummary(duration: number) {
    const total = this.results.length;
    const passed = this.results.filter(r => r.status === 'passed').length;
    const failed = this.results.filter(r => r.status === 'failed').length;
    const skipped = this.results.filter(r => r.status === 'skipped').length;
    const passRate = total > 0 ? ((passed / total) * 100).toFixed(1) : '0.0';

    console.log(`Total Duration: ${(duration / 1000).toFixed(1)}s`);
    console.log(`Total Tests: ${total}`);
    console.log(`✓ Passed: ${passed} (${passRate}%)`);
    console.log(`✗ Failed: ${failed}`);
    console.log(`○ Skipped: ${skipped}`);
  }

  private printCategoryBreakdown() {
    console.log(`\n${'─'.repeat(80)}`);
    console.log('📊 BREAKDOWN BY CATEGORY');
    console.log('─'.repeat(80));

    const categories = this.groupByCategory();
    
    for (const [category, tests] of Object.entries(categories)) {
      const passed = tests.filter(t => t.status === 'passed').length;
      const total = tests.length;
      const rate = ((passed / total) * 100).toFixed(0);
      
      console.log(`\n${category}: ${passed}/${total} (${rate}%)`);
      
      for (const test of tests) {
        const symbol = test.status === 'passed' ? '✓' : 
                      test.status === 'failed' ? '✗' : '○';
        console.log(`  ${symbol} ${test.test}`);
      }
    }
  }

  private printGradeInterpretation() {
    const total = this.results.length;
    const passed = this.results.filter(r => r.status === 'passed').length;
    const passRate = total > 0 ? (passed / total) * 100 : 0;

    console.log(`\n${'─'.repeat(80)}`);
    console.log('🎓 OVERALL GRADE');
    console.log('─'.repeat(80));

    const { grade, meaning, color, description } = this.calculateOverallGrade(passRate);

    console.log(`\n${color}Grade: ${grade} (${meaning})${'\x1b[0m'}`);
    console.log(`Pass Rate: ${passRate.toFixed(1)}%`);
    console.log(`\n${description}`);
    
    console.log(`\n📖 Grade Scale:`);
    console.log(`   A  (90-100%) = Excellent - Production ready`);
    console.log(`   B  (80-89%)  = Good - Minor improvements recommended`);
    console.log(`   C  (70-79%)  = Fair - Needs improvement`);
    console.log(`   D  (60-69%)  = Poor - Not recommended for production`);
    console.log(`   F  (<60%)    = Failing - Major redesign required`);
  }

  private calculateOverallGrade(passRate: number): { 
    grade: string; 
    meaning: string; 
    color: string; 
    description: string;
  } {
    if (passRate >= 95) {
      return {
        grade: 'A+',
        meaning: 'EXCELLENT',
        color: '\x1b[32m',
        description: '🌟 Outstanding usability - Exceeds industry standards. Ready for production.',
      };
    } else if (passRate >= 90) {
      return {
        grade: 'A',
        meaning: 'VERY GOOD',
        color: '\x1b[32m',
        description: '✅ Strong usability - Meets all standards. Production ready.',
      };
    } else if (passRate >= 85) {
      return {
        grade: 'B+',
        meaning: 'GOOD',
        color: '\x1b[32m',
        description: '👍 Good usability - Minor improvements recommended before release.',
      };
    } else if (passRate >= 80) {
      return {
        grade: 'B',
        meaning: 'ACCEPTABLE',
        color: '\x1b[33m',
        description: '⚠️ Acceptable - Some usability issues to address.',
      };
    } else if (passRate >= 75) {
      return {
        grade: 'C+',
        meaning: 'NEEDS IMPROVEMENT',
        color: '\x1b[33m',
        description: '📋 Multiple usability issues detected - Revision needed.',
      };
    } else if (passRate >= 70) {
      return {
        grade: 'C',
        meaning: 'MARGINAL',
        color: '\x1b[33m',
        description: '🔧 Significant usability problems - Major revision needed.',
      };
    } else if (passRate >= 60) {
      return {
        grade: 'D',
        meaning: 'POOR',
        color: '\x1b[31m',
        description: '🚨 Serious usability failures - Not recommended for production.',
      };
    } else {
      return {
        grade: 'F',
        meaning: 'FAILING',
        color: '\x1b[31m',
        description: '❌ CRITICAL - System has major usability problems. Requires redesign.',
      };
    }
  }

  private groupByCategory(): Record<string, TestMetadata[]> {
    const categories: Record<string, TestMetadata[]> = {};

    for (const result of this.results) {
      const category = result.category || this.inferCategory(result.test);
      
      if (!categories[category]) {
        categories[category] = [];
      }
      
      categories[category].push(result);
    }

    return categories;
  }

  private inferCategory(testName: string): string {
    const lower = testName.toLowerCase();
    
    if (lower.includes('effect')) return 'Effectiveness';
    if (lower.includes('effic')) return 'Efficiency';
    if (lower.includes('satisf') || lower.includes('sus')) return 'Satisfaction';
    if (lower.includes('learn')) return 'Learnability';
    if (lower.includes('access')) return 'Accessibility';
    if (lower.includes('error') || lower.includes('recovery')) return 'Error Recovery';
    if (lower.includes('suspicious') || lower.includes('shared') || lower.includes('forensic')) {
      return 'Domain-Specific';
    }
    if (lower.includes('analyst') || lower.includes('student')) return 'User Profiles';
    
    return 'Other';
  }

  private exportJSONReport() {
    const timestamp = this.getTimestamp();
    const outputPath = path.join(this.outputDir, 'json', `${timestamp}.json`);

    const report = {
      timestamp,
      summary: this.getSummary(),
      grade: this.calculateOverallGrade(this.getSummary().passRate),
      tests: this.results,
      categories: this.groupByCategory(),
    };

    fs.writeFileSync(outputPath, JSON.stringify(report, null, 2));
  }

  private exportMetricsCSV() {
    const timestamp = this.getTimestamp();
    const outputPath = path.join(this.outputDir, 'json', `${timestamp}.csv`);

    const headers = ['Test', 'Suite', 'Category', 'Status', 'Duration (ms)', 'Grade', 'Acceptable Range', 'Skip Reason'];
    const rows = this.results.map(r => [
      r.test,
      r.suite,
      r.category || '',
      r.status,
      r.duration.toString(),
      r.grade || '',
      JSON.stringify(r.acceptableRange || {}),
      r.skipReason || '',
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    fs.writeFileSync(outputPath, csv);
  }

  private getSummary() {
    const total = this.results.length;
    const passed = this.results.filter(r => r.status === 'passed').length;
    const failed = this.results.filter(r => r.status === 'failed').length;
    const skipped = this.results.filter(r => r.status === 'skipped').length;
    const passRate = total > 0 ? (passed / total) * 100 : 0;

    return { total, passed, failed, skipped, passRate };
  }

  private getTimestamp(): string {
    const now = new Date();
    return now.toISOString().replace(/[:.]/g, '-').slice(0, -5);
  }
}
