import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly mailConfigured: boolean;

  constructor(
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
  ) {
    this.mailConfigured = Boolean(this.configService.get('SMTP_HOST'));
  }

  async sendAlertEmail(to: string, subject: string, html: string) {
    try {
      if (!this.mailConfigured) {
        this.logger.warn(`Mailer unavailable (SMTP_HOST not set). Alert for ${to}: ${subject}`);
        return;
      }
      await this.mailerService.sendMail({ to, subject, html });
    } catch (error) {
      this.logger.error(`Failed to send alert email to ${to}`, error as Error);
    }
  }
}
