import * as fs from 'fs';
import * as path from 'path';
import { TestReport, SuiteResult, TestResult, AssertionResult } from '../types';
import { logger } from '../utils/logger';

export interface ReporterOptions {
  outputDir: string;
  title?: string;
}

export abstract class BaseReporter {
  protected outputDir: string;
  protected title: string;

  constructor(options: ReporterOptions) {
    this.outputDir = options.outputDir;
    this.title = options.title ?? 'Test Report';
    
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  abstract generate(report: TestReport): Promise<string>;

  protected getOutputPath(filename: string): string {
    return path.join(this.outputDir, filename);
  }

  protected formatDuration(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(0);
    return `${minutes}m ${seconds}s`;
  }

  protected formatDateTime(date: Date): string {
    return date.toISOString().replace('T', ' ').substring(0, 19);
  }
}

export class JsonReporter extends BaseReporter {
  async generate(report: TestReport): Promise<string> {
    const filename = `test-report-${report.id}.json`;
    const outputPath = this.getOutputPath(filename);
    
    const jsonContent = JSON.stringify(report, null, 2);
    fs.writeFileSync(outputPath, jsonContent, 'utf-8');
    
    logger.info(`JSON report generated: ${outputPath}`);
    return outputPath;
  }
}

export class HtmlReporter extends BaseReporter {
  async generate(report: TestReport): Promise<string> {
    const filename = `test-report-${report.id}.html`;
    const outputPath = this.getOutputPath(filename);
    
    const htmlContent = this.generateHtml(report);
    fs.writeFileSync(outputPath, htmlContent, 'utf-8');
    
    logger.info(`HTML report generated: ${outputPath}`);
    return outputPath;
  }

