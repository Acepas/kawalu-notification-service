import {
  IWhatsAppProvider,
  WhatsAppMessage,
  WhatsAppSendResult,
} from './whatsapp.interface';
import { FonnteWhatsAppProvider } from './fonnte.provider';
import { TwilioWhatsAppProvider } from './twilio.provider';
import {
  QontakWhatsAppProvider,
  QontakMessageWithRoom,
} from './qontak.provider';
import { getConfig } from '../../config';

export type { IWhatsAppProvider, WhatsAppMessage, WhatsAppSendResult };
export { FonnteWhatsAppProvider };
export { TwilioWhatsAppProvider };
export { QontakWhatsAppProvider };
export type { QontakMessageWithRoom };

let whatsappProvider: IWhatsAppProvider | null = null;

export function getWhatsAppProvider(): IWhatsAppProvider {
  if (!whatsappProvider) {
    const config = getConfig();

    switch (config.WHATSAPP_PROVIDER) {
      case 'twilio':
        whatsappProvider = new TwilioWhatsAppProvider();
        break;
      case 'qontak':
        whatsappProvider = new QontakWhatsAppProvider();
        break;
      case 'fonnte':
      default:
        whatsappProvider = new FonnteWhatsAppProvider();
        break;
    }
  }

  return whatsappProvider;
}

export function getQontakProvider(): QontakWhatsAppProvider {
  return new QontakWhatsAppProvider();
}
