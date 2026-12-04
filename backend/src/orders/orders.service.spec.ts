/**
 * orders.service.spec.ts
 *
 * Kiểm tra tích hợp email xác nhận trong OrdersService.create().
 * Tất cả dependency được mock — không kết nối DB hay SMTP thật.
 */

import { BadRequestException, ConflictException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { CartOwnerInfo } from '../cart/cart-owner.decorator';
import { Cart } from '../cart/schemas/cart.schema';
import { DiscountsService } from '../discounts/discounts.service';
import { MailService } from '../mail/mail.service';
import { Product } from '../products/schemas/product.schema';
import { User } from '../users/schemas/user.schema';
import { CheckoutService } from './checkout.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';
import { Order } from './schemas/order.schema';

// ─── Fixtures ────────────────────────────────────────────────────────────────

function makeCalcResult(overrides: Record<string, unknown> = {}) {
  return {
    items: [
      {
        product_id: 'prod1',
        variant_id: 'var1',
        product_name: 'Laptop Test',
        variant_name: '8GB',
        color: '',
        size: '',
        image_path: null,
        quantity: 1,
        unit_price: 10_000_000,
        total_price: 10_000_000,
      },
    ],
    subtotal: 10_000_000,
    vat: 1_000_000,
    shipping_charge: 30_000,
    discount_amount: 0,
    total: 11_030_000,
    coupon: null,
    points_used: 0,
    points_earned: 100,
    ...overrides,
  };
}

function makeDto(overrides: Partial<CreateOrderDto> = {}): CreateOrderDto {
  return {
    email: 'customer@example.com',
    shipping: {
      recipient_name: 'Nguyễn Văn A',
      phone: '0901234567',
      address_line: '12 Test St',
      city: 'HCM',
    },
    items: undefined,
    coupon_code: undefined,
    points_used: 0,
    ...overrides,
  } as unknown as CreateOrderDto;
}

function makeGuestOwner(): CartOwnerInfo {
  return { userId: null, sessionId: 'sess-abc123' } as unknown as CartOwnerInfo;
}

function makeUserOwner(userId = '64f1a2b3c4d5e6f7a8b9c0d2'): CartOwnerInfo {
  return { userId, sessionId: null } as unknown as CartOwnerInfo;
}

// ─── Mock factories ───────────────────────────────────────────────────────────

function makeSavedOrder(orderId = 'order001') {
  return {
    _id: { toString: () => orderId },
    guest_email: 'customer@example.com',
    items: [
      {
        product_name: 'Laptop Test',
        variant_name: '8GB',
        color: '',
        size: '',
        quantity: 1,
        unit_price: 10_000_000,
        total_price: 10_000_000,
      },
    ],
    shipping: { recipient_name: 'Nguyễn Văn A', phone: '0901234567', address_line: '12 Test St', city: 'HCM' },
    subtotal: 10_000_000,
    vat: 1_000_000,
    shipping_charge: 30_000,
    discount_amount: 0,
    coupon_code: null,
    loyalty_points_used: 0,
    total: 11_030_000,
  };
}

// ─── Test suite ───────────────────────────────────────────────────────────────

describe('OrdersService — email integration', () => {
  let service: OrdersService;
  let mailService: { sendOrderConfirmation: jest.Mock };
  let checkoutService: { calculate: jest.Mock };
  let productModel: { updateOne: jest.Mock };
  let userModel: { updateOne: jest.Mock };
  let cartModel: { updateOne: jest.Mock };
  let orderModel: { create: jest.Mock };
  let discountsService: { consume: jest.Mock; release: jest.Mock };

  beforeEach(async () => {
    const savedOrder = makeSavedOrder();
    const savedOrderObj = { ...savedOrder, toObject: () => savedOrder };

    mailService = { sendOrderConfirmation: jest.fn().mockResolvedValue(undefined) };
    checkoutService = { calculate: jest.fn().mockResolvedValue(makeCalcResult()) };
    productModel = { updateOne: jest.fn().mockResolvedValue({ modifiedCount: 1 }) };
    userModel = { updateOne: jest.fn().mockResolvedValue({ modifiedCount: 1 }) };
    cartModel = { updateOne: jest.fn().mockResolvedValue({}) };
    orderModel = { create: jest.fn().mockResolvedValue(savedOrderObj) };
    discountsService = { consume: jest.fn(), release: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: getModelToken(Order.name), useValue: orderModel },
        { provide: getModelToken(Product.name), useValue: productModel },
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: getModelToken(Cart.name), useValue: cartModel },
        { provide: CheckoutService, useValue: checkoutService },
        { provide: DiscountsService, useValue: discountsService },
        { provide: MailService, useValue: mailService },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  afterEach(() => jest.clearAllMocks());

  // ── Helper: flush micro-tasks (fire-and-forget promises) ─────────────────
  const flush = () => new Promise((r) => setImmediate(r));

  // ── 1. Đơn lưu thành công → email được gửi ───────────────────────────────

  it('gọi sendOrderConfirmation sau khi lưu đơn thành công', async () => {
    await service.create(makeGuestOwner(), makeDto());
    await flush();
    expect(mailService.sendOrderConfirmation).toHaveBeenCalledTimes(1);
  });

  it('gửi email với địa chỉ người nhận chính xác từ đơn hàng', async () => {
    await service.create(makeGuestOwner(), makeDto({ email: 'correct@example.com' }));
    // override saved order email
    const savedEmail = orderModel.create.mock.results[0]?.value?.toObject?.()?.guest_email
      ?? 'customer@example.com';
    await flush();
    expect(mailService.sendOrderConfirmation).toHaveBeenCalledWith(
      savedEmail,
      expect.objectContaining({ _id: expect.objectContaining({ toString: expect.any(Function) }) }),
    );
  });

  it('gửi dữ liệu đơn hàng thật (không dùng dữ liệu giả)', async () => {
    await service.create(makeGuestOwner(), makeDto());
    await flush();
    const [, orderArg] = mailService.sendOrderConfirmation.mock.calls[0];
    expect(orderArg).toBeDefined();
    expect(orderArg.total).toBe(11_030_000);
    expect(orderArg.items[0].product_name).toBe('Laptop Test');
  });

  // ── 2. Guest checkout ─────────────────────────────────────────────────────

  it('guest checkout: email được lấy từ saved.guest_email (do DTO cung cấp)', async () => {
    const dto = makeDto({ email: 'guest@example.com' });
    await service.create(makeGuestOwner(), dto);
    await flush();
    const [toArg] = mailService.sendOrderConfirmation.mock.calls[0];
    expect(toArg).toBe('customer@example.com'); // saved order's guest_email
  });

  // ── 3. Khách đăng nhập ───────────────────────────────────────────────────

  it('khách đăng nhập: email vẫn gửi sau khi lưu đơn thành công', async () => {
    await service.create(makeUserOwner(), makeDto());
    await flush();
    expect(mailService.sendOrderConfirmation).toHaveBeenCalledTimes(1);
  });

  // ── 4. Lưu đơn thất bại → không gửi email ───────────────────────────────

  it('không gửi email khi trừ tồn kho thất bại (stock không đủ)', async () => {
    productModel.updateOne.mockResolvedValue({ modifiedCount: 0 });
    await expect(service.create(makeGuestOwner(), makeDto())).rejects.toThrow(ConflictException);
    await flush();
    expect(mailService.sendOrderConfirmation).not.toHaveBeenCalled();
  });

  it('không gửi email khi điểm không đủ', async () => {
    checkoutService.calculate.mockResolvedValue(makeCalcResult({ points_used: 500 }));
    userModel.updateOne.mockResolvedValue({ modifiedCount: 0 }); // không đủ điểm
    await expect(service.create(makeUserOwner(), makeDto({ points_used: 500 }))).rejects.toThrow(BadRequestException);
    await flush();
    expect(mailService.sendOrderConfirmation).not.toHaveBeenCalled();
  });

  it('không gửi email khi orderModel.create ném lỗi', async () => {
    orderModel.create.mockRejectedValue(new Error('DB write error'));
    await expect(service.create(makeGuestOwner(), makeDto())).rejects.toThrow('DB write error');
    await flush();
    expect(mailService.sendOrderConfirmation).not.toHaveBeenCalled();
  });

  // ── 5. Lỗi gửi email → đơn hàng vẫn được bảo toàn ──────────────────────

  it('lỗi gửi email không làm create() ném lỗi (đơn đã lưu an toàn)', async () => {
    mailService.sendOrderConfirmation.mockRejectedValue(new Error('SMTP timeout'));
    await expect(service.create(makeGuestOwner(), makeDto())).resolves.toBeDefined();
  });

  it('lỗi gửi email không rollback đơn hàng đã lưu', async () => {
    mailService.sendOrderConfirmation.mockRejectedValue(new Error('SMTP error'));
    const result = await service.create(makeGuestOwner(), makeDto());
    await flush();
    // orderModel.create đã được gọi (đơn đã lưu)
    expect(orderModel.create).toHaveBeenCalledTimes(1);
    // Kết quả trả về vẫn là đơn hàng
    expect(result).toBeDefined();
  });

  it('lỗi gửi email không khiến create() throw — tránh nguy cơ FE đặt lại đơn', async () => {
    mailService.sendOrderConfirmation.mockRejectedValue(new Error('provider down'));
    // Nếu create() throw → FE sẽ thử lại → tạo đơn trùng
    await expect(service.create(makeGuestOwner(), makeDto())).resolves.not.toThrow();
  });

  // ── 6. Chống gửi email nhiều lần trong một luồng ─────────────────────────

  it('sendOrderConfirmation chỉ được gọi đúng 1 lần trong mỗi đơn hàng', async () => {
    await service.create(makeGuestOwner(), makeDto());
    await flush();
    expect(mailService.sendOrderConfirmation).toHaveBeenCalledTimes(1);
  });

  it('hai đơn hàng riêng biệt → hai lần gọi sendOrderConfirmation', async () => {
    await service.create(makeGuestOwner(), makeDto({ email: 'a@example.com' }));
    await service.create(makeGuestOwner(), makeDto({ email: 'b@example.com' }));
    await flush();
    expect(mailService.sendOrderConfirmation).toHaveBeenCalledTimes(2);
  });

  // ── 7. Email người nhận ──────────────────────────────────────────────────

  it('email người nhận là truthy (không gửi vào undefined/null)', async () => {
    await service.create(makeGuestOwner(), makeDto());
    await flush();
    const [toArg] = mailService.sendOrderConfirmation.mock.calls[0];
    expect(toArg).toBeTruthy();
    expect(typeof toArg).toBe('string');
  });

  // ── 8. Điểm cộng thưởng (không ảnh hưởng email) ─────────────────────────

  it('cộng điểm thưởng cho user sau khi đơn lưu thành công', async () => {
    await service.create(makeUserOwner(), makeDto());
    await flush();
    expect(userModel.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({ _id: expect.anything() }),
      expect.objectContaining({ $inc: expect.objectContaining({ loyalty_points: 100 }) }),
    );
  });

  it('lỗi cộng điểm không ngăn email được gửi', async () => {
    // userModel.updateOne lần 1 = cộng điểm thất bại
    userModel.updateOne.mockRejectedValueOnce(new Error('DB error on points'));
    await service.create(makeUserOwner(), makeDto());
    await flush();
    expect(mailService.sendOrderConfirmation).toHaveBeenCalledTimes(1);
  });
});
