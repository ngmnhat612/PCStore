export type OrderLine = { name: string; quantity: number };
export type DemoOrder = { id: string; date: string; total: number; status: string; items: number; products: string[]; lines: OrderLine[] };

export const demoOrders: DemoOrder[] = [
  { id: "PC2026-1008", date: "2026-11-18", total: 23990000, status: "Đang giao", items: 1, products: ["Laptop Acer Nitro V 15 ANV15"], lines: [{ name: "Laptop Acer Nitro V 15 ANV15", quantity: 1 }] },
  { id: "PC2026-1002", date: "2026-11-08", total: 7880000, status: "Đã giao", items: 2, products: ["RAM Kingston Fury Beast 32GB DDR5", "SSD Samsung 990 PRO 2TB NVMe"], lines: [{ name: "RAM Kingston Fury Beast 32GB DDR5", quantity: 1 }, { name: "SSD Samsung 990 PRO 2TB NVMe", quantity: 1 }] },
  { id: "PC2026-0987", date: "2026-10-22", total: 16990000, status: "Đã giao", items: 1, products: ["VGA Gigabyte GeForce RTX 4070 SUPER"], lines: [{ name: "VGA Gigabyte GeForce RTX 4070 SUPER", quantity: 1 }] }
];

export const orderStatuses = ["Chờ xác nhận", "Đã xác nhận", "Đang giao", "Đã giao"];
