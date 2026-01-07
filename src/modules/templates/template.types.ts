import { NotificationChannel, NotificationType } from '../notifications/notification.types';

export interface NotificationTemplate {
  id: string;
  name: string;
  channel: NotificationChannel;
  type: NotificationType;
  subject?: string; // For email
  body: string;
  variables: string[]; // List of variable names used in template
}

// Built-in templates
export const TEMPLATES: Record<string, NotificationTemplate> = {
  // Order templates
  ORDER_CREATED_EMAIL: {
    id: 'ORDER_CREATED_EMAIL',
    name: 'Order Created Email',
    channel: NotificationChannel.EMAIL,
    type: NotificationType.ORDER_CREATED,
    subject: 'Pesanan Anda Berhasil Dibuat - {{order_ref}}',
    body: `
Halo {{customer_name}},

Terima kasih telah melakukan pemesanan di Kawalu.

Detail Pesanan:
- Nomor Pesanan: {{order_ref}}
- Layanan: {{service_name}}
- Total: Rp {{amount}}

Silakan lakukan pembayaran sebelum {{expiry_time}}.

Link Pembayaran: {{payment_url}}

Terima kasih,
Tim Kawalu
    `.trim(),
    variables: ['customer_name', 'order_ref', 'service_name', 'amount', 'expiry_time', 'payment_url'],
  },

  ORDER_CREATED_WHATSAPP: {
    id: 'ORDER_CREATED_WHATSAPP',
    name: 'Order Created WhatsApp',
    channel: NotificationChannel.WHATSAPP,
    type: NotificationType.ORDER_CREATED,
    body: `Halo {{customer_name}}! 👋

Pesanan Anda telah dibuat:
📋 No: {{order_ref}}
💰 Total: Rp {{amount}}

Bayar sebelum {{expiry_time}}
🔗 {{payment_url}}`,
    variables: ['customer_name', 'order_ref', 'amount', 'expiry_time', 'payment_url'],
  },

  PAYMENT_SUCCESS_EMAIL: {
    id: 'PAYMENT_SUCCESS_EMAIL',
    name: 'Payment Success Email',
    channel: NotificationChannel.EMAIL,
    type: NotificationType.PAYMENT_SUCCESS,
    subject: 'Pembayaran Berhasil - {{order_ref}}',
    body: `
Halo {{customer_name}},

Pembayaran untuk pesanan {{order_ref}} telah berhasil!

Detail:
- Metode: {{payment_method}}
- Jumlah: Rp {{amount}}
- Waktu: {{paid_at}}

Pesanan Anda sedang diproses.

Terima kasih,
Tim Kawalu
    `.trim(),
    variables: ['customer_name', 'order_ref', 'payment_method', 'amount', 'paid_at'],
  },

  PAYMENT_SUCCESS_WHATSAPP: {
    id: 'PAYMENT_SUCCESS_WHATSAPP',
    name: 'Payment Success WhatsApp',
    channel: NotificationChannel.WHATSAPP,
    type: NotificationType.PAYMENT_SUCCESS,
    body: `✅ Pembayaran Berhasil!

Pesanan: {{order_ref}}
Jumlah: Rp {{amount}}

Pesanan Anda sedang diproses. Terima kasih! 🙏`,
    variables: ['order_ref', 'amount'],
  },

  REDEEM_CODE_EMAIL: {
    id: 'REDEEM_CODE_EMAIL',
    name: 'Redeem Code Email',
    channel: NotificationChannel.EMAIL,
    type: NotificationType.REDEEM_CODE_SENT,
    subject: 'Kode Redeem Anda - {{order_ref}}',
    body: `
Halo {{customer_name}},

Berikut adalah kode redeem untuk pesanan {{order_ref}}:

🎫 Kode: {{redeem_code}}

Kode berlaku hingga: {{expires_at}}
Maksimal penggunaan: {{max_redemptions}} kali

Kunjungi: {{redeem_url}}

Terima kasih,
Tim Kawalu
    `.trim(),
    variables: ['customer_name', 'order_ref', 'redeem_code', 'expires_at', 'max_redemptions', 'redeem_url'],
  },

  REDEEM_CODE_WHATSAPP: {
    id: 'REDEEM_CODE_WHATSAPP',
    name: 'Redeem Code WhatsApp',
    channel: NotificationChannel.WHATSAPP,
    type: NotificationType.REDEEM_CODE_SENT,
    body: `🎫 Kode Redeem Anda

Pesanan: {{order_ref}}
Kode: *{{redeem_code}}*

Berlaku hingga: {{expires_at}}
Link: {{redeem_url}}`,
    variables: ['order_ref', 'redeem_code', 'expires_at', 'redeem_url'],
  },
};

