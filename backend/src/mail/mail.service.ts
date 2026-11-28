import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

function escapeHtml(s: string) {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

@Injectable()
export class MailService {
    private readonly transporter: nodemailer.Transporter;
    private readonly from: string;

    constructor(config: ConfigService) {
        const port = Number(config.get('SMTP_PORT') ?? 2525);
        this.transporter = nodemailer.createTransport({
            host: config.get<string>('SMTP_HOST'),
            port,
            secure: port === 465,
            auth: { user: config.get<string>('SMTP_USER'), pass: config.get<string>('SMTP_PASS') },
        });
        this.from = config.get<string>('MAIL_FROM') ?? 'PCStore <no-reply@pcstore.vn>';
    }

    // Hàm chung, dùng lại cho email xác nhận đơn hàng (#21)
    async send(to: string, subject: string, html: string) {
        await this.transporter.sendMail({ from: this.from, to, subject, html });
    }

    async sendPasswordReset(to: string, name: string, link: string) {
        const html = `
<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e2e6ef;border-radius:8px">
  <h2 style="color:#3b5bdb;margin-top:0">PCStore</h2>
  <p>Xin chào ${escapeHtml(name)},</p>
  <p>Bạn vừa yêu cầu đặt lại mật khẩu. Nhấn nút bên dưới (link có hiệu lực 15 phút, chỉ dùng một lần):</p>
  <p><a href="${escapeHtml(link)}" style="display:inline-block;background:#3b5bdb;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none">Đặt lại mật khẩu</a></p>
  <p style="color:#8891aa;font-size:12px">Nếu không phải bạn yêu cầu, hãy bỏ qua email này.</p>
</div>`;
        await this.send(to, 'Đặt lại mật khẩu PCStore', html);
    }
}