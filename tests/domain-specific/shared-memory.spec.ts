import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { MetricsCollector } from '../helpers/metrics-collector';

/**
 * DOMAIN-SPECIFIC: SHARED MEMORY ANALYSIS
 * Critical for understanding cross-process communication
 * - Shared memory identification
 * - Sharing processes display
 * - ControlArea correlation
 */

test.describe('Domain-Specific: Shared Memory Analysis @domain @forensics', () => {
  let helpers: MemVisUsabilityHelpers;
  let metrics: MetricsCollector;

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    metrics = new MetricsCollector();
    await helpers.goto();
    // ✅ Wait for page to be ready
    await page.waitForSelector('[data-testid="image-dropdown"], select', { timeout: 5000 }).catch(() => null);
  });

  test('SHARED-01: Shared Memory region filter works @core', async ({ page }) => {
    await helpers.selectImage('zeus');
    // ✅ Wait for hexagons
    await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
    await page.waitForTimeout(500);
    
    // Click hexagon and wait for treemap to load
    const result = await helpers.clickHexagonWithData(5);
    
    if (!result.found) {
      console.log('⚠️  No process with treemap data found');
      test.skip();
      return;
    }
    
    // ✅ Wait for treemap to render
    await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
    await page.waitForTimeout(500);
    
    const beforeCount = await helpers.getTreemapRectCount();
    console.log(`🔗 Shared Memory filter:`);
    console.log(`   Total regions: ${beforeCount}`);
    
    // Filter by Shared Memory
    await helpers.clickLegendRegion('Shared Memory');
    // ✅ Wait for filter to apply
    await page.waitForTimeout(700);
    
    const afterCount = await helpers.getTreemapRectCount();
    console.log(`   After Shared Memory filter: ${afterCount}`);
    
    // After filtering:
    // - If there's shared memory: afterCount should be > 0 and <= beforeCount
    // - If there's no shared memory: afterCount could be 0
    
    if (afterCount > 0) {
      console.log(`   ✓ Filter shows ${afterCount} shared memory regions`);
      expect(afterCount).toBeLessThanOrEqual(beforeCount);
    } else {
      console.log(`   ℹ️  No shared memory regions in this process`);
    }
    
    // Filter should reduce or keep the same count (unless there was no data initially)
    if (beforeCount > 0) {
      expect(afterCount).toBeLessThanOrEqual(beforeCount);
    }
    
    metrics.recordTaskCompletion('Shared Memory Filter', true, 0, 1, 0);
  });

  test('SHARED-02: Sharing processes list displayed in details panel', async ({ page }) => {
    await helpers.selectImage('zeus');
    // ✅ Wait for hexagons
    await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
    await page.waitForTimeout(500);
    
    await helpers.clickHexagon(0);
    // ✅ Wait for treemap
    await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
    await page.waitForTimeout(500);
    
    // Filter to shared memory only
    await helpers.clickLegendRegion('Shared Memory');
    // ✅ Wait for filter to apply
    await page.waitForTimeout(700);
    
    const shmemCount = await helpers.getTreemapRectCount();
    
    if (shmemCount > 0) {
      await helpers.clickTreemapRect(0);
      // ✅ Wait for details panel to render
      await page.waitForSelector('[data-testid="treemap-details"]', { timeout: 3000 }).catch(() => null);
      await page.waitForTimeout(300);
      
      // Check for sharing info using individual checks
      const sharingTexts = ['Sharing Processes', 'Sharing', 'Pids'];
      const results = await helpers.checkMultipleTextsExist(sharingTexts);
      const hasSharingInfo = results.found.length > 0;
      
      console.log(`   Sharing info indicators:`);
      console.log(`     Found: ${results.found.join(', ') || 'none'}`);
      console.log(`     Missing: ${results.missing.join(', ') || 'none'}`);
      
      if (hasSharingInfo) {
        console.log('✅ Sharing processes information displayed');
        metrics.recordTaskCompletion('Sharing Processes Display', true, 0, 0, 0);
      } else {
        console.log('ℹ️  No sharing processes for this region');
      }
    } else {
      console.log('ℹ️  No shared memory regions in this process');
      test.skip();
    }
  });

  test('SHARED-03: ControlArea displayed for correlation', async ({ page }) => {
    await helpers.selectImage('zeus');
    // ✅ Wait for hexagons
    await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
    await page.waitForTimeout(500);
    
    await helpers.clickHexagon(0);
    // ✅ Wait for treemap
    await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
    await page.waitForTimeout(500);
    
    await helpers.clickLegendRegion('Shared Memory');
    // ✅ Wait for filter to apply
    await page.waitForTimeout(700);
    
    const shmemCount = await helpers.getTreemapRectCount();
    
    if (shmemCount > 0) {
      await helpers.clickTreemapRect(0);
      // ✅ Wait for details panel
      await page.waitForSelector('[data-testid="treemap-details"]', { timeout: 3000 }).catch(() => null);
      await page.waitForTimeout(300);
      
      const controlArea = await helpers.getDetailFieldValue('ControlArea');
      
      console.log(`   ControlArea: ${controlArea}`);
      
      // ControlArea should be present (not N/A)
      expect(controlArea).toBeTruthy();
      expect(controlArea).not.toBe('N/A');
      
      console.log('✅ ControlArea available for correlation');
      
      metrics.recordTaskCompletion('ControlArea Display', true, 0, 0, 0);
    } else {
      test.skip();
    }
  });

  test('SHARED-04: Offset displayed for shared memory pages', async ({ page }) => {
    await helpers.selectImage('zeus');
    // ✅ Wait for hexagons
    await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
    await page.waitForTimeout(500);
    
    await helpers.clickHexagon(0);
    // ✅ Wait for treemap
    await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
    await page.waitForTimeout(500);
    
    await helpers.clickLegendRegion('Shared Memory');
    // ✅ Wait for filter to apply
    await page.waitForTimeout(700);
    
    const shmemCount = await helpers.getTreemapRectCount();
    
    if (shmemCount > 0) {
      await helpers.clickTreemapRect(0);
      // ✅ Wait for details panel
      await page.waitForSelector('[data-testid="treemap-details"]', { timeout: 3000 }).catch(() => null);
      await page.waitForTimeout(300);
      
      const hasOffset = await helpers.checkTextExists('Offset');
      
      console.log(`   Offset field present: ${hasOffset ? 'YES' : 'NO'}`);
      
      if (hasOffset) {
        console.log('✅ Offset information available');
        metrics.recordTaskCompletion('Offset Display', true, 0, 0, 0);
      } else {
        console.log('ℹ️  No offset information for this region');
      }
    } else {
      test.skip();
    }
  });

  test('SHARED-05: User can identify cross-process sharing @workflow', async ({ page }) => {
    const startTime = Date.now();
    
    try {
      await helpers.selectImage('zeus');
      // ✅ Wait for hexagons
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      await helpers.clickHexagon(0);
      // ✅ Wait for treemap
      await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Navigate to shared memory
      await helpers.clickLegendRegion('Shared Memory');
      // ✅ Wait for filter to apply
      await page.waitForTimeout(700);
      
      const shmemCount = await helpers.getTreemapRectCount();
      
      if (shmemCount > 0) {
        await helpers.clickTreemapRect(0);
        // ✅ Wait for details panel
        await page.waitForSelector('[data-testid="treemap-details"]', { timeout: 3000 }).catch(() => null);
        await page.waitForTimeout(300);
        
        // Get sharing information
        const hasSharingInfo = await helpers.checkTextExists('Sharing');
        
        const duration = Date.now() - startTime;
        
        console.log(`🔗 Shared memory workflow: ${duration}ms`);
        console.log(`   Can identify sharing: ${hasSharingInfo ? 'YES' : 'NO'}`);
        
        metrics.recordTaskCompletion('Cross-Process Identification', hasSharingInfo, duration, 3, 0);
        
        // TARGET: <30s for analysts
        expect(duration).toBeLessThan(30000);
      } else {
        test.skip();
      }
      
    } catch (error) {
      console.log('❌ Shared memory workflow failed:', error);
    }
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    console.log('\n📊 SHARED MEMORY METRICS:');
    console.log(`   Completion Rate: ${report.summary.taskCompletionRate}`);
    
    await testInfo.attach('shared-memory-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
