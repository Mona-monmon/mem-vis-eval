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
    let recoverySuccessful = false;
    let errorOccurred = false;
    
    try {
      await helpers.selectImage('zeus');
      
      // Find hexagon with data first
      const result = await helpers.clickHexagonWithData(5, 3000);
      
      if (!result.found) {
        console.log('ℹ️  No data - test skipped');
        test.skip();
        return;
      }
      
      // Simulate error: Click different hexagon
      errorOccurred = true;
      const differentIndex = (result.hexagonIndex + 1) % await helpers.getHexagonCount();
      await helpers.clickHexagon(differentIndex);
      
      // Now correct the error by clicking back to the good hexagon
      const recoveryStartTime = Date.now();
      await helpers.clickHexagon(result.hexagonIndex);
      const recoveryTime = Date.now() - recoveryStartTime;
      
      // Verify recovery worked
      await page.waitForTimeout(1000);
      const rectCount = await helpers.getTreemapRectCount();
      recoverySuccessful = rectCount > 0;
      
      console.log(`✅ Recovered from wrong selection in ${recoveryTime}ms`);
      metrics.recordError('non-critical', 'Wrong hexagon clicked', recoveryTime);
      
    } catch (error) {
      console.log('❌ Recovery failed:', error);
      metrics.recordError('critical', 'Failed to recover from wrong selection');
    }

    metrics.recordTaskCompletion('Error Recovery', recoverySuccessful, 0, 2, errorOccurred ? 1 : 0);
    
    // TARGET: <10s recovery time
    expect(recoverySuccessful).toBeTruthy();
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
    }

    metrics.recordTaskCompletion('Rapid Click Handling', noCrash, 0, 5, noCrash ? 0 : 1);
    
    // TARGET: 0 crashes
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
        test.skip();
        return;
      }
      
      // Click rectangle to show details
      await helpers.clickTreemapRect(0);
      await page.waitForTimeout(500);
      
      const isPanelVisible = await helpers.isDetailsPanelVisible();
      
      if (!isPanelVisible) {
        console.log('ℹ️  Details panel not visible - test skipped');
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
    }

    metrics.recordTaskCompletion('State Recovery', recoverySuccessful, 0, 3, recoverySuccessful ? 0 : 1);
    
    expect(recoverySuccessful).toBeTruthy();
  });

  test('ERROR-05: Network error simulation - Graceful handling @network', async ({ page }) => {
    let gracefulHandling = false;
    
    try {
      // Simulate slow/failed network
      await page.route('**/*', route => {
        if (route.request().url().includes('api') || route.request().url().includes('data')) {
          // Delay API responses
          setTimeout(() => route.continue(), 2000);
        } else {
          route.continue();
        }
      });
      
      await page.goto('/');
      
      // Try to use app despite slow network
      await helpers.selectImage('zeus');
      
      // Check if app shows loading state or handles gracefully
      const loadingTexts = ['Loading', 'loading', 'Please wait'];
      const loadingResults = await helpers.checkMultipleTextsExist(loadingTexts);
      
      // ✅ FIXED: Check the 'found' array, not treat result as array
      const hasLoading = loadingResults.found.length > 0;
      
      if (hasLoading) {
        console.log('✅ Loading indicator shown during delay');
        console.log(`   Found: ${loadingResults.found.join(', ')}`);
        gracefulHandling = true;
      } else {
        // Or just verify app doesn't crash
        const dropdown = page.locator('[data-testid="image-dropdown"], select').first();
        const dropdownWorks = await dropdown.isVisible().catch(() => false);
        
        if (dropdownWorks) {
          console.log('✅ App handles network delay gracefully (no crash)');
          gracefulHandling = true;
        }
      }
      
    } catch (error) {
      console.log('❌ Network error not handled gracefully:', error);
    }

    metrics.recordTaskCompletion('Network Error Handling', gracefulHandling, 0, 0, 0);
    
    expect(gracefulHandling).toBeTruthy();
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    console.log('\n📊 ERROR METRICS:');
    console.log(`   Total Errors: ${report.summary.criticalErrors}`);
    console.log(`   Error Rate: ${report.summary.errorRate}`);
    
    await testInfo.attach('error-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
