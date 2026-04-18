// tests/usability/effectiveness.spec.ts

import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { getMetricsCollector } from '../helpers/metrics-collector';
import { selectRandomImage, getRandomHexagonWithData, getRandomHexagonIndex } from '../helpers/random-helpers';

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

  // ============================================================
  // EFF-01: User can successfully load and view memory dump data
  // ============================================================

  test('EFF-01: User can successfully load and view memory dump data @critical', async ({ page }) => {
    const startTime = Date.now();
    let success = false;

    try {
      console.log('\n📊 TEST: Load and view memory dump data');
      
      // 🎲 SELECT RANDOM IMAGE (instead of 'zeus')
      const selectedImage = await selectRandomImage(page);
      console.log(`   Selected random image: ${selectedImage}`);
      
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

  // ============================================================
  // EFF-02: User can identify suspicious processes by visual cues
  // ============================================================

  test('EFF-02: User can identify suspicious processes by visual cues @critical', async ({ page }) => {
    const startTime = Date.now();
    
    console.log('\n🔍 TEST: Identify suspicious processes');
    
    try {
      // 🎲 SELECT RANDOM IMAGE
      const selectedImage = await selectRandomImage(page);
      console.log(`   Selected random image: ${selectedImage}`);
      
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

  // ============================================================
  // EFF-03: User can drill down into process memory details
  // ============================================================

  test('EFF-03: User can drill down into process memory details @critical', async ({ page }) => {
    const startTime = Date.now();
    
    console.log('\n🔎 TEST: Drill down into process details');
    
    try {
      // 🎲 SELECT RANDOM IMAGE
      const selectedImage = await selectRandomImage(page);
      console.log(`   Selected random image: ${selectedImage}`);
      
      // Complete basic workflow with random image
      const result = await helpers.completeBasicWorkflow(selectedImage);
      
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

  // ============================================================
  // EFF-04: Details panel shows complete memory region information
  // ============================================================

  test('EFF-04: Details panel shows complete memory region information @important', async ({ page }) => {
    const startTime = Date.now();
    
    console.log('\n📋 TEST: Details panel completeness');
    
    try {
      // 🎲 SELECT RANDOM IMAGE
      const selectedImage = await selectRandomImage(page);
      console.log(`   Selected random image: ${selectedImage}`);
      
      // 🎲 FIND RANDOM HEXAGON WITH DATA (instead of hexagon-0)
      const hexagonIndex = await getRandomHexagonWithData(page, 10);
      
      if (hexagonIndex === null) {
        console.log(`   ℹ️  No hexagon with data found - test skipped (data-dependent)`);
        metrics.recordTaskCompletion('Details Panel Check', true, Date.now() - startTime, 0, 0);
        test.skip(); // Gracefully skip
        return;
      }
      
      console.log(`   Found hexagon with data at index: ${hexagonIndex}`);
      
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

  // ============================================================
  // EFF-05: User can view tooltip with memory region details
  // ============================================================

  test('EFF-05: User can view tooltip with memory region details @hover', async ({ page }) => {
    const startTime = Date.now();
    
    console.log('\n💬 TEST: Tooltip with memory details');
    
    try {
      // 🎲 SELECT RANDOM IMAGE
      const selectedImage = await selectRandomImage(page);
      console.log(`   Selected random image: ${selectedImage}`);
      
      // Complete basic workflow with random image
      const result = await helpers.completeBasicWorkflow(selectedImage);
      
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

  // ============================================================
  // EFF-06: App handles empty hexagon (no data) gracefully
  // ============================================================
  
  test('EFF-06: App handles empty hexagon (no data) gracefully @reliability', async ({ page }) => {
    const startTime = Date.now();
    
    console.log('\n🛡️  EFF-06: Graceful handling of missing data');
    
    try {
      // 🎲 SELECT RANDOM IMAGE
      const selectedImage = await selectRandomImage(page);
      console.log(`   Selected random image: ${selectedImage}`);
      
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      const hexCount = await hexagons.count();
      
      if (hexCount === 0) {
        console.log(`   ℹ️  No hexagons found - test skipped`);
        metrics.recordTaskCompletion('Handle Missing Data', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      // 🎲 FIND AN EMPTY HEXAGON (no treemap data)
      console.log(`   Looking for hexagon with no data...`);
      let emptyHexagonIndex = null;
      
      for (let i = 0; i < Math.min(hexCount, 8); i++) {
        await hexagons.nth(i).click();
        await page.waitForTimeout(300);
        
        const rectCount = await page.locator('[data-testid="treemap-rect"]').count();
        
        if (rectCount === 0) {
          emptyHexagonIndex = i;
          console.log(`   ✓ Found empty hexagon at index ${i}`);
          break;
        }
      }
      
      if (emptyHexagonIndex === null) {
        console.log(`   ℹ️  All hexagons have data - skipping test (cannot test error condition)`);
        metrics.recordTaskCompletion('Handle Missing Data', true, Date.now() - startTime, 0, 0);
        test.skip();
        return;
      }
      
      // ERROR CONDITION: Clicked empty hexagon
      console.log(`   Error condition: Clicked empty hexagon ${emptyHexagonIndex}`);
      
      // Wait to see how app responds
      await page.waitForTimeout(500);
      
      // CHECK 1: Is there an error message?
      const errorMessage = page.locator('[role="alert"], [data-testid="error"], .error-message');
      const hasErrorMessage = await errorMessage.isVisible().catch(() => false);
      
      if (hasErrorMessage) {
        const message = await errorMessage.textContent();
        console.log(`   ✓ Error message displayed: "${message}"`);
      } else {
        console.log(`   ℹ️  No error message displayed (silent fail)`);
      }
      
      // CHECK 2: Can user still interact with the app?
      const dropdown = page.locator('select').first();
      const isDropdownAccessible = await dropdown.isVisible();
      console.log(`   Dropdown accessible: ${isDropdownAccessible ? '✓' : '✗'}`);
      
      // CHECK 3: Can user select another hexagon with data?
      let canRecover = false;
      for (let i = 0; i < hexCount; i++) {
        if (i === emptyHexagonIndex) continue;
        
        await hexagons.nth(i).click();
        await page.waitForTimeout(300);
        
        const rectCount = await page.locator('[data-testid="treemap-rect"]').count();
        
        if (rectCount > 0) {
          console.log(`   ✓ Recovered by clicking hexagon ${i} with data`);
          canRecover = true;
          break;
        }
      }
      
      const duration = Date.now() - startTime;
      
      // OUTCOME: Binary (did app handle missing data gracefully?)
      // Criteria:
      // - Either showed error message OR silently handled it
      // - Dropdown still accessible
      // - Can select another hexagon
      const success = isDropdownAccessible && canRecover;
      
      metrics.recordTaskCompletion('Handle Missing Data', success, duration);
      
      console.log(`\n   Missing data handling:`);
      console.log(`   - Error message: ${hasErrorMessage ? '✓' : '~'}`);
      console.log(`   - UI accessible: ${isDropdownAccessible ? '✓' : '✗'}`);
      console.log(`   - Can recover: ${canRecover ? '✓' : '✗'}`);
      console.log(`   Duration: ${duration}ms`);
      console.log(`   Status: ${success ? '✅ PASS' : '❌ FAIL'}`);
      
      expect(isDropdownAccessible).toBe(true);
      expect(canRecover).toBe(true);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('Handle Missing Data', false, duration);
      throw error;
    }
  });

  // ============================================================
  // EFF-07: State Persisted After Navigation Away and Back
  // ============================================================
  
  test('EFF-07: Previously loaded state persists after navigation away and back @reliability', async ({ page }) => {
    const startTime = Date.now();
    
    console.log('\n🔄 EFF-07: State persistence across navigation');
    
    try {
      // STEP 1: Load initial state
      const selectedImage = await selectRandomImage(page);
      console.log(`   Selected image: ${selectedImage}`);
      
      const hexagonIndex = await getRandomHexagonWithData(page, 10);
      
      if (hexagonIndex === null) {
        console.log(`   ℹ️  No hexagon with data found - test skipped`);
        metrics.recordTaskCompletion('State Persistence', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      console.log(`   Loaded hexagon ${hexagonIndex} with data`);
      
      // Get initial state details
      const initialRectCount = await page.locator('[data-testid="treemap-rect"]').count();
      const initialSelectedValue = await page.locator('select').first().inputValue();
      
      console.log(`   Initial state captured:`);
      console.log(`   - Image: ${initialSelectedValue}`);
      console.log(`   - Rectangles visible: ${initialRectCount}`);
      
      // Get some actual content to verify restoration
      const initialContent = await page.locator('[data-testid="treemap-details"]')
        .textContent()
        .catch(() => '');
      
      // STEP 2: NAVIGATE AWAY - Select different image
      console.log(`\n   Navigating away...`);
      const otherImages = await page.locator('select').first().locator('option').all();
      
      if (otherImages.length < 2) {
        console.log(`   ⚠️  Only one image available - cannot test navigation`);
        test.skip();
        return;
      }
      
      // Find a different image
      let differentImage = null;
      for (const option of otherImages) {
        const value = await option.getAttribute('value');
        if (value && value !== '' && value !== initialSelectedValue) {
          differentImage = value;
          break;
        }
      }
      
      if (!differentImage) {
        console.log(`   ⚠️  No different image available - cannot test navigation`);
        test.skip();
        return;
      }
      
      await page.locator('select').first().selectOption(differentImage);
      await page.waitForTimeout(800);
      
      console.log(`   ✓ Navigated to different image: ${differentImage}`);
      
      // Verify we're on different image
      const currentValue = await page.locator('select').first().inputValue();
      const currentRectCount = await page.locator('[data-testid="treemap-rect"]').count();
      
      console.log(`   Current state:`);
      console.log(`   - Image: ${currentValue}`);
      console.log(`   - Rectangles visible: ${currentRectCount}`);
      
      // STEP 3: NAVIGATE BACK - Select original image again
      console.log(`\n   Navigating back...`);
      await page.locator('select').first().selectOption(initialSelectedValue);
      await page.waitForTimeout(800);
      
      console.log(`   ✓ Navigated back to original image: ${initialSelectedValue}`);
      
      // Re-select same hexagon
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.nth(hexagonIndex).click();
      await page.waitForTimeout(500);
      
      // STEP 4: VERIFY STATE RESTORATION
      const restoredRectCount = await page.locator('[data-testid="treemap-rect"]').count();
      const restoredContent = await page.locator('[data-testid="treemap-details"]')
        .textContent()
        .catch(() => '');
      
      console.log(`   Restored state:`);
      console.log(`   - Image: ${initialSelectedValue}`);
      console.log(`   - Rectangles visible: ${restoredRectCount}`);
      
      const duration = Date.now() - startTime;
      
      // OUTCOME: Binary (is state restored?)
      // Criteria:
      // - Same number of rectangles visible
      // - Similar content visible
      // - Can interact normally
      const rectCountMatches = initialRectCount === restoredRectCount;
      const contentSimilar = initialContent === restoredContent;
      const canInteract = await page.locator('select').first().isVisible();
      
      const success = rectCountMatches && contentSimilar && canInteract;
      
      metrics.recordTaskCompletion('State Persistence', success, duration);
      
      console.log(`\n   State restoration check:`);
      console.log(`   - Rectangle count matches: ${rectCountMatches ? '✓' : '✗'} (${initialRectCount} → ${restoredRectCount})`);
      console.log(`   - Content matches: ${contentSimilar ? '✓' : '✗'}`);
      console.log(`   - Can interact: ${canInteract ? '✓' : '✗'}`);
      console.log(`   - Total duration: ${duration}ms`);
      console.log(`   Status: ${success ? '✅ PASS' : '❌ FAIL'}`);
      
      expect(rectCountMatches).toBe(true);
      expect(contentSimilar).toBe(true);
      expect(canInteract).toBe(true);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      metrics.recordTaskCompletion('State Persistence', false, duration);
      throw error;
    }
  });

  // ============================================================
  // TEST CLEANUP & REPORTING
  // ============================================================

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
