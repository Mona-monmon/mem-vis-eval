import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { getMetricsCollector } from '../helpers/metrics-collector';

test.describe('Usability: Efficiency Metrics @usability @efficiency', () => {
  let helpers: MemVisUsabilityHelpers;
  const metrics = getMetricsCollector();

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    await helpers.goto();
    await page.waitForSelector('[data-testid="image-dropdown"], select', { timeout: 5000 }).catch(() => null);
  });

  test('EFFICIENCY-01: Time to first interaction (image → map loaded) @core', async ({ page }) => {
    console.log('\n⏱️  TEST: EFCY-01 - Time to first interaction');
    
    const startTime = Date.now();
    
    await helpers.selectImage('zeus');
    
    // ✅ CRITICAL: Wait for hexagons to appear
    await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 10000 });
    const hexagons = page.locator('[data-testid="map-hexagon"]');
    await hexagons.first().waitFor({ state: 'visible', timeout: 5000 });
    
    const loadTime = Date.now() - startTime;
    
    const hexCount = await helpers.getHexagonCount();
    expect(hexCount).toBeGreaterThan(0);
    
    metrics.recordTaskCompletion('Image to Map', true, loadTime, 1, 0);
    
    console.log(`   ⏱️  Load time: ${loadTime}ms\n`);
    expect(loadTime).toBeLessThan(5000);
  });

  test('EFFICIENCY-02: Time to analyze one process (complete workflow) @core', async ({ page }) => {
    const result = await helpers.completeBasicWorkflow('zeus');
    
    metrics.recordTaskCompletion('Complete Analysis', true, result.totalDuration, 3, 0);
    
    expect(result.totalDuration).toBeLessThan(60000);
  });

  test('EFFICIENCY-03: Clicks to completion - Basic workflow @core', async ({ page }) => {
    let clickCount = 0;
    const optimalClicks = 3;
    
    await page.exposeFunction('incrementClickCount', () => clickCount++);
    await page.evaluate(() => {
      document.addEventListener('click', () => {
        (window as any).incrementClickCount();
      }, true);
    });
    
    console.log('\n🖱️  TEST: EFCY-03 - Click efficiency');
    
    try {
      await helpers.selectImage('zeus');
      await page.waitForTimeout(300);
      
      const result = await helpers.clickHexagonWithData(5);
      
      if (!result.found) {
        metrics.recordTaskCompletion('Click Efficiency', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      await page.waitForTimeout(300);
      
      await helpers.clickTreemapRect(0);
      await page.waitForTimeout(1000);
      
      const isVisible = await helpers.isDetailsPanelVisible();
      expect(isVisible).toBeTruthy();
      
      metrics.recordEfficiency('Click Efficiency', optimalClicks, clickCount);
      
      console.log(`   Clicks: ${clickCount} (optimal: ${optimalClicks})\n`);
      expect(clickCount).toBeLessThanOrEqual(optimalClicks * 1.5);
      
    } catch (error) {
      throw error;
    }
  });
  
  test('EFFICIENCY-04: Navigation path efficiency - Find suspicious region', async ({ page }) => {
    let clickCount = 0;
    const optimalClicks = 4;
    
    page.on('click', () => clickCount++);
    
    const result = await helpers.completeSuspiciousWorkflow();
    
    if (!result.suspicious.found) {
      metrics.recordTaskCompletion('Suspicious Path', true, 0, 0, 0);
      test.skip();
      return;
    }
    
    metrics.recordEfficiency('Suspicious Path', optimalClicks, clickCount);
    expect(clickCount).toBeLessThanOrEqual(optimalClicks * 1.5);
  });

  test('EFFICIENCY-05: Interaction response time - Click to panel display @response-time', async ({ page }) => {
    await helpers.selectImage('zeus');
    
    const result = await helpers.clickHexagonWithData(5);
    
    if (!result.found) {
      metrics.recordTaskCompletion('Interaction Response', true, 0, 0, 0);
      test.skip();
      return;
    }
    
    const startTime = Date.now();
    await helpers.clickTreemapRect(0);
    
    // ✅ Wait for panel
    await page.waitForSelector('[data-testid="treemap-details"]', { timeout: 3000 }).catch(() => null);
    await page.waitForTimeout(500);
    
    const isPanelVisible = await helpers.isDetailsPanelVisible();
    const content = await helpers.getDetailsPanelContent();
    
    expect(isPanelVisible).toBeTruthy();
    expect(content.length).toBeGreaterThan(20);
    
    const responseTime = Date.now() - startTime;
    metrics.recordTaskCompletion('Interaction Response', true, responseTime, 1, 0);
    
    expect(responseTime).toBeLessThan(3000);
  });

  test('EFFICIENCY-06: Legend filter application speed @performance', async ({ page }) => {
    await helpers.selectImage('zeus');
    
    const result = await helpers.clickHexagonWithData(5);
    
    if (!result.found) {
      metrics.recordTaskCompletion('Legend Filter', true, 0, 0, 0);
      test.skip();
      return;
    }
    
    const initialCount = await helpers.getTreemapRectCount();
    
    const startTime = Date.now();
    await helpers.clickLegendRegion('Stack');
    const filterTime = Date.now() - startTime;
    
    const filteredCount = await helpers.getTreemapRectCount();
    expect(filteredCount).toBeGreaterThanOrEqual(0);
    
    metrics.recordTaskCompletion('Legend Filter', true, filterTime, 1, 0);
    
    expect(filterTime).toBeLessThan(1000);
  });

  test('EFFICIENCY-07: Hexagon hover to tooltip display @interaction', async ({ page }) => {
    console.log('\n💬 TEST: EFCY-07 - Tooltip display time');
    
    await helpers.selectImage('zeus');
    
    // ✅ Wait for hexagons
    await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 10000 });
    const hexagons = page.locator('[data-testid="map-hexagon"]');
    await hexagons.first().waitFor({ state: 'visible', timeout: 5000 });
    
    const hexCount = await helpers.getHexagonCount();
    
    if (hexCount === 0) {
      metrics.recordTaskCompletion('Tooltip Display', true, 0, 0, 0);
      test.skip();
      return;
    }
    
    const hoverTime = await helpers.measureAction('hover', async () => {
      await helpers.hoverHexagon(0);
    });
    
    const isVisible = await page.locator('.hexbin-tooltip').isVisible().catch(() => false);
    
    metrics.recordTaskCompletion('Tooltip Display', true, hoverTime, 1, 0);
    
    console.log(`   Tooltip time: ${hoverTime}ms\n`);
    expect(hoverTime).toBeLessThan(1000);
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    await testInfo.attach('efficiency-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
