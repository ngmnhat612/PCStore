import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as nodemailer from 'nodemailer';
import { MailService, OrderMailData } from './mail.service';

// Mock nodemailer at module level
jest.mock('nodemailer');
const mockedNodemailer = nodemailer as jest.Mocked<typeof nodemailer>;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeOrder(overrides: Partial<OrderMailData> = {}): OrderMailData {
  return {
    _id: { toString: () => '64f1a2b3c4d5e6f7a8b9c0d1' },
    items: [
      {
        product_name: 'Laptop Gaming ABC',
        variant_name: '16GB RAM',
        color: 'Đen',
        size: '',
        quantity: 1,
        unit_price: 25_000_000,
        total_price: 25_000_000,
      },
    ],
    shipping: {
      recipient_name: 'Nguyễn Văn A',
      phone: '0901234567',
      address_line: '12 Nguyễn Huệ, Quận 1',
      city: 'TP. Hồ Chí Minh',
    },
    subtotal: 25_000_000,
    vat: 2_500_000,
    shipping_charge: 30_000,
    discount_amount: 0,
    coupon_code: null,
    loyalty_points_used: 0,
    total: 27_530_000,
    ...overrides,
  };
}

function makeConfigService(values: Record<string, string | undefined> = {}) {
  const defaults: Record<string, string | undefined> = {
    SMTP_HOST: 'sandbox.smtp.mailtrap.io',
    SMTP_PORT: '2525',
    SMTP_USER: 'test-user',
    SMTP_PASS: 'test-pass',
    MAIL_FROM: 'PCStore <no-reply@pcstore.vn>',
    ...values,
  };
  return { get: (key: string) => defaults[key] } as unknown as ConfigService;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('MailService', () => {
  let service: MailService;
  let sendMailMock: jest.Mock;

  beforeEach(async () => {
    sendMailMock = jest.fn().mockResolvedValue({ messageId: 'test-id' });
    const mockTransporter = { sendMail: sendMailMock } as unknown as nodemailer.Transporter;
    mockedNodemailer.createTransport = jest.fn().mockReturnValue(mockTransporter);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MailService,
        { provide: ConfigService, useValue: makeConfigService() },
      ],
    }).compile();

    service = module.get<MailService>(MailService);
  });

  afterEach(() => jest.clearAllMocks());

  // ── 1. Cấu hình transporter ───────────────────────────────────────────────

  describe('transporter configuration', () => {
    it('tạo transporter với SMTP_PORT = 2525 (non-secure)', () => {
      expect(mockedNodemailer.createTransport).toHaveBeenCalledWith(
        expect.objectContaining({ port: 2525, secure: false }),
      );
    });

    it('tạo transporter với SMTP_PORT = 465 (secure)', async () => {
      const module = await Test.createTestingModule({
        providers: [
          MailService,
          { provide: ConfigService, useValue: makeConfigService({ SMTP_PORT: '465' }) },
        ],
      }).compile();
      module.get<MailService>(MailService);
      expect(mockedNodemailer.createTransport).toHaveBeenCalledWith(
        expect.objectContaining({ port: 465, secure: true }),
      );
    });

    it('dùng MAIL_FROM mặc định khi không set env', async () => {
      const module = await Test.createTestingModule({
        providers: [
          MailService,
          { provide: ConfigService, useValue: makeConfigService({ MAIL_FROM: undefined }) },
        ],
      }).compile();
      const svc = module.get<MailService>(MailService);
      await svc.send('a@b.com', 'subj', '<p>hi</p>');
      expect(sendMailMock).toHaveBeenCalledWith(
        expect.objectContaining({ from: 'PCStore <no-reply@pcstore.vn>' }),
      );
    });
  });

  // ── 2. send() ────────────────────────────────────────────────────────────

  describe('send()', () => {
    it('gọi transporter.sendMail với đúng tham số', async () => {
      await service.send('recipient@example.com', 'Test Subject', '<p>HTML</p>');
      expect(sendMailMock).toHaveBeenCalledTimes(1);
      expect(sendMailMock).toHaveBeenCalledWith({
        from: 'PCStore <no-reply@pcstore.vn>',
        to: 'recipient@example.com',
        subject: 'Test Subject',
        html: '<p>HTML</p>',
      });
    });

    it('ném lỗi khi sendMail thất bại', async () => {
      sendMailMock.mockRejectedValue(new Error('SMTP connection refused'));
      await expect(service.send('x@y.com', 'subj', '<p/>'))
        .rejects.toThrow('SMTP connection refused');
    });

    it('ném lỗi khi transporter timeout', async () => {
      sendMailMock.mockRejectedValue(new Error('timeout'));
      await expect(service.send('x@y.com', 'subj', '<p/>'))
        .rejects.toThrow('timeout');
    });
  });

  // ── 3. sendOrderConfirmation() ───────────────────────────────────────────

  describe('sendOrderConfirmation()', () => {
    it('gọi sendMail với email người nhận chính xác', async () => {
      const order = makeOrder();
      await service.sendOrderConfirmation('customer@example.com', order);
      expect(sendMailMock).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'customer@example.com' }),
      );
    });

    it('tiêu đề email chứa mã đơn hàng', async () => {
      const order = makeOrder();
      const orderId = order._id.toString();
      await service.sendOrderConfirmation('customer@example.com', order);
      expect(sendMailMock).toHaveBeenCalledWith(
        expect.objectContaining({ subject: `Xác nhận đơn hàng #${orderId} - PCStore` }),
      );
    });

    it('nội dung email chứa tên khách hàng', async () => {
      const order = makeOrder();
      await service.sendOrderConfirmation('customer@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).toContain('Nguyễn Văn A');
    });

    it('nội dung email chứa tên sản phẩm', async () => {
      const order = makeOrder();
      await service.sendOrderConfirmation('customer@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).toContain('Laptop Gaming ABC');
    });

    it('nội dung email chứa tổng tiền khớp đơn hàng', async () => {
      const order = makeOrder();
      await service.sendOrderConfirmation('customer@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      // 27.530.000đ dạng vi-VN
      expect(html).toContain('27.530.000đ');
    });

    it('không tự tính lại tổng tiền — lấy từ order.total', async () => {
      // subtotal + vat + shipping_charge ≠ total (do discount)
      const order = makeOrder({
        subtotal: 10_000_000,
        vat: 1_000_000,
        shipping_charge: 30_000,
        discount_amount: 500_000,
        total: 10_530_000, // backend đã tính
      });
      await service.sendOrderConfirmation('c@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).toContain('10.530.000đ'); // total từ backend
    });

    it('hiển thị mã giảm giá khi có coupon', async () => {
      const order = makeOrder({ coupon_code: 'SUMMER10', discount_amount: 1_000_000 });
      await service.sendOrderConfirmation('c@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).toContain('SUMMER10');
      expect(html).toContain('1.000.000đ');
    });

    it('không hiển thị giảm giá khi discount_amount = 0', async () => {
      const order = makeOrder({ discount_amount: 0, coupon_code: null });
      await service.sendOrderConfirmation('c@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      // Dòng coupon không xuất hiện
      expect(html).not.toContain('Mã giảm giá');
    });

    it('hiển thị điểm tích lũy đã dùng khi > 0', async () => {
      const order = makeOrder({ loyalty_points_used: 100 });
      await service.sendOrderConfirmation('c@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).toContain('100 điểm');
    });

    it('không hiển thị điểm khi loyalty_points_used = 0', async () => {
      const order = makeOrder({ loyalty_points_used: 0 });
      await service.sendOrderConfirmation('c@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).not.toContain('điểm');
    });

    it('hiển thị địa chỉ giao hàng', async () => {
      const order = makeOrder();
      await service.sendOrderConfirmation('c@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).toContain('12 Nguyễn Huệ, Quận 1');
      expect(html).toContain('TP. Hồ Chí Minh');
    });

    it('escape HTML trong dữ liệu động (chống injection)', async () => {
      const order = makeOrder({
        shipping: {
          recipient_name: '<script>alert(1)</script>',
          phone: '0901234567',
          address_line: '12 Test St',
          city: 'HCM',
        },
      });
      await service.sendOrderConfirmation('c@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).not.toContain('<script>');
      expect(html).toContain('&lt;script&gt;');
    });

    it('escape HTML trong tên sản phẩm (chống injection)', async () => {
      const order = makeOrder({
        items: [
          {
            product_name: '<b>Hacked Product</b>',
            variant_name: '',
            color: '',
            size: '',
            quantity: 1,
            unit_price: 1000,
            total_price: 1000,
          },
        ],
      });
      await service.sendOrderConfirmation('c@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).not.toContain('<b>Hacked Product</b>');
      expect(html).toContain('&lt;b&gt;Hacked Product&lt;/b&gt;');
    });

    it('xử lý nhiều sản phẩm trong đơn', async () => {
      const order = makeOrder({
        items: [
          { product_name: 'Sản phẩm A', variant_name: '', color: '', size: '', quantity: 2, unit_price: 100_000, total_price: 200_000 },
          { product_name: 'Sản phẩm B', variant_name: 'XL', color: 'Trắng', size: '', quantity: 1, unit_price: 500_000, total_price: 500_000 },
        ],
      });
      await service.sendOrderConfirmation('c@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).toContain('Sản phẩm A');
      expect(html).toContain('Sản phẩm B');
      expect(html).toContain('XL');
      expect(html).toContain('Trắng');
    });

    it('không ghi thông tin giả vào email khi không có city', async () => {
      const order = makeOrder({
        shipping: {
          recipient_name: 'Guest User',
          phone: '0909090909',
          address_line: '99 Test Road',
          city: '',
        },
      });
      await service.sendOrderConfirmation('guest@example.com', order);
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).toContain('Guest User');
      expect(html).toContain('99 Test Road');
      // Không có thành phố giả nào
      expect(html).not.toContain(', undefined');
      expect(html).not.toContain(', null');
    });

    it('ném lỗi khi sendMail thất bại — để caller xử lý', async () => {
      sendMailMock.mockRejectedValue(new Error('Mail provider error'));
      const order = makeOrder();
      await expect(service.sendOrderConfirmation('c@example.com', order))
        .rejects.toThrow('Mail provider error');
    });
  });

  // ── 4. sendPasswordReset() ────────────────────────────────────────────────

  describe('sendPasswordReset()', () => {
    it('gọi sendMail với email và link hợp lệ', async () => {
      await service.sendPasswordReset(
        'user@example.com',
        'Nguyễn Văn A',
        'https://pcstore.vn/reset?token=abc123',
      );
      expect(sendMailMock).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: 'Đặt lại mật khẩu PCStore',
        }),
      );
      const { html } = sendMailMock.mock.calls[0][0] as { html: string };
      expect(html).toContain('https://pcstore.vn/reset?token=abc123');
    });
  });
});
