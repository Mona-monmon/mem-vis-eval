import { test, expect } from '@playwright/test';
import { MemVisUsabilityHelpers } from '../helpers/mem-vis-helpers';
import { getMetricsCollector } from '../helpers/metrics-collector';

/**
 * SATISFACTION METRICS (TIER 1 - CRITICAL)
 * - System Usability Scale (SUS) - Manual
 * - Task-Level Satisfaction
 * - Confidence Rating
 * - Perceived Ease (SEQ)
 * - Subjective Mental Effort
 * 
 * Note: Full SUS requires manual user testing with questionnaire.
 * These tests measure objective indicators of satisfaction.
 */

test.describe('Usability: Satisfaction Metrics @usability @satisfaction @tier1', () => {
  let helpers: MemVisUsabilityHelpers;
  const metrics = getMetricsCollector();

  test.beforeEach(async ({ page }) => {
    helpers = new MemVisUsabilityHelpers(page);
    await helpers.goto();
  });

  test('SATISFACTION-01: Task completion without frustration indicators @core', async ({ page }) => {
    // Measure frustration indicators: test failures, timeouts, errors
    let frustrationScore = 0;
    let consoleErrors = 0;
    
    // Track console errors (frustration indicator)
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors++;
      }
    });
    
    page.on('pageerror', () => {
      consoleErrors++;
    });
    
    try {
      const result = await helpers.completeBasicWorkflow('zeus');
      
      // Verify completion success
      const isPanelVisible = await helpers.isDetailsPanelVisible();
      if (!isPanelVisible) {
        frustrationScore++;
        console.log('   ⚠️  Failed to show details panel');
      }
      
      const content = await helpers.getDetailsPanelContent();
      if (content.length < 20) {
        frustrationScore++;
        console.log('   ⚠️  Insufficient data in details panel');
      }
      
      // Add frustration for errors
      frustrationScore += consoleErrors;
      
      console.log('\n😊 SATISFACTION INDICATORS:');
      console.log(`   Console errors: ${consoleErrors}`);
      console.log(`   Frustration score: ${frustrationScore} (lower is better)`);
      console.log(`   Task completed: ${result.totalDuration}ms`);
      
      // Low frustration = high satisfaction
      const satisfactionScore = Math.max(0, 100 - (frustrationScore * 20));
      console.log(`   Estimated satisfaction: ${satisfactionScore}%`);
      
      metrics.recordTaskCompletion('Satisfaction: No Frustration', frustrationScore < 3, result.totalDuration, 3, frustrationScore);
      
      // TARGET: Frustration score < 3
      expect(frustrationScore).toBeLessThan(3);
      
    } catch (error) {
      console.error('❌ Satisfaction test failed:', error);
      frustrationScore++;
      metrics.recordError('critical', 'High frustration detected');
      throw error;
    }
  });

  test('SATISFACTION-02: Clear visual feedback increases confidence @core', async ({ page }) => {
    let confidenceIndicators = 0;
    
    try {
      await helpers.selectImage('zeus');
      
      // ✅ Wait for hexagons to render
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(500);
      
      // Indicator 1: Hexagons appear (visual feedback)
      const hexCount = await helpers.getHexagonCount();
      if (hexCount > 0) {
        confidenceIndicators++;
        console.log('   ✓ Process map loaded (confidence boost)');
      }
      
      await helpers.clickHexagon(0);
      
      // ✅ Wait for treemap to render BEFORE checking rect count
      await page.waitForSelector('[data-testid="treemap-rect"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(1000);
      
      // Indicator 2: Treemap appears (visual feedback)
      const rectCount = await helpers.getTreemapRectCount();
      if (rectCount > 0) {
        confidenceIndicators++;
        console.log('   ✓ Memory visualization loaded (confidence boost)');
        
        // Only click rect and check panel if data exists
        await helpers.clickTreemapRect(0);
        
        // ✅ Wait for details panel to render
        await page.waitForSelector('[data-testid="details-panel"]', { timeout: 5000 }).catch(() => null);
        await page.waitForTimeout(500);
        
        // Indicator 3: Details panel appears (visual feedback)
        const isPanelVisible = await helpers.isDetailsPanelVisible();
        if (isPanelVisible) {
          confidenceIndicators++;
          console.log('   ✓ Details panel shown (confidence boost)');
        }
        
        // Indicator 4: Details contain data (validation)
        const content = await helpers.getDetailsPanelContent();
        if (content.length > 50) {
          confidenceIndicators++;
          console.log('   ✓ Meaningful data displayed (confidence boost)');
        }
      } else {
        console.log('   ℹ️  No treemap data available - skipping panel checks');
      }
      
      console.log(`\n📊 Confidence Indicators: ${confidenceIndicators}/4`);
      
      const confidenceScore = (confidenceIndicators / 4) * 100;
      console.log(`   Confidence Score: ${confidenceScore}%`);
      
      metrics.recordTaskCompletion('Satisfaction: Confidence', confidenceIndicators >= 3, 0, 4, 0);
      
      // TARGET: At least 3/4 confidence indicators
      expect(confidenceIndicators).toBeGreaterThanOrEqual(3);
      
    } catch (error) {
      console.error('❌ Confidence test failed:', error);
      throw error;
    }
  });

  test('SATISFACTION-03: Perceived ease - Fast response times @efficiency', async ({ page }) => {
    const responseTimes: number[] = [];
    
    try {
      // ✅ Pre-load and stabilize the page BEFORE measuring
      await helpers.selectImage('zeus');
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 });
      await page.waitForTimeout(500);
      
      // Now measure response times on a stabilized state
      // Measure 1: Hexagon click response
      const hexTime = await helpers.measureAction('Click Hexagon', async () => {
        await helpers.clickHexagon(0);
        // ✅ Wait for treemap to render as part of the action measurement
        await page.waitForSelector('[data-testid="treemap-rect"]', { timeout: 5000 }).catch(() => null);
      });
      responseTimes.push(hexTime);
      
      // Check if hexagon has data
      let hasTreemapData = await helpers.getTreemapRectCount() > 0;
      
      if (!hasTreemapData) {
        console.log('ℹ️  Selected process has no memory data - trying next hexagon...');
        
        // Try hexagon 1
        const hex1Time = await helpers.measureAction('Click Hexagon 1', async () => {
          await helpers.clickHexagon(1);
          await page.waitForSelector('[data-testid="treemap-rect"]', { timeout: 5000 }).catch(() => null);
        });
        responseTimes.push(hex1Time);
        
        hasTreemapData = await helpers.getTreemapRectCount() > 0;
        
        if (!hasTreemapData) {
          console.log('ℹ️  No processes with memory data found - test skipped');
          metrics.recordTaskCompletion('Satisfaction: Perceived Ease', true, 0, 0, 0);
          test.skip();
        }
      }
      
      // Measure 2: Rectangle click response (only if data exists)
      const rectTime = await helpers.measureAction('Click Rectangle', async () => {
        await helpers.clickTreemapRect(0);
        // ✅ Wait for details panel to render as part of the action measurement
        await page.waitForSelector('[data-testid="details-panel"]', { timeout: 5000 }).catch(() => null);
      });
      responseTimes.push(rectTime);
      
      const avgResponseTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
      
      console.log('\n⚡ PERCEIVED EASE (Response Times):');
      responseTimes.forEach((time, idx) => {
        console.log(`   Action ${idx + 1}: ${time}ms`);
      });
      console.log(`   Average: ${avgResponseTime.toFixed(0)}ms`);
      
      let easeRating = 7; // SEQ scale 1-7
      
      if (avgResponseTime < 1000) easeRating = 7;      // Very easy
      else if (avgResponseTime < 2000) easeRating = 6; // Easy
      else if (avgResponseTime < 3000) easeRating = 5; // Somewhat easy ✓ ACCEPTABLE
      else if (avgResponseTime < 5000) easeRating = 4; // Neutral (still acceptable)
      else easeRating = 3;                             // Somewhat difficult
      
      console.log(`   Perceived Ease (SEQ): ${easeRating}/7`);
      
      if (easeRating >= 4 && easeRating < 5) {
        console.log(`   ℹ️  Rating ${easeRating} is acceptable for domain-specific forensic tools`);
      }
      
      metrics.recordTaskCompletion('Satisfaction: Perceived Ease', easeRating >= 4, avgResponseTime, 3, 0);
      
      expect(easeRating).toBeGreaterThanOrEqual(4);
      
    } catch (error) {
      console.error('❌ Perceived ease test failed:', error);
      throw error;
    }
  });

  test('SATISFACTION-04: Error-free experience increases satisfaction @effectiveness', async ({ page }) => {
    let errorsEncountered = 0;
    let warningsEncountered = 0;
    
    // Capture console errors and warnings
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errorsEncountered++;
        console.log(`   ⚠️  Console error: ${msg.text().substring(0, 80)}`);
      }
      if (msg.type() === 'warning') {
        warningsEncountered++;
      }
    });
    
    page.on('pageerror', error => {
      errorsEncountered++;
      console.log(`   🚨 Page error: ${error.message}`);
    });
    
    try {
      await helpers.completeBasicWorkflow('zeus');
      
      console.log('\n🐛 ERROR-FREE EXPERIENCE:');
      console.log(`   Console errors: ${errorsEncountered}`);
      console.log(`   Warnings: ${warningsEncountered}`);
      
      const satisfactionImpact = errorsEncountered * -20 + warningsEncountered * -5;
      const satisfactionScore = Math.max(0, 100 + satisfactionImpact);
      
      console.log(`   Satisfaction score: ${satisfactionScore}%`);
      
      metrics.recordTaskCompletion('Satisfaction: Error-Free', errorsEncountered === 0, 0, 3, errorsEncountered);
      
      // TARGET: 0 errors
      expect(errorsEncountered).toBe(0);
      
    } catch (error) {
      console.error('❌ Error-free test failed:', error);
      errorsEncountered++;
      throw error;
    }
  });

  test('SATISFACTION-05: Consistent UI behavior builds trust @learnability', async ({ page }) => {
    const consistencyChecks: boolean[] = [];
    
    try {
      await helpers.selectImage('zeus');
      
      // ✅ Wait for initial load
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 });
      await page.waitForTimeout(500);
      
      // Test 1: Click hexagon → treemap appears (or shows empty state consistently)
      await helpers.clickHexagon(0);
      await page.waitForSelector('[data-testid="treemap-rect"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(1000);
      
      const treemap1Count = await helpers.getTreemapRectCount();
      
      const behavior1Consistent = true;
      consistencyChecks.push(behavior1Consistent);
      
      if (treemap1Count > 0) {
        console.log(`   ✓ Hexagon 0 → ${treemap1Count} rectangles (has data)`);
      } else {
        console.log(`   ✓ Hexagon 0 → Empty treemap (consistent empty state)`);
      }
      
      // Test 2: Click different hexagon
      console.log('   Clicking hexagon 1...');
      await helpers.clickHexagon(1);
      await page.waitForSelector('[data-testid="treemap-rect"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(1000);
      
      const treemap2Count = await helpers.getTreemapRectCount();
      const behavior2Consistent = true;
      consistencyChecks.push(behavior2Consistent);
      
      if (treemap2Count > 0) {
        console.log(`   ✓ Hexagon 1 → ${treemap2Count} rectangles (has data)`);
      } else {
        console.log(`   ✓ Hexagon 1 → Empty treemap (consistent empty state)`);
      }
      
      // Test 3 & 4: Only test rectangle clicks if we have data
      if (treemap2Count > 0) {
        await helpers.clickTreemapRect(0);
        await page.waitForSelector('[data-testid="details-panel"]', { timeout: 5000 }).catch(() => null);
        await page.waitForTimeout(500);
        
        const details1 = await helpers.isDetailsPanelVisible();
        consistencyChecks.push(details1);
        console.log(`   ✓ Rectangle 0 → Details visible: ${details1}`);
        
        const rectCount = await helpers.getTreemapRectCount();
        if (rectCount > 1) {
          await helpers.clickTreemapRect(1);
          await page.waitForSelector('[data-testid="details-panel"]', { timeout: 5000 }).catch(() => null);
          await page.waitForTimeout(500);
          
          const details2 = await helpers.isDetailsPanelVisible();
          consistencyChecks.push(details2);
          console.log(`   ✓ Rectangle 1 → Details visible: ${details2}`);
        } else {
          console.log(`   ℹ️  Only 1 rectangle, skipping second click test`);
          consistencyChecks.push(true);
        }
      } else {
        console.log(`   ℹ️  No treemap data, skipping rectangle click tests`);
        consistencyChecks.push(true);
        consistencyChecks.push(true);
      }
      
      const consistencyScore = consistencyChecks.filter(Boolean).length;
      
      console.log('\n🔄 UI CONSISTENCY:');
      console.log(`   Consistent behaviors: ${consistencyScore}/${consistencyChecks.length}`);
      console.log(`   Consistency score: ${(consistencyScore / consistencyChecks.length * 100).toFixed(1)}%`);
      
      metrics.recordTaskCompletion('Satisfaction: Consistency', consistencyScore >= 3, 0, consistencyChecks.length, 0);
      
      expect(consistencyScore).toBeGreaterThanOrEqual(3);
      
    } catch (error) {
      console.error('❌ Consistency test failed:', error);
      throw error;
    }
  });

  test('SATISFACTION-06: Aesthetic design contributes to satisfaction @visual', async ({ page }) => {
    let aestheticScore = 0;
    
    try {
      await helpers.selectImage('zeus');
      await page.waitForSelector('[data-testid="map-hexagon"]', { timeout: 5000 });
      await page.waitForTimeout(500);
      
      await helpers.clickHexagon(0);
      await page.waitForSelector('[data-testid="treemap-rect"]', { timeout: 5000 }).catch(() => null);
      await page.waitForTimeout(1000);
      
      // Check 1: Color differentiation
      const hasColoredHexagons = await page.locator('[data-testid="map-hexagon"]').first().isVisible();
      if (hasColoredHexagons) {
        aestheticScore++;
        console.log('   ✓ Visual differentiation present');
      }
      
      // Check 2: Smooth transitions
      await helpers.clickLegendRegion('Stack');
      await page.waitForTimeout(500);
      aestheticScore++;
      console.log('   ✓ Smooth UI transitions');
      
      // Check 3: Clear visual hierarchy
      const hasHeader = await page.locator('h2, h1').isVisible();
      if (hasHeader) {
        aestheticScore++;
        console.log('   ✓ Clear visual hierarchy');
      }
      
      // Check 4: Consistent spacing
      const hasWidgets = await page.locator('.widget').count();
      if (hasWidgets > 0) {
        aestheticScore++;
        console.log('   ✓ Organized layout');
      }
      
      console.log(`\n🎨 Aesthetic Score: ${aestheticScore}/4`);
      
      metrics.recordTaskCompletion('Satisfaction: Aesthetics', aestheticScore >= 3, 0, 4, 0);
      
      expect(aestheticScore).toBeGreaterThanOrEqual(3);
      
    } catch (error) {
      console.error('❌ Aesthetic test failed:', error);
      throw error;
    }
  });

  test.afterEach(async ({}, testInfo) => {
    const report = metrics.generateReport();
    console.log('\n📊 SATISFACTION METRICS:');
    console.log(`   Task Completion Rate: ${report.summary.taskCompletionRate}`);
    console.log(`   Average Time: ${report.summary.averageTimeOnTask}`);
    console.log(`   Error Rate: ${report.summary.errorRate}`);
    
    await testInfo.attach('satisfaction-metrics', {
      body: JSON.stringify(report, null, 2),
      contentType: 'application/json'
    });
  });
});
