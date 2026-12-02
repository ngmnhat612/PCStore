import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { demoOrders } from "@/lib/orders";
import { formatDate, formatPrice } from "@/lib/utils";

export default function OrdersPage() {
  return <div><div className="mb-4"><h2 className="font-semibold text-secondary">Lịch sử mua hàng</h2><p className="text-xs text-text-muted">Theo dõi các đơn hàng đã đặt trong tài khoản.</p></div><div className="space-y-3">{demoOrders.map((order) => <Card key={order.id} className="p-4 sm:p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-secondary">{order.id}</p><Badge variant={order.status === "Đã giao" ? "success" : "info"}>{order.status}</Badge></div><p className="mt-1 text-xs text-text-muted">Ngày đặt: {formatDate(order.date)} · {order.items} sản phẩm</p></div><div className="flex items-center justify-between gap-4 sm:justify-end"><div className="sm:text-right"><p className="text-[11px] text-text-muted">Tổng thanh toán</p><p className="price text-primary">{formatPrice(order.total)}</p></div><Button asChild size="sm" variant="outline"><Link href={`/account/orders/${order.id}`}>Chi tiết</Link></Button></div></div><div className="mt-3 border-t border-border pt-3 text-xs text-text-secondary">{order.lines.map((line) => `${line.name} × ${line.quantity}`).join(" · ")}</div></Card>)}</div><div className="mt-5 text-center"><Button asChild variant="outline"><Link href="/products">Tiếp tục mua sắm</Link></Button></div><p className="mt-4 text-[11px] text-text-muted">Đây là dữ liệu đơn hàng mẫu. Dữ liệu thực tế và phân trang lịch sử sẽ lấy từ Order API.</p></div>;
}
