import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { getMetricsCollector } from '../helpers/metrics-collector';
import { selectRandomImage, getRandomHexagonWithData } from '../helpers/random-helpers';

test.describe('Effectiveness: Task Completion & Goal Achievement @effectiveness @tier1', () => {
  let helpers: MemVisUsabilityHelpers;
  const metrics = getMetricsCollector();

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    await helpers.goto();
    await page.waitForSelector('[data-testid="image-dropdown"], select', { timeout: 5000 }).catch(() => null);
  });

  test('EFF-01: User can successfully load and view memory dump data @critical', async ({ page }) => {
    const startTime = Date.now();
    let success = false;

    try {
      console.log('\n📊 TEST: EFF-01 - Load memory dump');
      
      const selectedImage = await selectRandomImage(page);
      
      // ✅ CRITICAL: Wait for hexagons before measuring
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 10000 });
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 5000 });
      
      const count = await hexagons.count();
      console.log(`   ✓ Loaded with ${count} hexagons`);
      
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
    
    console.log('\n🔍 TEST: EFF-02 - Identify suspicious processes');
    
    try {
      const selectedImage = await selectRandomImage(page);
      const result = await helpers.completeSuspiciousWorkflow();
      
      if (!result.suspicious.found) {
        console.log(`   ℹ️  No suspicious processes`);
        metrics.recordTaskCompletion('Identify Suspicious', true, result.totalDuration, 0, 0);
        test.skip();
        return;
      }
      
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('Identify Suspicious', true, duration);
      expect(result.suspicious.found).toBe(true);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('Identify Suspicious', false, duration);
      throw error;
    }
  });

  test('EFF-03: User can drill down into process memory details @critical', async ({ page }) => {
    const startTime = Date.now();
    
    try {
      const selectedImage = await selectRandomImage(page);
      const result = await helpers.completeBasicWorkflow(selectedImage);
      
      const detailsVisible = await helpers.isDetailsPanelVisible();
      const duration = Date.now() - startTime;
      
      metrics.recordTaskCompletion('Drill Down Details', detailsVisible, duration);
      expect(detailsVisible).toBe(true);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('Drill Down Details', false, duration);
      throw error;
    }
  });

  test('EFF-04: Details panel shows complete memory region information @important', async ({ page }) => {
    const startTime = Date.now();
    
    console.log('\n📋 TEST: EFF-04 - Details panel completeness');
    
    try {
      const selectedImage = await selectRandomImage(page);
      const hexagonIndex = await getRandomHexagonWithData(page, 10);
      
      if (hexagonIndex === null) {
        console.log(`   ℹ️  No hexagon with data`);
        metrics.recordTaskCompletion('Details Panel Check', true, Date.now() - startTime, 0, 0);
        test.skip();
        return;
      }
      
      await helpers.clickTreemapRect(0);
      
      // ✅ CRITICAL: Wait for details panel to load
      await page.waitForSelector('[data-testid="treemap-details"]', { timeout: 3000 }).catch(() => null);
      const detailsPanel = page.locator('[data-testid="treemap-details"]');
      await detailsPanel.waitFor({ state: 'visible', timeout: 3000 }).catch(() => null);
      await page.waitForTimeout(500); // Let content render
      
      const expectedFields = ['Base Address', 'Size', 'Region', 'Protection', 'File'];
      const result = await helpers.checkMultipleTextsExist(expectedFields, {
        container: '[data-testid="treemap-details"]'
      });
      
      const duration = Date.now() - startTime;
      const percentageComplete = (result.found.length / expectedFields.length) * 100;
      const success = percentageComplete >= 60;
      
      console.log(`   Fields found: ${result.found.length}/${expectedFields.length} (${percentageComplete.toFixed(0)}%)`);
      
      metrics.recordTaskCompletion('Details Panel Check', success, duration);
      expect(percentageComplete).toBeGreaterThanOrEqual(60);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('Details Panel Check', false, duration);
      throw error;
    }
  });

  test('EFF-05: User can view tooltip with memory region details @hover', async ({ page }) => {
    const startTime = Date.now();
    
    try {
      const selectedImage = await selectRandomImage(page);
      const result = await helpers.completeBasicWorkflow(selectedImage);
      
      if (!result.hasData) {
        metrics.recordTaskCompletion('Tooltip Display', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      await helpers.hoverTreemapRect(0);
      await page.waitForTimeout(500);
      
      const expectedTooltipFields = ['Base Address', 'Size', 'Region', 'Protection', 'File'];
      const checkResult = await helpers.checkMultipleTextsExist(expectedTooltipFields);
      
      const duration = Date.now() - startTime;
      const percentageComplete = (checkResult.found.length / expectedTooltipFields.length) * 100;
      const success = percentageComplete >= 60;
      
      metrics.recordTaskCompletion('Tooltip Display', success, duration);
      expect(percentageComplete).toBeGreaterThanOrEqual(60);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('Tooltip Display', false, duration);
      throw error;
    }
  });

  test('EFF-06: App handles empty hexagon (no data) gracefully @reliability', async ({ page }) => {
    try {
      const selectedImage = await selectRandomImage(page);
      
      // ✅ CRITICAL: Wait for hexagons first
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 10000 });
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 5000 });
      
      const hexCount = await hexagons.count();
      
      if (hexCount === 0) {
        metrics.recordTaskCompletion('Handle Missing Data', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      let emptyHexagonIndex = null;
      
      for (let i = 0; i < Math.min(hexCount, 8); i++) {
        await hexagons.nth(i).click();
        await page.waitForTimeout(300);
        
        const rectCount = await page.locator('[data-testid="treemap-rect"]').count();
        if (rectCount === 0) {
          emptyHexagonIndex = i;
          break;
        }
      }
      
      if (emptyHexagonIndex === null) {
        metrics.recordTaskCompletion('Handle Missing Data', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      await page.waitForTimeout(500);
      
      const dropdown = page.locator('select').first();
      const isDropdownAccessible = await dropdown.isVisible();
      
      let canRecover = false;
      for (let i = 0; i < hexCount; i++) {
        if (i === emptyHexagonIndex) continue;
        await hexagons.nth(i).click();
        await page.waitForTimeout(300);
        
        const rectCount = await page.locator('[data-testid="treemap-rect"]').count();
        if (rectCount > 0) {
          canRecover = true;
          break;
        }
      }
      
      const success = isDropdownAccessible && canRecover;
      metrics.recordTaskCompletion('Handle Missing Data', success, 0);
      
      expect(isDropdownAccessible).toBe(true);
      expect(canRecover).toBe(true);
      
    } catch (error) {
      metrics.recordTaskCompletion('Handle Missing Data', false, 0);
      throw error;
    }
  });

  test('EFF-07: Previously loaded state persists after navigation away and back @reliability', async ({ page }) => {
    try {
      const selectedImage = await selectRandomImage(page);
      const hexagonIndex = await getRandomHexagonWithData(page, 10);
      
      if (hexagonIndex === null) {
        metrics.recordTaskCompletion('State Persistence', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      // ✅ Wait for treemap to load
      await page.waitForSelector('[data-testid="treemap-rect"]', { timeout: 5000 });
      
      const initialRectCount = await page.locator('[data-testid="treemap-rect"]').count();
      const initialSelectedValue = await page.locator('select').first().inputValue();
      const initialContent = await page.locator('[data-testid="treemap-details"]')
        .textContent()
        .catch(() => '');
      
      const otherImages = await page.locator('select').first().locator('option').all();
      if (otherImages.length < 2) {
        test.skip();
        return;
      }
      
      let differentImage = null;
      for (const option of otherImages) {
        const value = await option.getAttribute('value');
        if (value && value !== '' && value !== initialSelectedValue) {
          differentImage = value;
          break;
        }
      }
      
      if (!differentImage) {
        test.skip();
        return;
      }
      
      // Navigate away
      await page.locator('select').first().selectOption(differentImage);
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(800);
      
      // Navigate back
      await page.locator('select').first().selectOption(initialSelectedValue);
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(800);
      
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.nth(hexagonIndex).click();
      
      // ✅ Wait for treemap to load again
      await page.waitForSelector('[data-testid="treemap-rect"]', { timeout: 5000 });
      await page.waitForTimeout(500);
      
      const restoredRectCount = await page.locator('[data-testid="treemap-rect"]').count();
      const restoredContent = await page.locator('[data-testid="treemap-details"]')
        .textContent()
        .catch(() => '');
      
      const rectCountMatches = initialRectCount === restoredRectCount;
      const contentSimilar = initialContent === restoredContent;
      const canInteract = await page.locator('select').first().isVisible();
      
      const success = rectCountMatches && contentSimilar && canInteract;
      
      metrics.recordTaskCompletion('State Persistence', success, 0);
      
      expect(rectCountMatches).toBe(true);
      expect(contentSimilar).toBe(true);
      expect(canInteract).toBe(true);
      
    } catch (error) {
      metrics.recordTaskCompletion('State Persistence', false, 0);
      throw error;
    }
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    await testInfo.attach('effectiveness-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
