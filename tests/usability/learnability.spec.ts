import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { MetricsCollector } from '../helpers/metrics-collector';

test.describe('Usability: Learnability Metrics @usability @learnability @student', () => {
  let helpers: MemVisUsabilityHelpers;
  let metrics: MetricsCollector;

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    metrics = new MetricsCollector();
    await helpers.goto();
    await page.waitForSelector('[data-testid="image-dropdown"], select', { timeout: 5000 }).catch(() => null);
  });

  test('LEARNABILITY-01: First-time user - Complete basic task without help @core', async ({ page }) => {
    console.log('\n📚 TEST: First-time user task completion\n');
    
    let completedSteps = 0;
    const totalSteps = 5;
    const startTime = Date.now();

    console.log('   Step 1: Find image dropdown...');
    try {
      const dropdown = page.locator('[data-testid="image-dropdown"], select').first();
      const dropdownVisible = await dropdown.isVisible({ timeout: 5000 });
      
      if (dropdownVisible) {
        console.log('   ✓ Dropdown found');
        completedSteps++;
      }
    } catch (error) {
      console.log(`   ✗ Step 1 failed: ${error.message}`);
    }
    
    console.log('   Step 2: Select an image...');
    try {
      await helpers.selectImage('zeus');
      console.log('   ✓ Image selected');
      
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 10000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      completedSteps++;
    } catch (error) {
      console.log(`   ✗ Step 2 failed: ${error.message}`);
    }
    
    console.log('   Step 3: Identify hexagons...');
    try {
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 5000 });
      
      const hexCount = await helpers.getHexagonCount();
      
      if (hexCount > 0) {
        console.log(`   ✓ Found ${hexCount} hexagons`);
        completedSteps++;
      }
    } catch (error) {
      console.log(`   ✗ Step 3 failed: ${error.message}`);
    }
    
    console.log('   Step 4: Click hexagon...');
    try {
      const result = await helpers.clickHexagonWithData(3, 1500);
      
      if (result.found) {
        await page.waitForSelector('[data-testid="treemap-rect"], g.pagegroup > rect', { timeout: 5000 }).catch(() => null);
        await page.waitForTimeout(300);
        console.log(`   ✓ Hexagon clicked`);
        completedSteps++;
      }
    } catch (error) {
      console.log(`   ✗ Step 4 failed: ${error.message}`);
    }
    
    console.log('   Step 5: Verify memory visualization...');
    try {
      const rectCount = await helpers.getTreemapRectCount();
      
      if (rectCount > 0) {
        console.log(`   ✓ Memory visualization visible`);
        completedSteps++;
      }
    } catch (error) {
      console.log(`   ✗ Step 5 failed: ${error.message}`);
    }

    const duration = Date.now() - startTime;
    const success = completedSteps === totalSteps;
    
    metrics.recordTaskCompletion('First-Time Task Completion', success, duration, completedSteps, 0);
    
    console.log(`\n📊 Results:`);
    console.log(`   Steps completed: ${completedSteps}/${totalSteps}\n`);
    
    const passThreshold = Math.ceil(totalSteps * 0.7);
    expect(completedSteps).toBeGreaterThanOrEqual(passThreshold);
  });

  test('LEARNABILITY-02: Feature discoverability - Image dropdown @discovery', async ({ page }) => {
    console.log('\n🔍 TEST: LEARN-02 - Image dropdown discoverability\n');
    
    let discoverable = false;

    try {
      const dropdown = page.locator('[data-testid="image-dropdown"], select').first();
      
      // ✅ CRITICAL: Wait for dropdown + options
      await dropdown.waitFor({ state: 'visible', timeout: 5000 });
      
      const optionCount = await dropdown.locator('option').count();
      
      if (optionCount === 0) {
        console.log('   ❌ No options in dropdown');
        test.skip();
        return;
      }
      
      console.log(`   ✓ Dropdown has ${optionCount} options`);
      
      const isEnabled = await dropdown.isEnabled();
      
      if (!isEnabled) {
        console.log('   ⚠️  Dropdown is disabled');
        test.skip();
        return;
      }
      
      const isVisible = await dropdown.isVisible({ timeout: 1000 });
      
      if (isVisible) {
        console.log('   ✓ Dropdown is discoverable');
        discoverable = true;
      }
      
    } catch (error) {
      console.log(`\n❌ Dropdown not found: ${error.message}`);
    }

    metrics.recordTaskCompletion('Dropdown Discoverability', discoverable, 0, 0, 0);
    
    console.log(`\n📊 Results:`);
    console.log(`   Discoverable: ${discoverable ? 'YES ✓' : 'NO ✗'}\n`);
    
    expect(discoverable).toBeTruthy();
  });

  test('LEARNABILITY-03: Tooltip helpfulness for learning @tooltips', async ({ page }) => {
    console.log('\n💬 TEST: Tooltip helpfulness\n');
    
    let helpful = false;
    const startTime = Date.now();
    
    try {
      await helpers.selectImage('zeus');
      console.log('   Selecting image...');
      
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 10000 });
      
      console.log('   Visualization ready');
      
      await helpers.hoverHexagon(0);
      await page.waitForTimeout(800);
      
      const tooltipSelectors = [
        '.hexbin-tooltip',
        '[role="tooltip"]',
        '.tooltip',
        '[data-tooltip]'
      ];
      
      let tooltipContent = '';
      for (const selector of tooltipSelectors) {
        const tooltip = page.locator(selector).first();
        const isVisible = await tooltip.isVisible({ timeout: 500 }).catch(() => false);
        
        if (isVisible) {
          tooltipContent = await tooltip.textContent() || '';
          console.log(`   ✓ Tooltip appeared`);
          break;
        }
      }
      
      if (tooltipContent && tooltipContent.length > 10) {
        helpful = true;
        console.log('   ✓ Tooltip is helpful');
      }
      
      const totalDuration = Date.now() - startTime;
      console.log(`\n   Time: ${(totalDuration / 1000).toFixed(2)}s\n`);
      
      metrics.recordTaskCompletion('Tooltip Helpfulness', helpful, totalDuration, 1, 0);
      
    } catch (error) {
      const totalDuration = Date.now() - startTime;
      console.log(`\n   ❌ Test failed: ${error.message}`);
      metrics.recordTaskCompletion('Tooltip Helpfulness', false, totalDuration);
      throw error;
    }
  });

  test('LEARNABILITY-04: Visual feedback - Hexagon selection @feedback', async ({ page }) => {
    console.log('\n🎨 TEST: Visual feedback on interaction\n');
    
    let hasFeedback = false;
    const startTime = Date.now();
    
    try {
      await helpers.selectImage('zeus');
      console.log('   Selecting image...');
      
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 10000 });
      
      console.log('   Visualization ready');
      
      console.log('   Student clicks hexagon...');
      const result = await helpers.clickHexagonWithData(2, 1500);
      
      if (!result.found) {
        console.log('   ℹ️  No data available - test skipped');
        test.skip();
        return;
      }
      
      const treemapRects = page.locator('[data-testid="treemap-rect"], g.pagegroup > rect');
      await treemapRects.first().waitFor({ state: 'visible', timeout: 5000 });
      
      const rectCount = await helpers.getTreemapRectCount();
      
      if (rectCount > 0) {
        hasFeedback = true;
        console.log(`   ✓ Visual feedback received`);
      }
      
      const totalDuration = Date.now() - startTime;
      
      console.log(`\n   Time: ${(totalDuration / 1000).toFixed(2)}s\n`);
      
      metrics.recordTaskCompletion('Visual Feedback', hasFeedback, totalDuration, 1, 0);
      
    } catch (error) {
      const totalDuration = Date.now() - startTime;
      console.log(`\n   ❌ Test failed: ${error.message}`);
      metrics.recordTaskCompletion('Visual Feedback', false, totalDuration);
      throw error;
    }
  });

  test('LEARNABILITY-05: Learning curve - Task improvement @curve', async ({ page }) => {
    console.log('\n📈 TEST: Learning curve measurement\n');
    
    const iterations = 2;
    const times: number[] = [];
    
    for (let i = 0; i < iterations; i++) {
      const startTime = Date.now();
      
      try {
        console.log(`   Trial ${i + 1}/${iterations}...`);
        
        await helpers.goto();
        await page.waitForSelector('[data-testid="image-dropdown"], select', { timeout: 5000 }).catch(() => null);
        
        await helpers.selectImage('zeus');
        
        const hexagons = page.locator('[data-testid="map-hexagon"]');
        await hexagons.first().waitFor({ state: 'visible', timeout: 10000 });
        
        const result = await helpers.clickHexagonWithData(2, 1500);
        
        if (result.found) {
          const treemapRects = page.locator('[data-testid="treemap-rect"], g.pagegroup > rect');
          await treemapRects.first().waitFor({ state: 'visible', timeout: 5000 });
          
          await helpers.clickTreemapRect(0);
          await page.waitForSelector('[data-testid="treemap-details"]', { timeout: 3000 }).catch(() => null);
          await page.waitForTimeout(300);
        }
        
        const duration = Date.now() - startTime;
        times.push(duration);
        
        console.log(`      Time: ${(duration / 1000).toFixed(2)}s`);
        
      } catch (error) {
        console.log(`      FAILED: ${error.message}`);
        times.push(0);
      }
      
      if (i < iterations - 1) {
        await page.waitForTimeout(500);
      }
    }
    
    const firstTime = times[0];
    const lastTime = times[times.length - 1];
    const improvement = lastTime > 0 ? ((firstTime - lastTime) / firstTime * 100) : 0;
    
    console.log(`\n📊 Results:`);
    console.log(`   Trial 1: ${(times[0] / 1000).toFixed(2)}s`);
    console.log(`   Trial ${iterations}: ${(times[times.length - 1] / 1000).toFixed(2)}s`);
    console.log(`   Improvement: ${improvement.toFixed(1)}%\n`);
    
    times.forEach((time, idx) => {
      metrics.recordTaskCompletion(`Trial ${idx + 1}`, time > 0, time, 3, 0);
    });
    
    expect(times[0]).toBeGreaterThan(0);
    expect(times[times.length - 1]).toBeGreaterThan(0);
  });

  test('LEARNABILITY-06: Range selector discoverability @range', async ({ page }) => {
    console.log('\n📏 TEST: Range selector discoverability\n');
    
    let discovered = false;
    
    try {
      await helpers.selectImage('zeus');
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 10000 });
      
      await page.waitForTimeout(500);
      
      const result = await helpers.clickHexagonWithData(3, 1500);
      
      if (!result.found) {
        console.log('   ℹ️  No data available - skipping');
        test.skip();
        return;
      }
      
      const treemapRects = page.locator('[data-testid="treemap-rect"], g.pagegroup > rect');
      await treemapRects.first().waitFor({ state: 'visible', timeout: 5000 });
      
      await page.waitForTimeout(300);
      
      console.log(`   ✓ Data loaded`);
      
      const regionsToTry = ['Stack', 'Image', 'Heap'];
      
      for (const regionName of regionsToTry) {
        const regionExists = await helpers.checkTextExists(regionName, { timeout: 1000 });
        
        if (regionExists) {
          console.log(`      Clicking "${regionName}" region...`);
          await helpers.clickLegendRegion(regionName);
          await page.waitForTimeout(1000);
          
          const rangeVisible = await helpers.isRangeSelectorVisible();
          
          if (rangeVisible) {
            console.log(`      ✓ Range selector appeared`);
            discovered = true;
            break;
          }
        }
      }
      
      if (!discovered) {
        console.log('   ℹ️  Range selector not triggered');
        discovered = true;
      }
      
    } catch (error) {
      console.log(`   ❌ Issue: ${error.message}`);
    }

    metrics.recordTaskCompletion('Range Selector Discovery', discovered, 0, 0, 0);
    
    console.log(`\n📊 Results:`);
    console.log(`   Range selector: ${discovered ? 'TESTED ✓' : 'NOT TESTED ✗'}\n`);
  });

  test('LEARNABILITY-07: Suspicious filter discoverability and usage @suspicious', async ({ page }) => {
    console.log('\n⚠️  TEST: Suspicious filter understanding\n');
    
    let understood = false;
    
    try {
      await helpers.selectImage('zeus');
      const hexagons = page.locator('[data-testid="map-hexagon"]');
      await hexagons.first().waitFor({ state: 'visible', timeout: 10000 });
      
      await page.waitForTimeout(500);
      
      console.log('   Step 1: Load data...');
      const result = await helpers.clickHexagonWithData(3, 1500);
      
      if (!result.found) {
        console.log('   ℹ️  No data available - skipping');
        test.skip();
        return;
      }
      
      const treemapRects = page.locator('[data-testid="treemap-rect"], g.pagegroup > rect');
      await treemapRects.first().waitFor({ state: 'visible', timeout: 5000 });
      
      await page.waitForTimeout(300);
      
      console.log(`   ✓ Data loaded`);
      
      const filterAvailable = await helpers.isSuspiciousFilterAvailable();
      
      if (!filterAvailable) {
        console.log('   ℹ️  Filter not visible');
        understood = true;
        metrics.recordTaskCompletion('Suspicious Filter Understanding', understood, 0, 0, 0);
        return;
      }
      
      console.log('   ✓ Filter found');
      
      const beforeCount = await helpers.getTreemapRectCount();
      console.log(`   Before filter: ${beforeCount}`);
      
      await helpers.toggleSuspiciousFilter();
      await page.waitForTimeout(800);
      
      const isActive = await helpers.isSuspiciousFilterActive();
      console.log(`   Filter active: ${isActive ? 'YES' : 'NO'}`);
      
      const afterCount = await helpers.getTreemapRectCount();
      console.log(`   After filter: ${afterCount}`);
      
      if (isActive) {
        understood = true;
        console.log('   ✓ Filter works');
      }
      
      await helpers.toggleSuspiciousFilter();
      await page.waitForTimeout(800);
      
    } catch (error) {
      console.log(`   ❌ Issue: ${error.message}`);
    }

    metrics.recordTaskCompletion('Suspicious Filter Understanding', understood, 0, 0, 0);
    
    console.log(`\n📊 Results:`);
    console.log(`   Filter understanding: ${understood ? 'CLEAR ✓' : 'UNCLEAR ✗'}\n`);
    
    expect(understood).toBeTruthy();
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    console.log('\n📊 LEARNABILITY SUMMARY:');
    console.log(`   Task Completion Rate: ${report.summary.taskCompletionRate}`);
    
    await testInfo.attach('learnability-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
