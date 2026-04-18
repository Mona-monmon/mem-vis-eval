// This separates timing data (usability SLOs) from binary (Pass/Fail) outcomes (conformity).

// tests/helpers/usability-metrics.ts

export interface TimingMetric {
  testKey: string;
  duration: number;        // milliseconds
  benchmark?: number;      // milliseconds (e.g., 1000 for ≤1s)
  benchmarkType: string;   // "efficiency" | "error-recovery" | "learnability"
  run: number;
  timestamp: Date;
}

export interface OutcomeMetric {
  testKey: string;
  passed: boolean;
  reason?: string;
  run: number;
  timestamp: Date;
}

export class UsabilityMetricsCollector {
  private timings: TimingMetric[] = [];
  private outcomes: OutcomeMetric[] = [];
  private currentRun = 1;

  constructor(run: number = 1) {
    this.currentRun = run;
  }

  // Record timing measurement (for usability SLOs)
  recordTiming(
    testKey: string,
    duration: number,
    benchmark?: number,
    benchmarkType?: string
  ): void {
    this.timings.push({
      testKey,
      duration,
      benchmark,
      benchmarkType: benchmarkType || 'efficiency',
      run: this.currentRun,
      timestamp: new Date()
    });
  }

  // Record binary outcome (for conformity)
  recordOutcome(testKey: string, passed: boolean, reason?: string): void {
    this.outcomes.push({
      testKey,
      passed,
      reason,
      run: this.currentRun,
      timestamp: new Date()
    });
  }

  getTimings(): TimingMetric[] {
    return this.timings;
  }

  getOutcomes(): OutcomeMetric[] {
    return this.outcomes;
  }

  reset(): void {
    this.timings = [];
    this.outcomes = [];
  }

  toJSON() {
    return {
      run: this.currentRun,
      timings: this.timings,
      outcomes: this.outcomes
    };
  }
}

// Global singleton for current test run
export const metricsCollector = new UsabilityMetricsCollector();

