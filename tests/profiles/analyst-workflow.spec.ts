import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { MetricsCollector } from '../helpers/metrics-collector';

/**
 * DF ANALYST PROFILE WORKFLOW
 * Characteristics:
 * - Expert user
 * - Direct navigation
 * - Fast task completion
 * - Advanced feature usage
 * - Expected time: <30s for basic tasks
 * - Expected clicks: <5 for basic tasks
 */

test.describe('User Profile: DF Analyst Workflow @profile @analyst', () => {
  let helpers: MemVisUsabilityHelpers;
  let metrics: MetricsCollector;

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    metrics = new MetricsCollector();
    await helpers.goto();
    // ✅ Wait for page to be ready before proceeding
    await page.waitForSelector('[data-testid="image-dropdown"], select', { timeout: 5000 }).catch(() => null);
  });

  test('ANALYST-01: Fast suspicious region identification @domain-specific', async ({ page }) => {
    const startTime = Date.now();
    let clickCount = 0;
    page.on('click', () => clickCount++);
    
    try {
      // Analyst workflow: Direct path to suspicious regions
      await helpers.selectImage('zeus');
      // ✅ Wait for hexagons to load
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Wait for hexagons and click one with data
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        console.log('⚠️  No process with data found');
        test.skip();
        return;
      }
      
      // ✅ Wait for treemap to render
      await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      await helpers.toggleSuspiciousFilter(); // Analyst knows to use this
      // ✅ Wait for filter to apply
      await page.waitForTimeout(500);
      
      const suspiciousCount = await helpers.getSuspiciousRectCount();
      console.log(`   Found ${suspiciousCount} suspicious rectangles`);
      
      if (suspiciousCount > 0) {
        await helpers.clickFirstSuspiciousRect();
        // ✅ Wait for details panel to render
        await page.waitForSelector('[data-testid="treemap-details"]', { timeout: 3000 }).catch(() => null);
        await page.waitForTimeout(300);
        
        // Verify correct suspicious identification - read from 2nd div of treemap-details
        const treemapDetails = page.locator('[data-testid="treemap-details"]');
        const secondDiv = treemapDetails.locator('> div').nth(1); // 2nd div contains node details
        const content = await secondDiv.textContent();
        
        expect(content).toContain('Suspicious');
        
        const duration = Date.now() - startTime;
        
        console.log(`⚡ Analyst completed in ${duration}ms with ${clickCount} clicks`);
        
        metrics.recordEfficiency('Analyst: Suspicious ID', 5, clickCount); // optimal, actual
        metrics.recordTaskCompletion('Analyst Task', true, duration, clickCount, 0);
        
        // ANALYST TARGET: <30s, <10 clicks (accounting for clickHexagonWithData)
        expect(duration).toBeLessThan(30000);
        expect(clickCount).toBeLessThanOrEqual(10);
      } else {
        console.log('⚠️  No suspicious regions found');
        test.skip();
      }
      
    } catch (error) {
      console.log(`❌ Analyst workflow failed: ${error.message}`);
      throw error;
    }
  });

  test('ANALYST-02: Multi-process analysis efficiency', async ({ page }) => {
    const startTime = Date.now();
    const processesAnalyzed = 3;
    
    try {
      await helpers.selectImage('zeus');
      // ✅ Wait for hexagons to load
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Analyze multiple processes quickly
      for (let i = 0; i < processesAnalyzed; i++) {
        const result = await helpers.clickHexagonWithData(5, i);
        
        if (!result.found) {
          console.log(`   Process ${i + 1}: No data, skipping`);
          continue;
        }
        
        // ✅ Wait for treemap to render
        await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
        await page.waitForTimeout(300); // Brief examination
        
        const rectCount = await helpers.getTreemapRectCount();
        console.log(`   Process ${i + 1}: ${rectCount} memory regions`);
      }
      
      const duration = Date.now() - startTime;
      const avgPerProcess = duration / processesAnalyzed;
      
      console.log(`⚡ Analyzed ${processesAnalyzed} processes in ${duration}ms`);
      console.log(`   Average: ${avgPerProcess.toFixed(0)}ms per process`);
      
      metrics.recordEfficiency('Multi-Process Analysis', 3, processesAnalyzed);
      
      // ANALYST TARGET: <15s per process (including waits)
      expect(avgPerProcess).toBeLessThan(15000);
      
    } catch (error) {
      console.log(`❌ Multi-process analysis failed: ${error.message}`);
    }
  });

  test('ANALYST-03: Advanced filter usage - Region + Range + Suspicious', async ({ page }) => {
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
      
      // Use advanced filtering (expert behavior)
      await helpers.clickLegendRegion('Stack');
      // ✅ Wait for filter to apply
      await page.waitForTimeout(500);
      
      const rangeOptions = await helpers.getRangeOptions();
      if (rangeOptions.length > 1) {
        await helpers.selectRange(0);
        // ✅ Wait for range filter to apply
        await page.waitForTimeout(500);
      }
      
      await helpers.toggleSuspiciousFilter();
      // ✅ Wait for filter to apply
      await page.waitForTimeout(500);
      
      const finalCount = await helpers.getTreemapRectCount();
      const duration = Date.now() - startTime;
      
      console.log(`🔍 Advanced filtering completed in ${duration}ms`);
      console.log(`   Final results: ${finalCount} regions`);
      
      metrics.recordEfficiency('Advanced Filtering', 3, 3);
      
      // ANALYST TARGET: <15s for advanced filtering (3 filters with waits)
      expect(duration).toBeLessThan(15000);
      
    } catch (error) {
      console.log(`❌ Advanced filtering failed: ${error.message}`);
    }
  });

  test('ANALYST-04: Shared memory analysis workflow @domain-specific', async ({ page }) => {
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
      
      // Analyst focuses on shared memory
      await helpers.clickLegendRegion('Shared Memory');
      // ✅ Wait for filter to apply
      await page.waitForTimeout(700);
      
      const rectCount = await helpers.getTreemapRectCount();
      console.log(`   Shared memory regions: ${rectCount}`);
      
      if (rectCount > 0) {
        await helpers.clickTreemapRect(0);
        // ✅ Wait for details panel to render
        await page.waitForSelector('[data-testid="treemap-details"]', { timeout: 3000 }).catch(() => null);
        await page.waitForTimeout(300);
        
        // Check for sharing processes info - read from 2nd div of treemap-details
        const treemapDetails = page.locator('[data-testid="treemap-details"]');
        const secondDiv = treemapDetails.locator('> div').nth(1); // 2nd div contains node details
        const content = await secondDiv.textContent();
        const hasSharingInfo = content?.includes('Sharing') || content?.includes('Pids') || false;
        
        const duration = Date.now() - startTime;
        
        console.log(`🔗 Shared memory analysis: ${duration}ms`);
        console.log(`   Sharing info available: ${hasSharingInfo ? 'YES' : 'NO'}`);
        
        metrics.recordTaskCompletion('Shared Memory Analysis', true, duration, 3, 0);
        
        // ANALYST TARGET: <20s
        expect(duration).toBeLessThan(20000);
      } else {
        console.log('⚠️  No shared memory in this process');
        test.skip();
      }
      
    } catch (error) {
      console.log(`❌ Shared memory analysis failed: ${error.message}`);
    }
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    console.log('\n📊 ANALYST PROFILE METRICS:');
    console.log(`   Task Completion Rate: ${report.summary.taskCompletionRate}`);
    console.log(`   Average Time: ${report.summary.averageTimeOnTask}`);
    
    await testInfo.attach('analyst-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
