import * as nodemailer from 'nodemailer';
import { Transporter, SendMailOptions } from 'nodemailer';
import { BasePlugin } from './base';
import { HookContext } from '../types';
import { TestReport } from '../types';
import { logger } from '../utils/logger';

export interface EmailPluginConfig {
  host: string;
  port: number;
  secure?: boolean;
  user: string;
  password: string;
  from: string;
  to: string | string[];
  subject?: string;
  sendOnSuccess?: boolean;
  sendOnFailure?: boolean;
  attachReport?: boolean;
}

export class EmailPlugin extends BasePlugin {
  readonly name = 'email';
  readonly version = '1.0.0';

  private transporter: Transporter;
  private config: EmailPluginConfig;
  private lastReport: TestReport | null = null;

  constructor(config: EmailPluginConfig) {
    super();
    this.config = {
      sendOnSuccess: true,
      sendOnFailure: true,
      attachReport: true,
      ...config
    };
  }

  static fromEnv(): EmailPlugin {
    return new EmailPlugin({
      host: process.env.SMTP_HOST ?? '',
      port: parseInt(process.env.SMTP_PORT ?? '587'),
      user: process.env.SMTP_USER ?? '',
      password: process.env.SMTP_PASSWORD ?? '',
      from: process.env.EMAIL_FROM ?? 'TestFlow <noreply@example.com>',
      to: process.env.EMAIL_TO ?? ''
    });
  }

  async initialize(): Promise<void> {
    this.transporter = nodemailer.createTransport({
      host: this.config.host,
      port: this.config.port,
      secure: this.config.secure ?? false,
      auth: {
        user: this.config.user,
        pass: this.config.password
      }
    });

    try {
      await this.transporter.verify();
      logger.info('Email plugin initialized successfully');
    } catch (error) {
      logger.error('Email plugin initialization failed:', error);
      throw error;
    }
  }

  async destroy(): Promise<void> {
    this.transporter?.close();
  }

  async afterAll(context: HookContext): Promise<void> {
    const report = this.lastReport;
    if (!report) return;

    const shouldSend = 
      (report.failed > 0 && this.config.sendOnFailure) ||
      (report.failed === 0 && this.config.sendOnSuccess);

    if (!shouldSend) {
      logger.debug('Email notification skipped based on configuration');
      return;
    }

    await this.sendReport(report);
  }

  setReport(report: TestReport): void {
    this.lastReport = report;
  }

  async sendReport(report: TestReport): Promise<void> {
    const status = report.failed === 0 ? '✅ PASSED' : '❌ FAILED';
    const subject = this.config.subject ?? 
      `[TestFlow] ${status} - ${report.environment} - ${report.passRate.toFixed(1)}% Pass Rate`;

    const htmlBody = this.generateEmailBody(report);

    const mailOptions: SendMailOptions = {
      from: this.config.from,
      to: Array.isArray(this.config.to) ? this.config.to.join(',') : this.config.to,
      subject,
      html: htmlBody
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      logger.info(`Email sent: ${info.messageId}`);
    } catch (error) {
      logger.error('Failed to send email:', error);
      throw error;
    }
  }

  private generateEmailBody(report: TestReport): string {
    const statusColor = report.failed === 0 ? '#10b981' : '#ef4444';
    const statusText = report.failed === 0 ? 'PASSED' : 'FAILED';

    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: ${statusColor}; color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
    .stats { display: flex; justify-content: space-around; margin: 20px 0; }
    .stat { text-align: center; }
    .stat-value { font-size: 28px; font-weight: bold; }
    .stat-label { font-size: 12px; color: #666; }
    .passed { color: #10b981; }
    .failed { color: #ef4444; }
    .skipped { color: #f59e0b; }
    .info { margin-top: 20px; font-size: 14px; color: #666; }
    .info p { margin: 5px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Test Execution ${statusText}</h1>
    </div>
    <div class="content">
      <div class="stats">
        <div class="stat">
          <div class="stat-value passed">${report.passed}</div>
          <div class="stat-label">PASSED</div>
        </div>
        <div class="stat">
          <div class="stat-value failed">${report.failed}</div>
          <div class="stat-label">FAILED</div>
        </div>
        <div class="stat">
          <div class="stat-value skipped">${report.skipped}</div>
          <div class="stat-label">SKIPPED</div>
        </div>
        <div class="stat">
          <div class="stat-value">${report.passRate.toFixed(1)}%</div>
          <div class="stat-label">PASS RATE</div>
        </div>
      </div>
      
      <div class="info">
        <p><strong>Environment:</strong> ${report.environment}</p>
        <p><strong>Total Tests:</strong> ${report.totalTests}</p>
        <p><strong>Duration:</strong> ${this.formatDuration(report.duration)}</p>
        <p><strong>Started:</strong> ${report.startTime.toISOString()}</p>
      </div>
    </div>
  </div>
</body>
</html>`;
  }

  private formatDuration(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(0);
    return `${minutes}m ${seconds}s`;
  }
}