  private generateHtml(report: TestReport): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${this.title}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif; background: #f5f7fa; color: #333; }
    .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px; margin-bottom: 20px; }
    .header h1 { font-size: 28px; margin-bottom: 10px; }
    .header .meta { opacity: 0.9; font-size: 14px; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; margin-bottom: 20px; }
    .stat-card { background: white; padding: 20px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); text-align: center; }
    .stat-card .value { font-size: 32px; font-weight: bold; margin-bottom: 5px; }
    .stat-card .label { font-size: 14px; color: #666; }
    .stat-card.passed .value { color: #10b981; }
    .stat-card.failed .value { color: #ef4444; }
    .stat-card.skipped .value { color: #f59e0b; }
    .stat-card.rate .value { color: #3b82f6; }
    .suite { background: white; border-radius: 10px; margin-bottom: 15px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); overflow: hidden; }
    .suite-header { padding: 15px 20px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; cursor: pointer; display: flex; justify-content: space-between; align-items: center; }
    .suite-header h3 { font-size: 16px; }
    .suite-status { padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .suite-status.passed { background: #d1fae5; color: #065f46; }
    .suite-status.failed { background: #fee2e2; color: #991b1b; }
    .suite-status.partial { background: #fef3c7; color: #92400e; }
    .suite-body { padding: 15px 20px; }
    .test-item { padding: 12px 0; border-bottom: 1px solid #f1f5f9; }
    .test-item:last-child { border-bottom: none; }
    .test-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .test-name { font-weight: 500; }
    .test-status { padding: 2px 8px; border-radius: 12px; font-size: 11px; font-weight: 600; }
    .test-status.passed { background: #d1fae5; color: #065f46; }
    .test-status.failed { background: #fee2e2; color: #991b1b; }
    .test-status.skipped { background: #e0e7ff; color: #3730a3; }
    .test-status.error { background: #fee2e2; color: #991b1b; }
    .test-details { font-size: 13px; color: #64748b; }
    .test-duration { color: #94a3b8; }
    .assertions { margin-top: 10px; padding-left: 15px; }
    .assertion { padding: 5px 0; font-size: 13px; }
    .assertion.passed { color: #10b981; }
    .assertion.failed { color: #ef4444; }
    .error-message { background: #fef2f2; color: #991b1b; padding: 10px; border-radius: 5px; margin-top: 10px; font-size: 13px; white-space: pre-wrap; }
    .progress-bar { height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; margin-top: 15px; }
    .progress-bar .fill { height: 100%; transition: width 0.3s; }
    .progress-bar .fill.passed { background: #10b981; }
    .progress-bar .fill.failed { background: #ef4444; }
    .progress-bar .fill.skipped { background: #f59e0b; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${this.title}</h1>
      <div class="meta">
        <div>Environment: ${report.environment}</div>
        <div>Started: ${this.formatDateTime(report.startTime)} | Duration: ${this.formatDuration(report.duration)}</div>
      </div>
    </div>
    
    <div class="summary">
      <div class="stat-card passed">
        <div class="value">${report.passed}</div>
        <div class="label">Passed</div>
      </div>
      <div class="stat-card failed">
        <div class="value">${report.failed}</div>
        <div class="label">Failed</div>
      </div>
      <div class="stat-card skipped">
        <div class="value">${report.skipped}</div>
        <div class="label">Skipped</div>
      </div>
      <div class="stat-card rate">
        <div class="value">${report.passRate.toFixed(1)}%</div>
        <div class="label">Pass Rate</div>
      </div>
    </div>
    
    <div class="progress-bar">
      <div class="fill passed" style="width: ${report.totalTests > 0 ? (report.passed / report.totalTests * 100) : 0}%"></div>
    </div>
    
    ${report.suiteResults.map(suite => this.renderSuite(suite)).join('')}
  </div>
  
  <script>
    document.querySelectorAll('.suite-header').forEach(header => {
      header.addEventListener('click', () => {
        const body = header.nextElementSibling;
        body.style.display = body.style.display === 'none' ? 'block' : 'none';
      });
    });
  </script>
</body>
</html>`;
  }

  private renderSuite(suite: SuiteResult): string {
    return `
    <div class="suite">
      <div class="suite-header">
        <h3>${suite.suiteName}</h3>
        <span class="suite-status ${suite.status}">${suite.status.toUpperCase()}</span>
      </div>
      <div class="suite-body">
        ${suite.testResults.map(test => this.renderTest(test)).join('')}
      </div>
    </div>`;
  }

  private renderTest(test: TestResult): string {
    const assertionsHtml = test.assertions.length > 0 
      ? `<div class="assertions">
          ${test.assertions.map(a => `
            <div class="assertion ${a.passed ? 'passed' : 'failed'}">
              ${a.passed ? '✓' : '✗'} ${a.message ?? a.assertion.type} ${!a.passed && a.expected ? `(expected: ${JSON.stringify(a.expected)}, actual: ${JSON.stringify(a.actual)})` : ''}
            </div>
          `).join('')}
        </div>`
      : '';

    const errorHtml = test.error 
      ? `<div class="error-message">${test.error.message}</div>` 
      : '';

    return `
    <div class="test-item">
      <div class="test-header">
        <span class="test-name">${test.testName}</span>
        <span class="test-status ${test.status}">${test.status.toUpperCase()}</span>
      </div>
      <div class="test-details">
        <span class="test-duration">Duration: ${this.formatDuration(test.duration)}</span>
        ${test.retries > 0 ? `<span> | Retries: ${test.retries}</span>` : ''}
      </div>
      ${assertionsHtml}
      ${errorHtml}
    </div>`;
  }
}

export class JUnitReporter extends BaseReporter {
  async generate(report: TestReport): Promise<string> {
    const filename = `junit-report-${report.id}.xml`;
    const outputPath = this.getOutputPath(filename);
    
    const xmlContent = this.generateJUnit(report);
    fs.writeFileSync(outputPath, xmlContent, 'utf-8');
    
    logger.info(`JUnit report generated: ${outputPath}`);
    return outputPath;
  }

  private generateJUnit(report: TestReport): string {
    const testSuites = report.suiteResults.map(suite => {
      const testCases = suite.testResults.map(test => {
        const testCase = `    <testcase name="${this.escapeXml(test.testName)}" classname="${this.escapeXml(suite.suiteName)}" time="${(test.duration / 1000).toFixed(3)}">`;
        
        if (test.status === 'skipped') {
          return `${testCase}\n      <skipped message="Test skipped"/>\n    </testcase>`;
        }
        
        if (test.status === 'failed' || test.status === 'error') {
          const failureMessage = test.error?.message ?? 'Assertion failed';
          const failedAssertions = test.assertions.filter(a => !a.passed);
          const details = failedAssertions.map(a => 
            `${a.assertion.type}: expected ${JSON.stringify(a.expected)}, got ${JSON.stringify(a.actual)}`
          ).join('\n');
          
          return `${testCase}\n      <failure message="${this.escapeXml(failureMessage)}">${this.escapeXml(details)}</failure>\n    </testcase>`;
        }
        
        return `${testCase}\n    </testcase>`;
      }).join('\n');
      
      return `  <testsuite name="${this.escapeXml(suite.suiteName)}" tests="${suite.totalTests}" failures="${suite.failed}" skipped="${suite.skipped}" time="${(suite.duration / 1000).toFixed(3)}">\n${testCases}\n  </testsuite>`;
    }).join('\n');
    
    return `<?xml version="1.0" encoding="UTF-8"?>
<testsuites name="${this.escapeXml(this.title)}" tests="${report.totalTests}" failures="${report.failed}" time="${(report.duration / 1000).toFixed(3)}">
${testSuites}
</testsuites>`;
  }

  private escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}

export class ReportGenerator {
  private reporters: Map<string, BaseReporter> = new Map();
  private outputDir: string;
  private title: string;

  constructor(outputDir: string = './reports', title: string = 'API Test Report') {
    this.outputDir = outputDir;
    this.title = title;
    
    this.register('json', new JsonReporter({ outputDir, title }));
    this.register('html', new HtmlReporter({ outputDir, title }));
    this.register('junit', new JUnitReporter({ outputDir, title }));
  }

  register(format: string, reporter: BaseReporter): void {
    this.reporters.set(format, reporter);
  }

  async generate(report: TestReport, formats: string[] = ['html', 'json']): Promise<string[]> {
    const paths: string[] = [];
    
    for (const format of formats) {
      const reporter = this.reporters.get(format);
      if (reporter) {
        const path = await reporter.generate(report);
        paths.push(path);
      } else {
        logger.warn(`Unknown report format: ${format}`);
      }
    }
    
    return paths;
  }
}
