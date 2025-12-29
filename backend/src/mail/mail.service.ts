import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';
import Logger from '../common/utils/logger.util';
import envConfig from '../config/env.config';
import { Injectable } from '@nestjs/common';

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: envConfig.mail.host,
      port: envConfig.mail.port,
      secure: false, // true for 465, false for other ports
      auth: {
        user: envConfig.mail.user,
        pass: envConfig.mail.pass,
      },
      tls: {
        rejectUnauthorized: false, // Mailtrap requires this
      },
      connectionTimeout: 10000, // 10 seconds
      greetingTimeout: 10000, // 10 seconds
      socketTimeout: 10000, // 10 seconds
    });

    // Verify connection on startup
    this.verifyConnection();
  }

  private async verifyConnection() {
    try {
      await this.transporter.verify();
      Logger.info('Mail service connection verified successfully');
    } catch (error) {
      Logger.error('Mail service connection failed:', error);
    }
  }

  async sendVerificationEmail(email: string, token: string) {
    try {
      const templatePath = path.join(__dirname, 'templates', 'verify-email.html');
      let template = fs.readFileSync(templatePath, 'utf8');

      const verifyLink = `${envConfig.app.url}/auth/verify-email/${token}`;
      template = template.replace('{{VERIFY_LINK}}', verifyLink);

      const result = await this.send(email, 'Verify your email address', template);
      if (result.sent) {
        Logger.info(`Verification email sent to ${email}`);
      } else {
        Logger.warn(`Verification email skipped for ${email}: ${result.reason}`);
      }
    } catch (error) {
      Logger.error(`Failed to send verification email to ${email}:`, error);
      throw error;
    }
  }

  async sendWelcomeEmail(email: string, fullName: string) {
    try {
      const templatePath = path.join(__dirname, 'templates', 'welcome.html');
      let template = fs.readFileSync(templatePath, 'utf8');

      template = template.replace('{{NAME}}', fullName);

      const result = await this.send(email, 'Welcome to the Expense Approval System', template);
      if (result.sent) {
        Logger.info(`Welcome email sent to ${email}`);
      } else {
        Logger.warn(`Welcome email skipped for ${email}: ${result.reason}`);
      }
    } catch (error) {
      Logger.error(`Failed to send welcome email to ${email}:`, error);
      throw error;
    }
  }

  async send(
    to: string,
    subject: string,
    html: string
  ): Promise<{ sent: boolean; reason?: string }> {
    try {
      await this.transporter.sendMail({
        from: envConfig.mail.from,
        to,
        subject,
        html,
      });
      return { sent: true };
    } catch (error) {
      Logger.error(`Email sending failed:`, error);
      // Don't throw error for rate limiting to prevent app crash
      if (error instanceof Error && error.message.includes('Too many emails')) {
        Logger.warn('Mailtrap rate limit reached, email skipped');
        return { sent: false, reason: 'rate_limit' };
      }
      throw error;
    }
  }
}
