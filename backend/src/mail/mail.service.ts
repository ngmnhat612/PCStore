import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

function escapeHtml(s: string) {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

function formatVnd(n: number) {
    return new Intl.NumberFormat('vi-VN').format(n) + 'đ';
}

// Dữ liệu tối thiểu của đơn để dựng mail (khớp document đơn trả về từ OrdersService.create)
export interface OrderMailData {
    _id: { toString(): string };
    items: Array<{
        product_name: string;
        variant_name: string;
        color: string;
        size: string;
        quantity: number;
        unit_price: number;
        total_price: number;
    }>;
    shipping: { recipient_name: string; phone: string; address_line: string; city: string };
    subtotal: number;
    vat: number;
    shipping_charge: number;
    discount_amount: number;
    coupon_code: string | null;
    loyalty_points_used: number;
    total: number;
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

    async sendOrderConfirmation(to: string, order: OrderMailData) {
        const id = order._id.toString();

        const rows = order.items
            .map((i) => {
                const desc = [i.variant_name, i.color, i.size].filter(Boolean).join(' / ');
                return `
<tr>
  <td style="padding:8px;border-bottom:1px solid #e2e6ef">${escapeHtml(i.product_name)}${desc ? `<br><span style="color:#8891aa;font-size:12px">${escapeHtml(desc)}</span>` : ''}</td>
  <td style="padding:8px;border-bottom:1px solid #e2e6ef;text-align:center">${i.quantity}</td>
  <td style="padding:8px;border-bottom:1px solid #e2e6ef;text-align:right">${formatVnd(i.unit_price)}</td>
  <td style="padding:8px;border-bottom:1px solid #e2e6ef;text-align:right">${formatVnd(i.total_price)}</td>
</tr>`;
            })
            .join('');

        const pointsDiscount = (order.loyalty_points_used ?? 0) * 1000;
        const line = (label: string, value: string, bold = false) =>
            `<tr><td style="padding:4px 8px;text-align:right${bold ? ';font-weight:bold' : ''}">${label}</td><td style="padding:4px 8px;text-align:right${bold ? ';font-weight:bold;color:#3b5bdb' : ''}">${value}</td></tr>`;

        const summary = [
            line('Tạm tính', formatVnd(order.subtotal)),
            line('VAT', formatVnd(order.vat)),
            line('Phí vận chuyển', formatVnd(order.shipping_charge)),
            order.discount_amount > 0
                ? line(`Mã giảm giá${order.coupon_code ? ` (${escapeHtml(order.coupon_code)})` : ''}`, '-' + formatVnd(order.discount_amount))
                : '',
            pointsDiscount > 0 ? line(`Dùng ${order.loyalty_points_used} điểm`, '-' + formatVnd(pointsDiscount)) : '',
            line('Tổng cộng', formatVnd(order.total), true),
        ].join('');

        const s = order.shipping;
        const html = `
<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e6ef;border-radius:8px">
  <h2 style="color:#3b5bdb;margin-top:0">PCStore</h2>
  <p>Xin chào ${escapeHtml(s.recipient_name)},</p>
  <p>Cảm ơn bạn đã đặt hàng. Đơn <b>#${escapeHtml(id)}</b> đã được ghi nhận và đang chờ xác nhận.</p>
  <table style="width:100%;border-collapse:collapse;font-size:14px">
    <thead>
      <tr style="background:#f4f6fb">
        <th style="padding:8px;text-align:left">Sản phẩm</th>
        <th style="padding:8px">SL</th>
        <th style="padding:8px;text-align:right">Đơn giá</th>
        <th style="padding:8px;text-align:right">Thành tiền</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:8px"><tbody>${summary}</tbody></table>
  <h3 style="margin-bottom:4px">Giao đến</h3>
  <p style="margin-top:0">${escapeHtml(s.recipient_name)} - ${escapeHtml(s.phone)}<br>${escapeHtml(s.address_line)}${s.city ? ', ' + escapeHtml(s.city) : ''}</p>
  <p style="color:#8891aa;font-size:12px">Thanh toán khi nhận hàng (COD). Vui lòng giữ lại mã đơn để tra cứu.</p>
</div>`;

        await this.send(to, `Xác nhận đơn hàng #${id} - PCStore`, html);
    }
}