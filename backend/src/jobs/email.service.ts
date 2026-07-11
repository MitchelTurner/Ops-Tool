import { Injectable, Logger } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly mailerService: MailerService) {}

  async sendAlertEmail(to: string, subject: string, html: string) {
    try {
      if (!(this.mailerService as unknown)) {
        this.logger.warn(`Mailer unavailable. Alert for ${to}: ${subject}`);
        return;
      }
      await this.mailerService.sendMail({ to, subject, html });
    } catch (error) {
      this.logger.error(`Failed to send alert email to ${to}`, error as Error);
    }
  }
}
