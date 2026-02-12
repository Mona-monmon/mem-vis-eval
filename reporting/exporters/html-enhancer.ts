import fs from 'fs';
import path from 'path';

/**
 * Enhance Playwright HTML report with custom styles and metadata
 */
export function enhanceHTMLReport(
  inputPath: string = 'playwright-report/index.html',
  outputPath?: string
) {
  if (!fs.existsSync(inputPath)) {
    console.log('⚠️ HTML report not found at:', inputPath);
    return;
  }

  outputPath = outputPath || inputPath;

  let html = fs.readFileSync(inputPath, 'utf-8');

  // Inject custom CSS
  const customCSS = `
    <style>
      /* Grade badges */
      .usability-grade {
        display: inline-block;
        padding: 4px 12px;
        border-radius: 4px;
        font-weight: bold;
        margin-left: 8px;
        font-size: 14px;
      }
      .grade-a { background: #4caf50; color: white; }
      .grade-b { background: #8bc34a; color: white; }
      .grade-c { background: #ffc107; color: black; }
      .grade-d { background: #ff9800; color: white; }
      .grade-f { background: #f44336; color: white; }
      
      /* Acceptable range display */
      .acceptable-range {
        background: #e3f2fd;
        border-left: 4px solid #2196f3;
        padding: 12px 16px;
        margin: 12px 0;
        font-family: 'Courier New', monospace;
        border-radius: 4px;
      }
      
      .acceptable-range strong {
        color: #1976d2;
      }
      
      /* Interpretation box */
      .interpretation {
        background: #f5f5f5;
        border-left: 4px solid #607d8b;
        padding: 12px 16px;
        margin: 12px 0;
        font-style: italic;
        border-radius: 4px;
      }
      
      /* Skip reason display */
      .skip-reason {
        background: #fff3e0;
        border-left: 4px solid #ff9800;
        padding: 12px 16px;
        margin: 12px 0;
        border-radius: 4px;
      }

      /* Grade legend */
      .grade-legend {
        background: linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%);
        border: 2px solid #bdbdbd;
        border-radius: 12px;
        padding: 24px;
        margin: 24px 0;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      }

      .grade-legend h3 {
        margin: 0 0 16px 0;
        color: #333;
        font-size: 18px;
        border-bottom: 2px solid #bdbdbd;
        padding-bottom: 8px;
      }

      .grade-legend-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 12px;
      }

      .grade-legend-item {
        display: flex;
        align-items: center;
        background: white;
        padding: 12px;
        border-radius: 8px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.05);
      }

      .grade-legend-item .badge {
        width: 50px;
        text-align: center;
        padding: 8px;
        border-radius: 6px;
        margin-right: 12px;
        font-weight: bold;
        font-size: 16px;
      }

      .grade-legend-item .description {
        flex: 1;
        font-size: 13px;
        line-height: 1.4;
      }

      /* Metrics summary cards */
      .metrics-summary {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 16px;
        margin: 24px 0;
      }

      .metric-card {
        background: white;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        padding: 20px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        transition: transform 0.2s;
      }

      .metric-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      }

      .metric-card h3 {
        margin: 0 0 12px 0;
        color: #555;
        font-size: 14px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .metric-value {
        font-size: 32px;
        font-weight: bold;
        color: #2196f3;
        margin: 0;
      }

      .metric-label {
        font-size: 12px;
        color: #777;
        margin-top: 4px;
      }
    </style>
  `;

  // Inject CSS before </head>
  html = html.replace('</head>', `${customCSS}</head>`);

  // Inject grade legend after first h1
  const gradeLegend = `
    <div class="grade-legend">
      <h3>📊 Usability Grade Scale</h3>
      <div class="grade-legend-grid">
        <div class="grade-legend-item">
          <span class="badge grade-a">A</span>
          <div class="description">
            <strong>Excellent (90-100%)</strong><br>
            Production ready, exceeds standards
          </div>
        </div>
        <div class="grade-legend-item">
          <span class="badge grade-b">B</span>
          <div class="description">
            <strong>Good (80-89%)</strong><br>
            Acceptable, minor improvements needed
          </div>
        </div>
        <div class="grade-legend-item">
          <span class="badge grade-c">C</span>
          <div class="description">
            <strong>Fair (70-79%)</strong><br>
            Needs improvement, issues present
          </div>
        </div>
        <div class="grade-legend-item">
          <span class="badge grade-d">D</span>
          <div class="description">
            <strong>Poor (60-69%)</strong><br>
            Not recommended, serious problems
          </div>
        </div>
        <div class="grade-legend-item">
          <span class="badge grade-f">F</span>
          <div class="description">
            <strong>Failing (<60%)</strong><br>
            Critical issues, redesign required
          </div>
        </div>
      </div>
    </div>
  `;

  html = html.replace(/(<h1[^>]*>.*?<\/h1>)/i, `$1${gradeLegend}`);

  // Write enhanced HTML
  fs.writeFileSync(outputPath, html);
  console.log('✅ HTML report enhanced with usability metadata');
}
