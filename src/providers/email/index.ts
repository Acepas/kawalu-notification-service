import {
  IEmailProvider,
  EmailMessage,
  EmailSendResult,
} from './email.interface';
import { SmtpEmailProvider } from './smtp.provider';
import { ResendEmailProvider } from './resend.provider';
import { getConfig } from '../../config';

export type { IEmailProvider, EmailMessage, EmailSendResult };
export { SmtpEmailProvider } from './smtp.provider';
export { ResendEmailProvider } from './resend.provider';

let emailProvider: IEmailProvider | null = null;

export function getEmailProvider(): IEmailProvider {
  if (!emailProvider) {
    const config = getConfig();

    switch (config.EMAIL_PROVIDER) {
      case 'resend':
        emailProvider = new ResendEmailProvider();
        break;
      case 'smtp':
      default:
        emailProvider = new SmtpEmailProvider();
        break;
    }
  }

  return emailProvider;
}
