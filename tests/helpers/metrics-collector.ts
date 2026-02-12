export interface TaskMetric {
  taskName: string;
  success: boolean;
  duration: number;
  steps: number;
  errors: number;
  timestamp: Date;
}

export interface AccessibilityMetric {
  testName: string;
  critical: number;
  serious: number;
  moderate: number;
  minor: number;
  timestamp: Date;
}

export class MetricsCollector {
  private metrics: TaskMetric[] = [];
  private errorLog: Array<{ severity: string; message: string }> = [];
  private accessibilityMetrics: AccessibilityMetric[] = [];

  recordTaskCompletion(
    taskName: string,
    success: boolean,
    duration: number,
    steps: number = 0,
    errors: number = 0
  ) {
    this.metrics.push({
      taskName,
      success,
      duration,
      steps,
      errors,
      timestamp: new Date()
    });
  }

  recordEfficiency(taskName: string, optimal: number, actual: number) {
    const efficiency = optimal / Math.max(actual, 1);
    this.metrics.push({
      taskName,
      success: actual <= optimal * 1.5,
      duration: 0,
      steps: actual,
      errors: 0,
      timestamp: new Date()
    });
  }

  recordError(severity: string, message: string) {
    this.errorLog.push({ severity, message });
  }

  recordTaskSuccess(taskName: string, duration: number, steps: number = 1) {
    this.recordTaskCompletion(taskName, true, duration, steps, 0);
  }

  recordTaskFailure(taskName: string, duration: number, errors: number = 1) {
    this.recordTaskCompletion(taskName, false, duration, 1, errors);
  }

  recordAccessibility(
    testName: string,
    violations: { critical: number; serious: number; moderate: number; minor: number }
  ) {
    this.accessibilityMetrics.push({
      testName,
      critical: violations.critical,
      serious: violations.serious,
      moderate: violations.moderate,
      minor: violations.minor,
      timestamp: new Date()
    });
  }

  generateReport() {
    const totalTasks = this.metrics.length;
    const successfulTasks = this.metrics.filter(m => m.success).length;
    const failedTasks = this.metrics.filter(m => !m.success).length;
    const totalTime = this.metrics.reduce((sum, m) => sum + m.duration, 0);
    const totalErrors = this.metrics.reduce((sum, m) => sum + m.errors, 0);

    // Calculate accessibility metrics
    const totalA11yTests = this.accessibilityMetrics.length;
    const totalCritical = this.accessibilityMetrics.reduce((sum, m) => sum + m.critical, 0);
    const totalSerious = this.accessibilityMetrics.reduce((sum, m) => sum + m.serious, 0);
    const totalModerate = this.accessibilityMetrics.reduce((sum, m) => sum + m.moderate, 0);
    const totalMinor = this.accessibilityMetrics.reduce((sum, m) => sum + m.minor, 0);
    
    const passedA11yTests = this.accessibilityMetrics.filter(m => 
      m.critical === 0 && m.serious === 0
    ).length;

    const a11yScore = totalA11yTests > 0 
      ? ((passedA11yTests / totalA11yTests) * 100).toFixed(1) + '%'
      : 'N/A';

    return {
      summary: {
        totalTasks,
        successfulTasks,
        taskCompletionRate: totalTasks > 0 ? `${((successfulTasks / totalTasks) * 100).toFixed(1)}%` : '0%',
        averageTimeOnTask: totalTasks > 0 ? `${(totalTime / totalTasks).toFixed(0)}ms` : '0ms',
        totalErrors,
        errorRate: totalTasks > 0 ? `${((totalErrors / totalTasks) * 100).toFixed(1)}%` : '0%',
        accessibilityScore: a11yScore
      },
      metrics: {
        effectiveness: {
          successfulTasks,
          failedTasks,
          completionRate: totalTasks > 0 ? (successfulTasks / totalTasks) * 100 : 0
        },
        efficiency: {
          averageTime: totalTasks > 0 ? totalTime / totalTasks : 0,
          totalTime
        },
        accessibility: {
          totalTests: totalA11yTests,
          passed: passedA11yTests,
          failed: totalA11yTests - passedA11yTests,
          critical: totalCritical,
          serious: totalSerious,
          moderate: totalModerate,
          minor: totalMinor
        }
      },
      tasks: this.metrics,
      errors: this.errorLog,
      accessibilityTests: this.accessibilityMetrics
    };
  }

  getMetrics() {
    return this.metrics;
  }

  getAccessibilityMetrics() {
    return this.accessibilityMetrics;
  }

  reset() {
    this.metrics = [];
    this.errorLog = [];
    this.accessibilityMetrics = [];
  }
}

// Singleton instance
let instance: MetricsCollector | null = null;

export function getMetricsCollector(): MetricsCollector {
  if (!instance) {
    instance = new MetricsCollector();
  }
  return instance;
}

export function resetMetricsCollector(): void {
  if (instance) {
    instance.reset();
  }
  instance = null;
}
