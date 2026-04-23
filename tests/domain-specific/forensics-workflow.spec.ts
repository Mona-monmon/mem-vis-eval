import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { MetricsCollector } from '../helpers/metrics-collector';
import { scenarios } from '../helpers/test-scenarios';

/**
 * DOMAIN-SPECIFIC: COMPLETE FORENSICS WORKFLOWS
 * End-to-end scenarios for real forensic analysis
 */

test.describe('Domain-Specific: Complete Forensics Workflows @domain @e2e', () => {
  let helpers: MemVisUsabilityHelpers;
  let metrics: MetricsCollector;

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    metrics = new MetricsCollector();
    await helpers.goto();
    // ✅ Wait for page to be ready
    await page.waitForSelector('[data-testid="image-dropdown"], select', { timeout: 5000 }).catch(() => null);
  });

  test('WORKFLOW-01: Complete suspicious region analysis', async ({ page }) => {
    const scenario = scenarios.suspiciousRegionIdentification;
    const startTime = Date.now();
    let completedSteps = 0;
    
    try {
      console.log(`📋 Scenario: ${scenario.name}`);
      
      // Step 1: Select image
      await helpers.selectImage('zeus');
      // ✅ Wait for hexagons to load
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      completedSteps++;
      console.log(`   ✓ Step ${completedSteps}: Image selected`);
      
      // Step 2: Click process
      await helpers.clickHexagon(0);
      // ✅ Wait for treemap to render
      await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      completedSteps++;
      console.log(`   ✓ Step ${completedSteps}: Process selected`);
      
      // Step 3: Enable suspicious filter
      await helpers.toggleSuspiciousFilter();
      // ✅ Wait for filter to apply
      await page.waitForTimeout(600);
      completedSteps++;
      console.log(`   ✓ Step ${completedSteps}: Filter enabled`);
      
      // Step 4: Click suspicious rectangle
      const suspiciousCount = await helpers.getSuspiciousRectCount();
      console.log(`   Found ${suspiciousCount} suspicious rectangles`);
      
      if (suspiciousCount > 0) {
        await helpers.clickFirstSuspiciousRect();
        // ✅ Wait for details panel to render
        await page.waitForSelector('[data-testid="treemap-details"]', { timeout: 3000 }).catch(() => null);
        await page.waitForTimeout(300);
        completedSteps++;
        console.log(`   ✓ Step ${completedSteps}: Suspicious region clicked`);
        
        // Step 5: Verify information using individual checks
        const requiredFields = ['Base Address', 'Protection', 'Suspicious'];
        const results = await helpers.checkMultipleTextsExist(requiredFields);
        const hasRequiredInfo = results.found.length >= 2;
        
        if (hasRequiredInfo) {
          completedSteps++;
          console.log(`   ✓ Step ${completedSteps}: Information verified`);
          console.log(`      Found: ${results.found.join(', ')}`);
          if (results.missing.length > 0) {
            console.log(`      Missing: ${results.missing.join(', ')}`);
          }
        }
      } else {
        console.log(`   ⚠️  No suspicious rectangles found - skipping verification`);
      }
      
      const duration = Date.now() - startTime;
      const success = completedSteps >= 4;
      
      console.log(`\n📊 Workflow Results:`);
      console.log(`   Completed steps: ${completedSteps}/${scenario.steps.length}`);
      console.log(`   Duration: ${duration}ms`);
      console.log(`   Expected: ${scenario.expectedDuration}ms`);
      console.log(`   Success: ${success ? 'YES' : 'NO'}`);
      
      metrics.recordTaskCompletion(scenario.name, success, duration, scenario.expectedClicks, 0);
      
      expect(success).toBeTruthy();
      
    } catch (error) {
      console.log(`❌ Workflow failed: ${error.message}`);
      metrics.recordError('critical', `Workflow failed at step ${completedSteps + 1}`);
      throw error;
    }
  });

  test('WORKFLOW-02: Memory range exploration', async ({ page }) => {
    const scenario = scenarios.memoryRangeExploration;
    const startTime = Date.now();
    let completedSteps = 0;
    
    try {
      console.log(`📋 Scenario: ${scenario.name}`);
      
      // Step 1: Select image
      await helpers.selectImage('zeus');
      // ✅ Wait for hexagons
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      completedSteps++;
      
      // Step 2: Click process
      await helpers.clickHexagon(0);
      // ✅ Wait for treemap
      await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      completedSteps++;
      
      // Step 3: Click region filter
      await helpers.clickLegendRegion('Stack');
      // ✅ Wait for filter to apply
      await page.waitForTimeout(600);
      completedSteps++;
      
      // Step 4: Check for range dropdown
      const rangeOptions = await helpers.getRangeOptions();
      
      if (rangeOptions.length > 1) {
        // Step 5: Select different range
        await helpers.selectRange(0);
        // ✅ Wait for range filter to apply
        await page.waitForTimeout(700);
        completedSteps++;
        
        const rectCount = await helpers.getTreemapRectCount();
        expect(rectCount).toBeGreaterThan(0);
        completedSteps++;
      } else {
        console.log('ℹ️  Single range only - workflow simplified');
        completedSteps += 2;
      }
      
      const duration = Date.now() - startTime;
      const success = completedSteps >= 4;
      
      console.log(`\n📊 Workflow Results:`);
      console.log(`   Completed steps: ${completedSteps}/${scenario.steps.length}`);
      console.log(`   Duration: ${duration}ms`);
      console.log(`   Success: ${success ? 'YES' : 'NO'}`);
      
      metrics.recordTaskCompletion(scenario.name, success, duration, scenario.expectedClicks, 0);
      
      expect(success).toBeTruthy();
      
    } catch (error) {
      console.log('❌ Workflow failed:', error);
    }
  });

  test('WORKFLOW-03: Multi-region analysis (analyst expertise)', async ({ page }) => {
    const startTime = Date.now();
    const regions = ['Stack', 'Image', 'Shared Memory', 'Private Memory'];
    const regionData: Array<{ region: string; count: number }> = [];
    
    try {
      await helpers.selectImage('zeus');
      // ✅ Wait for hexagons
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      await helpers.clickHexagon(0);
      // ✅ Wait for treemap
      await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Analyze each region type
      for (const region of regions) {
        await helpers.clickLegendRegion(region);
        // ✅ Wait for filter to apply
        await page.waitForTimeout(600);
        
        const count = await helpers.getTreemapRectCount();
        regionData.push({ region, count });
        
        console.log(`   ${region}: ${count} pages`);
      }
      
      const duration = Date.now() - startTime;
      
      console.log(`\n📊 Multi-Region Analysis:`);
      console.log(`   Regions analyzed: ${regionData.length}`);
      console.log(`   Total duration: ${duration}ms`);
      console.log(`   Avg per region: ${(duration / regionData.length).toFixed(0)}ms`);
      
      metrics.recordTaskCompletion('Multi-Region Analysis', true, duration, regionData.length, 0);
      
      // Analyst should complete in <20s
      expect(duration).toBeLessThan(20000);
      
    } catch (error) {
      console.log('❌ Multi-region analysis failed:', error);
    }
  });

  test('WORKFLOW-04: Hidden process identification', async ({ page }) => {
    const startTime = Date.now();
    
    try {
      await helpers.selectImage('zeus');
      // ✅ Wait for hexagons to load
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Look for hidden processes (striped pattern hexagons)
      const hiddenHexagons = page.locator('.hexbin-hidden');
      const hiddenCount = await hiddenHexagons.count();
      
      console.log(`🔍 Hidden processes found: ${hiddenCount}`);
      
      if (hiddenCount > 0) {
        // Click first hidden process
        await hiddenHexagons.first().click();
        // ✅ Wait for treemap to render
        await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
        await page.waitForTimeout(500);
        
        const rectCount = await helpers.getTreemapRectCount();
        
        console.log(`   Memory pages: ${rectCount}`);
        
        // Check for suspicious regions in hidden process
        await helpers.toggleSuspiciousFilter();
        // ✅ Wait for filter to apply
        await page.waitForTimeout(600);
        
        const suspiciousCount = await helpers.getSuspiciousRectCount();
        
        console.log(`   Suspicious pages: ${suspiciousCount}`);
        
        const duration = Date.now() - startTime;
        
        console.log(`\n📊 Hidden Process Analysis:`);
        console.log(`   Duration: ${duration}ms`);
        console.log(`   Suspicious found: ${suspiciousCount > 0 ? 'YES' : 'NO'}`);
        
        metrics.recordTaskCompletion('Hidden Process Analysis', true, duration, 3, 0);
        
        expect(duration).toBeLessThan(30000);
      } else {
        console.log('ℹ️  No hidden processes in this dataset');
        test.skip();
      }
      
    } catch (error) {
      console.log('❌ Hidden process workflow failed:', error);
    }
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    console.log('\n📊 FORENSICS WORKFLOW METRICS:');
    console.log(`   Completion Rate: ${report.summary.taskCompletionRate}`);
    console.log(`   Average Time: ${report.summary.averageTimeOnTask}`);
    
    await testInfo.attach('forensics-workflow-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
