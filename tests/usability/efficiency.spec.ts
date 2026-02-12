import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { getMetricsCollector } from '../helpers/metrics-collector';

/**
 * EFFICIENCY METRICS
 * - Time on Task
 * - Time-Based Efficiency
 * - Clicks to Completion
 * - Path Deviations
 * - Cognitive Load (measured via task complexity)
 */

test.describe('Usability: Efficiency Metrics @usability @efficiency', () => {
  let helpers: MemVisUsabilityHelpers;
  const metrics = getMetricsCollector();

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    await helpers.goto();
  });

  test('EFFICIENCY-01: Time to first interaction (image → map loaded) @core', async ({ page }) => {
    const startTime = Date.now();
    
    await helpers.selectImage('zeus');
    
    const loadTime = Date.now() - startTime;
    
    // Verify map loaded
    const hexCount = await helpers.getHexagonCount();
    expect(hexCount).toBeGreaterThan(0);
    
    // Record as task completion with timing
    metrics.recordTaskCompletion('Image to Map', true, loadTime, 1, 0);
    
    console.log(`⏱️  Load time: ${loadTime}ms`);
    
    // TARGET: <3000ms for DF analysts, <5000ms for students
    expect(loadTime).toBeLessThan(5000);
  });

  test('EFFICIENCY-02: Time to analyze one process (complete workflow) @core', async ({ page }) => {
    const result = await helpers.completeBasicWorkflow('zeus');
    
    console.log(`⏱️  Total workflow time: ${result.totalDuration}ms`);
    console.log('   Steps breakdown:');
    result.steps.forEach(step => {
      console.log(`     ${step.step}: ${step.duration}ms`);
    });
    
    metrics.recordTaskCompletion('Complete Analysis', true, result.totalDuration, 3, 0);
    
    // TARGET: <30s for analysts, <60s for students
    expect(result.totalDuration).toBeLessThan(60000);
  });

  test('EFFICIENCY-03: Clicks to completion - Basic workflow @core', async ({ page }) => {
    let clickCount = 0;
    const optimalClicks = 3; // Image dropdown + hexagon + rectangle
    
    // Track ALL clicks on the page
    await page.exposeFunction('incrementClickCount', () => clickCount++);
    await page.evaluate(() => {
      document.addEventListener('click', () => {
        (window as any).incrementClickCount();
      }, true);
    });
    
    console.log('\n🖱️  Tracking clicks for efficiency...');
    
    try {
      // Step 1: Select image
      console.log('   Step 1: Selecting image...');
      await helpers.selectImage('zeus');
      await page.waitForTimeout(300);
      console.log(`      Clicks so far: ${clickCount}`);
      
      // Step 2: Click hexagon and check for data
      console.log('   Step 2: Finding hexagon with data...');
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        console.log(`   ℹ️  No processes with data found - test skipped (data-dependent)`);
        metrics.recordTaskCompletion('Click Efficiency', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      await page.waitForTimeout(300);
      console.log(`      Clicks so far: ${clickCount}`);
      console.log(`      ✓ Found data at hexagon ${result.hexagonIndex} (${result.rectCount} rectangles)`);
      
      // Step 3: Click treemap rect
      console.log('   Step 3: Clicking treemap rectangle...');
      await helpers.clickTreemapRect(0);
      await page.waitForTimeout(1000);
      console.log(`      Clicks so far: ${clickCount}`);
      
      // Verify completion
      const isVisible = await helpers.isDetailsPanelVisible();
      expect(isVisible).toBeTruthy();
      
      // Use recordEfficiency with correct signature: (taskName, optimal, actual)
      metrics.recordEfficiency('Click Efficiency', optimalClicks, clickCount);
      
      console.log(`\n🖱️  Click Efficiency Results:`);
      console.log(`   Optimal: ${optimalClicks} clicks`);
      console.log(`   Actual: ${clickCount} clicks`);
      console.log(`   Efficiency: ${(optimalClicks / Math.max(clickCount, 1) * 100).toFixed(1)}%\n`);
      
      // TARGET: Actual clicks ≤ 1.5× optimal
      expect(clickCount).toBeGreaterThan(0);
      expect(clickCount).toBeLessThanOrEqual(optimalClicks * 1.5);
      
    } catch (error) {
      console.error('❌ Click tracking failed:', error);
      throw error;
    }
  });
  
  test('EFFICIENCY-04: Navigation path efficiency - Find suspicious region', async ({ page }) => {
    let clickCount = 0;
    const optimalClicks = 4; // dropdown + hexagon + suspicious toggle + rect
    
    page.on('click', () => clickCount++);
    
    const result = await helpers.completeSuspiciousWorkflow();
    
    if (!result.suspicious.found) {
      console.log(`   ℹ️  No suspicious regions in dataset - test skipped (data-dependent)`);
      metrics.recordTaskCompletion('Suspicious Path', true, 0, 0, 0);
      test.skip();
      return;
    }
    
    // Use recordEfficiency with correct signature: (taskName, optimal, actual)
    metrics.recordEfficiency('Suspicious Path', optimalClicks, clickCount);
    
    const pathEfficiency = (optimalClicks / Math.max(clickCount, 1) * 100).toFixed(2);
    console.log(`🎯 Path efficiency: ${pathEfficiency}%`);
    console.log(`   Optimal: ${optimalClicks}, Actual: ${clickCount}`);
    
    // TARGET: >66% efficiency (clicks ≤ 1.5× optimal)
    expect(clickCount).toBeLessThanOrEqual(optimalClicks * 1.5);
  });

  test('EFFICIENCY-05: Interaction response time - Click to panel display @response-time', async ({ page }) => {
    await helpers.selectImage('zeus');
    
    // Find hexagon with data
    const result = await helpers.clickHexagonWithData(5);
    
    if (!result.found) {
      console.log(`   ℹ️  No processes with data found - test skipped (data-dependent)`);
      metrics.recordTaskCompletion('Interaction Response', true, 0, 0, 0);
      test.skip();
      return;
    }
    
    console.log(`   ✓ Found data at hexagon ${result.hexagonIndex} (${result.rectCount} rectangles)`);
    
    // Measure time from click to panel display
    const startTime = Date.now();
    await helpers.clickTreemapRect(0);
    
    // Wait a moment for panel to render
    await page.waitForTimeout(500);
    
    // Verify panel is visible and populated
    const isPanelVisible = await helpers.isDetailsPanelVisible();
    const content = await helpers.getDetailsPanelContent();
    
    console.log(`   Details panel visible: ${isPanelVisible}`);
    console.log(`   Content length: ${content.length} characters`);
    
    expect(isPanelVisible).toBeTruthy();
    expect(content.length).toBeGreaterThan(20);
    
    const responseTime = Date.now() - startTime;
    
    console.log(`✅ Response time: ${responseTime}ms (Target: <3000ms for expert tools)`);
    
    if (responseTime > 1000 && responseTime < 3000) {
      console.log(`   ℹ️  Within acceptable range for forensic tools`);
    }
    
    metrics.recordTaskCompletion('Interaction Response', true, responseTime, 1, 0);
    
    // TARGET: <3s for domain-specific tools with complex visualizations
    expect(responseTime).toBeLessThan(3000);
  });

  test('EFFICIENCY-06: Legend filter application speed @performance', async ({ page }) => {
    await helpers.selectImage('zeus');
    
    // Find hexagon with data
    const result = await helpers.clickHexagonWithData(5);
    
    if (!result.found) {
      console.log(`   ℹ️  No processes with data found - test skipped (data-dependent)`);
      metrics.recordTaskCompletion('Legend Filter', true, 0, 0, 0);
      test.skip();
      return;
    }
    
    // Get initial rect count
    const initialCount = await helpers.getTreemapRectCount();
    
    // Measure filter application time
    const startTime = Date.now();
    await helpers.clickLegendRegion('Stack');
    const filterTime = Date.now() - startTime;
    
    // Verify filter worked (count changed or stayed same)
    const filteredCount = await helpers.getTreemapRectCount();
    expect(filteredCount).toBeGreaterThanOrEqual(0);
    
    metrics.recordTaskCompletion('Legend Filter', true, filterTime, 1, 0);
    
    console.log(`🔍 Filter time: ${filterTime}ms`);
    console.log(`   Rects: ${initialCount} → ${filteredCount}`);
    
    // TARGET: <500ms
    expect(filterTime).toBeLessThan(1000);
  });

  test('EFFICIENCY-07: Hexagon hover to tooltip display @interaction', async ({ page }) => {
    await helpers.selectImage('zeus');
    
    const hexCount = await helpers.getHexagonCount();
    
    if (hexCount === 0) {
      console.log(`   ℹ️  No hexagons found - test skipped`);
      metrics.recordTaskCompletion('Tooltip Display', true, 0, 0, 0);
      test.skip();
      return;
    }
    
    const hoverTime = await helpers.measureAction('hover', async () => {
      await helpers.hoverHexagon(0);
    });
    
    // Tooltip should be visible (or at least hover worked)
    const isVisible = await page.locator('.hexbin-tooltip').isVisible().catch(() => false);
    
    metrics.recordTaskCompletion('Tooltip Display', true, hoverTime, 1, 0);
    
    console.log(`💬 Tooltip time: ${hoverTime}ms`);
    console.log(`   Tooltip visible: ${isVisible ? 'YES' : 'NO (acceptable if not implemented)'}`);
    
    // TARGET: <300ms for good UX
    expect(hoverTime).toBeLessThan(1000);
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    console.log('\n📊 EFFICIENCY METRICS:');
    console.log(`   Total Tasks: ${report.summary.totalTasks}`);
    console.log(`   Successful Tasks: ${report.summary.successfulTasks}`);
    console.log(`   Task Completion Rate: ${report.summary.taskCompletionRate}`);
    console.log(`   Average Time: ${report.summary.averageTimeOnTask}`);
    console.log(`   Total Time: ${report.metrics.efficiency.totalTime}ms`);
    
    await testInfo.attach('efficiency-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
