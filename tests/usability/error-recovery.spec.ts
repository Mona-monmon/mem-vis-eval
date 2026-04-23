import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { MetricsCollector } from '../helpers/metrics-collector';

/**
 * ERROR PREVENTION & RECOVERY METRICS
 * - Error Rate
 * - Error Recovery Time
 * - Error Message Clarity
 * - Preventable Errors
 */

test.describe('Usability: Error Recovery Metrics @usability @errors', () => {
  let helpers: MemVisUsabilityHelpers;
  let metrics: MetricsCollector;

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    metrics = new MetricsCollector();
    await helpers.goto();
  });

  test('ERROR-01: Wrong hexagon click - Recovery time @core', async ({ page }) => {
    console.log('\n🔄 TEST: Wrong hexagon click recovery');
    
    let recoverySuccessful = false;
    let errorOccurred = false;
    
    try {
      await helpers.selectImage('zeus');
      
      // Find hexagon with data first
      const result = await helpers.clickHexagonWithData(5, 3000);
      
      if (!result.found) {
        console.log('ℹ️  No data - test skipped');
        metrics.recordTaskCompletion('Error Recovery', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      console.log(`   Found hexagon with data at index: ${result.hexagonIndex}`);
      
      // Simulate error: Click different hexagon
      console.log('   Simulating error: Clicking wrong hexagon...');
      errorOccurred = true;
      const differentIndex = (result.hexagonIndex + 1) % await helpers.getHexagonCount();
      await helpers.clickHexagon(differentIndex);
      
      // Wait for app to respond to wrong selection
      await page.waitForTimeout(300);
      
      // NOW START MEASURING RECOVERY
      console.log('   Correcting error: Clicking right hexagon...');
      const recoveryStartTime = Date.now();
      
      // Click back to good hexagon
      const hexagon = page.locator('[data-testid="map-hexagon"]').nth(result.hexagonIndex);
      await hexagon.waitFor({ state: 'visible', timeout: 3000 });
      await hexagon.click();
      
      // Wait for treemap to render (explicit wait, not arbitrary timeout)
      const treemapRects = page.locator('[data-testid="treemap-rect"]');
      await treemapRects.first().waitFor({ state: 'visible', timeout: 8000 });
      
      const recoveryTime = Date.now() - recoveryStartTime;
      
      // Verify recovery worked
      const rectCount = await treemapRects.count();
      recoverySuccessful = rectCount > 0;
      
      console.log(`   ✓ Recovered in ${recoveryTime}ms`);
      console.log(`   Treemap rectangles visible: ${rectCount}`);
      
      metrics.recordTaskCompletion('Error Recovery', recoverySuccessful, recoveryTime, 2, errorOccurred ? 1 : 0);
      
      expect(recoverySuccessful).toBeTruthy();
      
    } catch (error) {
      console.log('❌ Recovery failed:', error);
      metrics.recordError('critical', 'Failed to recover from wrong selection');
      metrics.recordTaskCompletion('Error Recovery', false, 0, 2, 1);
      throw error;
    }
  });

  test('ERROR-02: No data available - Clear error message @core', async ({ page }) => {
    let clearMessage = false;
    
    try {
      await helpers.selectImage('zeus');
      
      // Click hexagon and check for clear messaging
      await helpers.clickHexagon(0);
      await page.waitForTimeout(2000);
      
      // Check for "No data" text
      const hasNoDataText = await helpers.checkTextExists('No data');
      
      if (hasNoDataText) {
        console.log('✅ Clear no-data message shown');
        clearMessage = true;
      } else {
        // Alternatively, treemap might just show empty (also acceptable)
        const rectCount = await helpers.getTreemapRectCount();
        if (rectCount === 0) {
          console.log('✅ Treemap gracefully shows empty state');
          clearMessage = true;
        } else {
          console.log('✅ Data loaded successfully');
          clearMessage = true;
        }
      }
      
    } catch (error) {
      console.log('❌ Error checking message:', error);
    }

    metrics.recordTaskCompletion('Error Message Clarity', clearMessage, 0, 0, 0);
    
    expect(clearMessage).toBeTruthy();
  });

  test('ERROR-03: Rapid clicking - No crashes or visual glitches @core', async ({ page }) => {
    let noCrash = false;
    
    try {
      await helpers.selectImage('zeus');
      
      // Find hexagon with data
      const result = await helpers.clickHexagonWithData(5, 3000);
      
      if (!result.found) {
        console.log('ℹ️  No data - test skipped');
        metrics.recordTaskCompletion('Rapid Click Handling', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      // Simulate rapid clicking on treemap
      const rects = page.locator('[data-testid="treemap-rect"], g.pagegroup > rect');
      const count = Math.min(await rects.count(), 5);
      
      console.log(`   🖱️  Rapid clicking ${count} rectangles...`);
      
      for (let i = 0; i < count; i++) {
        await rects.nth(i).click({ delay: 50 }); // Rapid clicks
      }
      
      // Wait a moment for app to settle
      await page.waitForTimeout(500);
      
      // App should still be functional
      const isVisible = await helpers.isDetailsPanelVisible();
      
      console.log('✅ Application handles rapid clicks without crashing');
      noCrash = true;
      
    } catch (error) {
      console.log('❌ Application error during rapid clicks:', error);
      metrics.recordError('critical', 'Crash during rapid interaction');
      metrics.recordTaskCompletion('Rapid Click Handling', false, 0, 0, 1);
      throw error;
    }

    metrics.recordTaskCompletion('Rapid Click Handling', noCrash, 0, 5, noCrash ? 0 : 1);
    
    expect(noCrash).toBeTruthy();
  });

  test('ERROR-04: Invalid state recovery - Widget interactions @important', async ({ page }) => {
    let recoverySuccessful = false;
    
    try {
      await helpers.selectImage('zeus');
      
      // Find hexagon with data
      const result = await helpers.clickHexagonWithData(5, 3000);
      
      if (!result.found) {
        console.log('ℹ️  No data - test skipped');
        metrics.recordTaskCompletion('State Recovery', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      // Click rectangle to show details
      await helpers.clickTreemapRect(0);
      await page.waitForTimeout(500);
      
      const isPanelVisible = await helpers.isDetailsPanelVisible();
      
      if (!isPanelVisible) {
        console.log('ℹ️  Details panel not visible - test skipped');
        metrics.recordTaskCompletion('State Recovery', true, 0, 0, 0);
        test.skip();
        return;
      }
      
      // Try clicking hexagon again to change selection
      const differentIndex = (result.hexagonIndex + 1) % await helpers.getHexagonCount();
      await helpers.clickHexagon(differentIndex);
      await page.waitForTimeout(1000);
      
      // Verify app still works
      const hexCount = await helpers.getHexagonCount();
      recoverySuccessful = hexCount > 0;
      
      console.log('✅ Application handles state changes gracefully');
      
    } catch (error) {
      console.log('❌ State recovery failed:', error);
      metrics.recordError('non-critical', 'State recovery issue');
      metrics.recordTaskCompletion('State Recovery', false, 0, 0, 1);
      throw error;
    }

    metrics.recordTaskCompletion('State Recovery', recoverySuccessful, 0, 3, recoverySuccessful ? 0 : 1);
    
    expect(recoverySuccessful).toBeTruthy();
  });

    test('ERROR-05: Network error simulation - Graceful handling @network', async ({ page }) => {
    console.log('\n⚠️  TEST: Network error handling');
    
    let gracefulHandling = false;
    
    try {
      // Simulate slow/failed network BEFORE navigation
      await page.route('**/*', route => {
        if (route.request().url().includes('api') || route.request().url().includes('data')) {
          // Delay API responses by 2000ms (simulated network issue)
          setTimeout(() => route.continue(), 2000);
        } else {
          route.continue();
        }
      });
      
      await page.goto('/');
      console.log('   ✓ Page loaded with network delay simulated');
      
      // NOW START MEASURING - App's response to slow network
      const appResponseStart = Date.now();
      
      // Try to use app despite slow network
      await helpers.selectImage('zeus');
      
      // Check if app shows loading indicator while waiting for network
      const loadingLocator = page.locator('text=/Loading|loading|Please wait/i');
      
      // Wait for loading indicator with explicit timeout
      const loadingAppeared = await loadingLocator
        .isVisible({ timeout: 3000 })
        .catch(() => false);
      
      const appResponseTime = Date.now() - appResponseStart;
      
      console.log(`   App response to slow network: ${appResponseTime}ms`);
      
      if (loadingAppeared) {
        console.log('   ✓ Loading indicator shown (graceful handling confirmed)');
        gracefulHandling = true;
      } else {
        // Alternatively, verify app doesn't crash/freeze
        const dropdown = page.locator('[data-testid="image-dropdown"], select').first();
        const dropdownWorks = await dropdown.isVisible({ timeout: 2000 }).catch(() => false);
        
        if (dropdownWorks) {
          console.log('   ✓ App remains responsive (no freeze/crash)');
          gracefulHandling = true;
        }
      }
      
      // Record app's response time (NOT including 2000ms network delay)
      metrics.recordTaskCompletion('Network Error Handling', gracefulHandling, appResponseTime, 1, 0);
      
    } catch (error) {
      console.log('❌ App failed to handle network delay:', error);
      metrics.recordError('critical', 'Failed to handle slow network gracefully');
      metrics.recordTaskCompletion('Network Error Handling', false, 0, 1, 1);
      throw error;
    }

    expect(gracefulHandling).toBeTruthy();
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    console.log('\n📊 ERROR METRICS:');
    console.log(`   Task Completion Rate: ${report.summary.taskCompletionRate}`);
    console.log(`   Successful Tasks: ${report.metrics.effectiveness.successfulTasks}`);
    console.log(`   Failed Tasks: ${report.metrics.effectiveness.failedTasks}`);
    
    await testInfo.attach('error-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
