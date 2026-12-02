"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/utils";

const steps = ["Địa chỉ giao hàng", "Ưu đãi & điểm", "Xác nhận đơn"];
export function CheckoutClient() {
  const { cart, subtotal, user, login, adjustPoints, clearCart, toast } = useApp();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState(user?.address || "");
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [points, setPoints] = useState(0);
  const [payment, setPayment] = useState("cod");
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      let savedDefault = "";
      try {
        const savedAddresses = JSON.parse(localStorage.getItem("pcstore-addresses") || "[]") as { address: string; isDefault: boolean }[];
        savedDefault = savedAddresses.find((item) => item.isDefault)?.address || "";
      } catch {
        savedDefault = "";
      }
      setAddress(savedDefault || user.address || "");
    }
  }, [user]);
  const maxPoints = user?.points || 0;
  const shipping = subtotal >= 10000000 ? 0 : 30000;
  const tax = Math.round(subtotal * 0.1);
  const pointDiscount = points * 1000;
  const total = Math.max(0, subtotal + shipping + tax - discount - pointDiscount);
  const hasCart = cart.length > 0;
  const formattedOrder = useMemo(() => cart.map((item) => `${item.name} (${item.variantLabel}) x ${item.quantity}`).join("; "), [cart]);

  function applyCoupon() {
    if (!/^[A-Za-z0-9]{5}$/.test(coupon.trim())) {
      setDiscount(0);
      toast("Mã giảm giá không đúng định dạng", "Mã gồm đúng 5 ký tự chữ hoặc số.", "error");
      return;
    }
    if (coupon.trim().toUpperCase() === "PC026") {
      setDiscount(Math.round(subtotal * 0.1));
      toast("Áp dụng mã thành công", "Mã PC026 giảm 10% trên tạm tính.");
    } else {
      setDiscount(0);
      toast("Mã giảm giá chưa hợp lệ", "Mã demo PC026 gồm đúng 5 ký tự chữ/số.", "error");
    }
  }

  function placeOrder() {
    if (!hasCart || !name.trim() || !email.trim() || !phone.trim() || !address.trim()) return;
    setSubmitting(true);
    const orderId = `PC-${Date.now().toString().slice(-8)}`;
    const earnedPoints = Math.floor(total / 10000);
    sessionStorage.setItem("pcstore-last-order", JSON.stringify({ orderId, name, email, phone, address, total, earnedPoints, items: formattedOrder, payment }));
    if (!user) login(email, name, address, phone); // Demo guest flow: create a local customer profile after checkout.
    adjustPoints(earnedPoints - points);
    clearCart();
    router.push(`/checkout/success?order=${orderId}`);
  }

  if (!hasCart) return <Card className="p-12 text-center"><h2 className="text-xl font-semibold tracking-tight">Chưa có sản phẩm để thanh toán</h2><p className="mt-2 text-sm text-text-secondary">Thêm sản phẩm vào giỏ hàng trước khi tiếp tục.</p><Button asChild className="mt-4"><Link href="/products">Khám phá sản phẩm</Link></Button></Card>;

  return <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
    <div>
      <ol className="mb-6 grid grid-cols-3 gap-3" aria-label="Các bước thanh toán">{steps.map((label, index) => <li key={label} aria-current={step === index ? "step" : undefined}><div className={`h-1 rounded-full transition ${step >= index ? "bg-primary" : "bg-slate-200"}`}/><p className={`mt-2 text-xs font-semibold ${step === index ? "text-primary" : step > index ? "text-secondary" : "text-text-muted"}`}><span className="tabular-nums">{index + 1}.</span> {label}{step > index ? " · Xong" : ""}</p></li>)}</ol>
      <Card className="p-6 sm:p-8">
        {step === 0 && <><h2 className="text-xl font-semibold tracking-tight text-secondary">Thông tin người nhận</h2><p className="mt-1 text-sm text-text-secondary">Bạn có thể mua hàng mà không cần đăng nhập.</p><form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); setStep(1); }}><label><span className="field-label">Họ và tên *</span><Input value={name} onChange={(event) => setName(event.target.value)} required placeholder="Nguyễn Văn A"/></label><label><span className="field-label">Email *</span><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="email@example.com"/></label><label><span className="field-label">Số điện thoại *</span><Input value={phone} onChange={(event) => setPhone(event.target.value)} required placeholder="09xxxxxxxx"/></label><label className="sm:col-span-2"><span className="field-label">Địa chỉ giao hàng *</span><Input value={address} onChange={(event) => setAddress(event.target.value)} required placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố"/></label><div className="rounded-lg bg-primary-soft p-3.5 text-xs leading-5 text-blue-900 sm:col-span-2">{user ? "Thông tin tài khoản đã được điền trước một phần. Hãy bổ sung số điện thoại và địa chỉ giao hàng." : "Bạn đang thanh toán với tư cách khách. Thông tin đơn hàng sẽ được gắn với tài khoản theo quy trình backend khi hoàn tất."}</div><div className="sm:col-span-2 flex justify-end"><Button type="submit">Tiếp tục</Button></div></form></>}
        {step === 1 && <><h2 className="text-xl font-semibold tracking-tight text-secondary">Mã giảm giá & điểm tích lũy</h2><p className="mt-1 text-sm text-text-secondary">Áp dụng ưu đãi trước khi xác nhận đơn hàng.</p><div className="mt-6 rounded-xl border border-border p-5"><p className="mb-3 text-sm font-semibold text-secondary">Mã giảm giá</p><div className="flex gap-2"><Input value={coupon} onChange={(event) => setCoupon(event.target.value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 5).toUpperCase())} maxLength={5} placeholder="Nhập mã 5 ký tự" aria-label="Mã giảm giá" className="uppercase tracking-widest"/><Button variant="outline" onClick={applyCoupon}>Áp dụng</Button></div>{discount > 0 && <p className="mt-2 text-xs font-semibold text-success">Bạn được giảm {formatPrice(discount)}.</p>}<p className="mt-2 text-[11px] text-text-muted">Mã demo: PC026 (5 ký tự chữ/số). Quy tắc tối đa 10 lượt sử dụng và không hết hạn sẽ do backend xác nhận.</p></div><div className="mt-4 rounded-xl border border-border p-5"><p className="mb-3 text-sm font-semibold text-secondary">Điểm tích lũy</p><p className="text-sm text-text-secondary">Số điểm hiện có: <strong className="text-secondary">{maxPoints} điểm</strong> · Giá trị quy đổi demo: {formatPrice(maxPoints * 1000)}</p><label className="field-label mt-3" htmlFor="points">Số điểm muốn sử dụng</label><Input id="points" type="number" min="0" max={maxPoints} value={points} onChange={(event) => setPoints(Math.max(0, Math.min(maxPoints, Number(event.target.value))))} disabled={!user}/>{!user && <p className="mt-2 text-xs text-text-muted">Đăng nhập để sử dụng điểm tích lũy.</p>}</div><div className="mt-5 flex justify-between"><Button variant="outline" onClick={() => setStep(0)}>Quay lại</Button><Button onClick={() => setStep(2)}>Tiếp tục</Button></div></>}
        {step === 2 && <><h2 className="text-xl font-semibold tracking-tight text-secondary">Xác nhận đơn hàng</h2><p className="mt-1 text-sm text-text-secondary">Kiểm tra thông tin trước khi đặt hàng.</p><div className="mt-5 space-y-4"><div className="rounded-xl bg-surface-muted p-4"><p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">Thông tin người nhận</p><p className="font-semibold text-secondary">{name}</p><p className="mt-1 text-sm text-text-secondary">{email} · {phone}</p><p className="text-sm text-text-secondary">{address}</p></div><div className="rounded-xl border border-border p-4"><p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-text-muted">Sản phẩm</p>{cart.map((item) => <div key={`${item.productId}-${item.variantId}`} className="flex justify-between gap-4 py-2 text-sm"><div><p className="font-semibold text-secondary">{item.name}</p><p className="text-xs text-text-muted">{item.variantLabel} · SL {item.quantity}</p></div><span className="shrink-0 font-semibold">{formatPrice(item.price * item.quantity)}</span></div>)}</div><div><p className="field-label">Phương thức thanh toán</p><label className="flex cursor-pointer items-center gap-3 rounded-lg border border-primary bg-primary-soft p-3.5 text-sm font-medium"><input type="radio" checked={payment === "cod"} onChange={() => setPayment("cod")} className="accent-primary"/> Thanh toán khi nhận hàng (COD)</label></div></div><div className="mt-5 flex flex-col-reverse justify-between gap-2 sm:flex-row"><Button variant="outline" onClick={() => setStep(1)}>Quay lại</Button><Button disabled={submitting} onClick={placeOrder}>{submitting ? "Đang xử lý..." : "Xác nhận đặt hàng"}</Button></div></>}
      </Card>
    </div>
    <Card className="h-fit p-6 lg:sticky lg:top-36"><h2 className="text-lg font-semibold tracking-tight text-secondary">Tóm tắt thanh toán</h2><div className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><span className="text-text-secondary">Tạm tính</span><span>{formatPrice(subtotal)}</span></div><div className="flex justify-between"><span className="text-text-secondary">Thuế tạm tính (10%)</span><span>{formatPrice(tax)}</span></div><div className="flex justify-between"><span className="text-text-secondary">Vận chuyển</span><span>{shipping ? formatPrice(shipping) : "Miễn phí"}</span></div>{discount > 0 && <div className="flex justify-between text-success"><span>Giảm giá</span><span>-{formatPrice(discount)}</span></div>}{pointDiscount > 0 && <div className="flex justify-between text-success"><span>Điểm tích lũy</span><span>-{formatPrice(pointDiscount)}</span></div>}<div className="border-t border-border pt-3"><div className="flex items-baseline justify-between"><span className="font-semibold">Tổng cộng</span><span className="price text-2xl text-primary">{formatPrice(total)}</span></div></div></div><p className="mt-4 text-[11px] leading-5 text-text-muted">Giá trị thuế, phí vận chuyển và điểm trong scaffold là dữ liệu minh họa. Backend sẽ là nguồn xác nhận cuối cùng.</p></Card>
  </div>;
}
