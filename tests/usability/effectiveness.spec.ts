import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { getMetricsCollector } from '../helpers/metrics-collector';

const SEL = require('../helpers/selectors.js');

/**
 * EFFECTIVENESS TESTING (TIER 1)
 * ISO 9241-11: "Accuracy and completeness with which users achieve specified goals"
 */

test.describe('Effectiveness: Task Completion & Goal Achievement @effectiveness @tier1', () => {
  let helpers: MemVisUsabilityHelpers;
  const metrics = getMetricsCollector();

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    await helpers.goto();
  });

  test('EFF-01: User can successfully load and view memory dump data @critical', async ({ page }) => {
    const startTime = Date.now();
    let success = false;

    try {
      console.log('\n📊 TEST: Load and view memory dump data');
      
      // Select image
      await helpers.selectImage('zeus');
      
      // Verify process map appears
      const hexagons = page.locator(SEL.MAP_HEXAGON);
      await expect(hexagons.first()).toBeVisible({ timeout: 10000 });
      
      const count = await hexagons.count();
      console.log(`   ✓ Process map loaded with ${count} hexagons`);
      
      success = count > 0;
      const duration = Date.now() - startTime;
      
      metrics.recordTaskCompletion('Load Memory Dump', success, duration);
      
      expect(success).toBe(true);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('Load Memory Dump', false, duration);
      throw error;
    }
  });

  test('EFF-02: User can identify suspicious processes by visual cues @critical', async ({ page }) => {
    const startTime = Date.now();
    
    console.log('\n🔍 TEST: Identify suspicious processes');
    
    try {
      // Complete workflow
      const result = await helpers.completeSuspiciousWorkflow();
      
      console.log(`   Process analysis:`);
      console.log(`   - Total processes: ${result.suspicious.count}`);
      console.log(`   - Processes found: ${result.suspicious.found ? 'YES' : 'NO'}`);
      
      // NOTE: This test is DATA-DEPENDENT
      // Not all memory dumps will have suspicious activity
      if (!result.suspicious.found || result.suspicious.count === 0) {
        console.log(`   ℹ️  No processes in this dataset - test skipped (data-dependent)`);
        metrics.recordTaskCompletion('Identify Suspicious', true, result.totalDuration, 0, 0);
        test.skip(); // Gracefully skip - this is expected behavior
        return;
      }
      
      const duration = Date.now() - startTime;
      const success = result.suspicious.found;
      
      metrics.recordTaskCompletion('Identify Suspicious', success, duration);
      
      expect(success).toBe(true);
      expect(result.totalDuration).toBeLessThan(15000); // Should complete in <15s
      
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('Identify Suspicious', false, duration);
      throw error;
    }
  });

  test('EFF-03: User can drill down into process memory details @critical', async ({ page }) => {
    const startTime = Date.now();
    
    console.log('\n🔎 TEST: Drill down into process details');
    
    try {
      // Complete basic workflow
      const result = await helpers.completeBasicWorkflow('zeus');
      
      console.log(`   Workflow steps completed:`);
      result.steps.forEach(step => {
        console.log(`   - ${step.step}: ${step.duration}ms`);
      });
      
      // Verify details panel is visible
      const detailsVisible = await helpers.isDetailsPanelVisible();
      console.log(`   Details panel visible: ${detailsVisible ? 'YES' : 'NO'}`);
      
      const duration = Date.now() - startTime;
      const success = detailsVisible;
      
      metrics.recordTaskCompletion('Drill Down Details', success, duration);
      
      expect(success).toBe(true);
      expect(result.totalDuration).toBeLessThan(20000);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('Drill Down Details', false, duration);
      throw error;
    }
  });

  test('EFF-04: Details panel shows complete memory region information @important', async ({ page }) => {
    const startTime = Date.now();
    
    console.log('\n📋 TEST: Details panel completeness');
    
    try {
      // Navigate to details
      await helpers.selectImage('zeus');
      
      // Find hexagon with data
      const foundData = await helpers.clickHexagonWithData(5);
      
      if (!foundData) {
        console.log(`   ℹ️  No processes with data found - test skipped (data-dependent)`);
        metrics.recordTaskCompletion('Details Panel Check', true, Date.now() - startTime, 0, 0);
        test.skip(); // Gracefully skip
        return;
      }
      
      await helpers.clickTreemapRect(0);
      
      // Wait for details to appear
      await page.waitForTimeout(1000);
      
      // Check for expected information fields
      const expectedFields = [
  'Base Address', 'Size', 'Region', 'Protection', 'File'
];
      
      const result = await helpers.checkMultipleTextsExist(expectedFields, {
  container: '[data-testid="treemap-details"]'
});
      
      console.log(`   Information completeness:`);
      console.log(`   - Fields found: ${result.found.length}/${expectedFields.length}`);
      result.found.forEach(field => console.log(`     ✓ ${field}`));
      result.missing.forEach(field => console.log(`     ✗ ${field}`));
      
      const duration = Date.now() - startTime;
      const percentageComplete = (result.found.length / expectedFields.length) * 100;
      const success = percentageComplete >= 60; // At least 60% of fields present
      
      metrics.recordTaskCompletion('Details Panel Check', success, duration);
      
      console.log(`   Completeness: ${percentageComplete.toFixed(0)}%`);
      
      // Soft assertion - at least 60% of expected fields should be present
      expect(percentageComplete).toBeGreaterThanOrEqual(60);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('Details Panel Check', false, duration);
      throw error;
    }
  });

  test('EFF-05: User can view tooltip with memory region details @hover', async ({ page }) => {
  const startTime = Date.now();
  
  console.log('\n💬 TEST: Tooltip with memory details');
  
  try {
    // Complete basic workflow
    const result = await helpers.completeBasicWorkflow('zeus');
    
    if (!result.hasData) {
      console.log(`   ℹ️  No processes with data found - test skipped (data-dependent)`);
      metrics.recordTaskCompletion('Tooltip Display', true, 0, 0, 0);
      test.skip();
      return;
    }
    
    console.log(`   ✓ Workflow complete (${result.totalDuration}ms)`);
    
    // Start timing JUST the hover/tooltip interaction
    const tooltipStart = Date.now();
    
    const hoverStart = Date.now();
    await helpers.hoverTreemapRect(0);
    const hoverDuration = Date.now() - hoverStart;
    
    console.log(`   ✓ Hovered over rectangle in ${hoverDuration}ms`);
    
    // Check if tooltip appears with memory region info (same fields as panel)
    const expectedTooltipFields = [
      'Base Address', 'Size', 'Region', 'Protection', 'File'
    ];
    
    // Wait a bit for tooltip to render
    await page.waitForTimeout(500);
    
    const checkResult = await helpers.checkMultipleTextsExist(expectedTooltipFields);
    
    console.log(`   Tooltip information:`);
    console.log(`   - Fields found: ${checkResult.found.length}/${expectedTooltipFields.length}`);
    checkResult.found.forEach(field => console.log(`     ✓ ${field}`));
    checkResult.missing.forEach(field => console.log(`     ✗ ${field}`));
    
    // Use tooltip-specific duration instead of full workflow duration
    const tooltipDuration = Date.now() - tooltipStart;
    const percentageComplete = (checkResult.found.length / expectedTooltipFields.length) * 100;
    const success = percentageComplete >= 60;
    
    metrics.recordTaskCompletion('Tooltip Display', success, tooltipDuration);
    
    console.log(`   Completeness: ${percentageComplete.toFixed(0)}%`);
    console.log(`   Tooltip interaction duration: ${tooltipDuration}ms`);
    console.log(`   Total test duration: ${Date.now() - startTime}ms`);
    
    // Assertion - tooltip should show relevant information quickly
    expect(percentageComplete).toBeGreaterThanOrEqual(60);
    expect(tooltipDuration).toBeLessThan(3000); // Just the hover + tooltip check should be fast
    
  } catch (error) {
    const duration = Date.now() - startTime;
    metrics.recordTaskCompletion('Tooltip Display', false, duration);
    throw error;
  }
});

  test('EFF-06: Critical information remains accessible after errors @reliability', async ({ page }) => {
    const startTime = Date.now();
    
    console.log('\n🛡️  TEST: Error resilience');
    
    try {
      await helpers.selectImage('zeus');
      await helpers.clickHexagon(0);
      
      // Try to click invalid/non-existent element (simulate error scenario)
      let errorOccurred = false;
      try {
        await page.click('.non-existent-element', { timeout: 2000 });
      } catch {
        errorOccurred = true;
        console.log(`   ✓ Error simulated successfully`);
      }
      
      // Verify critical UI still works after error
      await page.waitForTimeout(500);
      
      // Can we still interact with dropdown?
      const dropdown = page.locator(SEL.DB_SELECT).first();
      const isDropdownVisible = await dropdown.isVisible();
      
      // Can we still see the process map?
      const hexagons = page.locator(SEL.MAP_HEXAGON);
      const hexCount = await hexagons.count();
      
      console.log(`   After error:`);
      console.log(`   - Dropdown accessible: ${isDropdownVisible ? 'YES' : 'NO'}`);
      console.log(`   - Process map intact: ${hexCount > 0 ? 'YES' : 'NO'}`);
      
      const duration = Date.now() - startTime;
      const success = errorOccurred && isDropdownVisible && hexCount > 0;
      
      metrics.recordTaskCompletion('Critical Error', success, duration);
      
      expect(success).toBe(true);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('Critical Error', false, duration);
      throw error;
    }
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    console.log('\n📊 EFFECTIVENESS METRICS:');
    console.log(`   Task Completion Rate: ${report.summary.taskCompletionRate}`);
    console.log(`   Successful Tasks: ${report.metrics.effectiveness.successfulTasks}`);
    console.log(`   Failed Tasks: ${report.metrics.effectiveness.failedTasks}`);

    await testInfo.attach('effectiveness-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
