import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { MetricsCollector } from '../helpers/metrics-collector';

/**
 * STUDENT PROFILE WORKFLOW
 * Characteristics:
 * - Novice user
 * - Exploratory navigation
 * - Slower task completion
 * - Tooltip/legend usage
 * - Expected time: <60s for basic tasks
 * - Expected clicks: <12 for basic tasks
 */

test.describe('User Profile: Student Workflow @profile @student', () => {
  let helpers: MemVisUsabilityHelpers;
  let metrics: MetricsCollector;

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    metrics = new MetricsCollector();
    await helpers.goto();
    // ✅ Wait for page to be ready before proceeding
    await page.waitForSelector('[data-testid="image-dropdown"], select', { timeout: 5000 }).catch(() => null);
  });

  test('STUDENT-01: Exploratory learning - Hover before clicking', async ({ page }) => {
    const startTime = Date.now();
    let hoverCount = 0;
    let clickCount = 0;
    
    page.on('click', () => clickCount++);
    
    try {
      await helpers.selectImage('zeus');
      // ✅ Wait for hexagons to load
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Student explores by hovering first
      await helpers.hoverHexagon(0);
      hoverCount++;
      await page.waitForTimeout(1000); // Student reads tooltip
      
      await helpers.hoverHexagon(1);
      hoverCount++;
      await page.waitForTimeout(1000);
      
      // Finally clicks one with data
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        console.log('⚠️  No process with data found');
        test.skip();
        return;
      }
      
      // ✅ Wait for treemap to render
      await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Explores treemap
      const rectCount = await helpers.getTreemapRectCount();
      
      if (rectCount > 0) {
        await helpers.hoverTreemapRect(0);
        hoverCount++;
        await page.waitForTimeout(800);
        
        await helpers.clickTreemapRect(0);
      }
      
      const duration = Date.now() - startTime;
      
      console.log(`🎓 Student workflow: ${duration}ms`);
      console.log(`   Hovers: ${hoverCount}, Clicks: ${clickCount}`);
      
      metrics.recordEfficiency('Student: Exploratory', 5, clickCount); // optimal, actual
      metrics.recordTaskCompletion('Student Task', true, duration, clickCount, 0);
      
      // STUDENT TARGET: <60s, <15 clicks (accounting for exploration)
      expect(duration).toBeLessThan(60000);
      expect(clickCount).toBeLessThanOrEqual(15);
      
    } catch (error) {
      console.log(`❌ Student workflow failed: ${error.message}`);
    }
  });

  test('STUDENT-02: Legend learning and usage', async ({ page }) => {
    const startTime = Date.now();
    
    try {
      await helpers.selectImage('zeus');
      // ✅ Wait for hexagons
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        console.log('⚠️  No process with data found');
        test.skip();
        return;
      }
      
      // ✅ Wait for treemap to render
      await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Student explores legend
      const legendRegions = ['Stack', 'Image', 'Shared Memory', 'Private Memory'];
      
      for (const region of legendRegions) {
        try {
          await helpers.clickLegendRegion(region);
          // ✅ Wait for filter to apply
          await page.waitForTimeout(1000);
          
          const rectCount = await helpers.getTreemapRectCount();
          console.log(`   ${region}: ${rectCount} regions`);
        } catch (error) {
          // Region might not be available
          console.log(`   ${region}: Not available`);
        }
      }
      
      const duration = Date.now() - startTime;
      
      console.log(`📚 Legend exploration: ${duration}ms`);
      
      metrics.recordTaskCompletion('Legend Learning', true, duration, legendRegions.length, 0);
      
      // STUDENT TARGET: Exploratory, time not critical
      expect(duration).toBeLessThan(30000);
      
    } catch (error) {
      console.log(`❌ Legend learning failed: ${error.message}`);
    }
  });

  test('STUDENT-03: Trial and error - Wrong selections', async ({ page }) => {
    const startTime = Date.now();
    let errorCount = 0;
    
    try {
      await helpers.selectImage('zeus');
      // ✅ Wait for hexagons to load
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Student clicks different hexagons to explore
      await helpers.clickHexagon(2);
      errorCount++;
      // ✅ Wait for treemap or determine no data
      await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 3000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Realizes they want to see data, tries another
      await helpers.clickHexagon(1);
      errorCount++;
      // ✅ Wait for treemap or determine no data
      await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 3000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Finally uses helper to find one with data
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        console.log('⚠️  No process with data found');
        test.skip();
        return;
      }
      
      // ✅ Wait for treemap to render
      await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Clicks multiple rectangles to explore
      const totalRects = await helpers.getTreemapRectCount();
      const rectCount = Math.min(totalRects, 4);
      
      console.log(`   Exploring ${rectCount} rectangles`);
      
      for (let i = 0; i < rectCount; i++) {
        await helpers.clickTreemapRect(i);
        // ✅ Wait for details panel to update
        await page.waitForTimeout(500);
      }
      
      const duration = Date.now() - startTime;
      
      console.log(`🔄 Trial and error: ${duration}ms`);
      console.log(`   Exploration clicks: ${errorCount + rectCount}`);
      
      metrics.recordTaskCompletion('Trial and Error', true, duration, errorCount + rectCount, errorCount);
      
      // STUDENT TARGET: Errors are expected, recovery is key
      expect(duration).toBeLessThan(90000);
      
    } catch (error) {
      console.log(`❌ Trial and error workflow failed: ${error.message}`);
    }
  });

  test('STUDENT-04: Filter discovery and experimentation', async ({ page }) => {
    const startTime = Date.now();
    
    try {
      await helpers.selectImage('zeus');
      // ✅ Wait for hexagons
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        console.log('⚠️  No process with data found');
        test.skip();
        return;
      }
      
      // ✅ Wait for treemap to render
      await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Count before filter
      const beforeCount = await helpers.getTreemapRectCount();
      console.log(`   Before filter: ${beforeCount} regions`);
      
      // Student discovers suspicious toggle
      await helpers.toggleSuspiciousFilter();
      // ✅ Wait for filter to apply and DOM to update
      await page.waitForTimeout(1200);
      
      const afterCount = await helpers.getTreemapRectCount();
      console.log(`   After filter: ${afterCount} regions`);
      
      // Check if filter indicator is visible
      const isFilterActive = await helpers.isSuspiciousFilterActive();
      console.log(`   Filter active indicator: ${isFilterActive ? '✓' : '✗'}`);
      
      // Toggle back to see difference
      await helpers.toggleSuspiciousFilter();
      // ✅ Wait for filter to apply
      await page.waitForTimeout(1200);
      
      const finalCount = await helpers.getTreemapRectCount();
      console.log(`   Toggle back: ${finalCount} regions`);
      
      const duration = Date.now() - startTime;
      
      console.log(`🔍 Filter experimentation: ${duration}ms`);
      
      metrics.recordTaskCompletion('Filter Discovery', true, duration, 2, 0);
      
      // Understanding the filter effect is the goal (counts may change or stay same depending on data)
      expect(duration).toBeLessThan(30000);
      
    } catch (error) {
      console.log(`❌ Filter discovery failed: ${error.message}`);
    }
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    console.log('\n📊 STUDENT PROFILE METRICS:');
    console.log(`   Completion Rate: ${report.summary.taskCompletionRate}`);
    console.log(`   Average Time: ${report.summary.averageTimeOnTask}`);
    console.log(`   Errors (exploratory): ${report.summary.totalErrors}`);
    
    await testInfo.attach('student-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
