"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/components/providers";

type Address = { id: number; name: string; phone: string; address: string; isDefault: boolean };
const sampleAddresses: Address[] = [
  { id: 1, name: "Nguyễn Minh Anh", phone: "0900 000 000", address: "12 Nguyễn Trãi, Phường Phước Tiến, Nha Trang", isDefault: true },
  { id: 2, name: "Nguyễn Minh Anh", phone: "0900 000 000", address: "25 Lê Thánh Tôn, Nha Trang", isDefault: false }
];

export default function AddressesPage() {
  const { toast } = useApp();
  const [addresses, setAddresses] = useState<Address[]>(sampleAddresses);
  const [hydrated, setHydrated] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("pcstore-addresses");
      if (saved) setAddresses(JSON.parse(saved) as Address[]);
    } catch {
      localStorage.removeItem("pcstore-addresses");
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem("pcstore-addresses", JSON.stringify(addresses));
  }, [addresses, hydrated]);

  function openAddForm() {
    setEditingId(null); setName(""); setPhone(""); setAddress(""); setFormOpen(true);
  }

  function openEditForm(item: Address) {
    setEditingId(item.id); setName(item.name); setPhone(item.phone); setAddress(item.address); setFormOpen(true);
  }

  function saveAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingId !== null) {
      setAddresses((current) => current.map((item) => item.id === editingId ? { ...item, name, phone, address } : item));
      toast("Đã cập nhật địa chỉ demo");
    } else {
      setAddresses((current) => [...current, { id: Date.now(), name, phone, address, isDefault: current.length === 0 }]);
      toast("Đã thêm địa chỉ demo");
    }
    setFormOpen(false); setEditingId(null); setName(""); setPhone(""); setAddress("");
  }

  function setDefault(id: number) {
    setAddresses((current) => current.map((item) => ({ ...item, isDefault: item.id === id })));
    toast("Đã đổi địa chỉ mặc định");
  }

  function deleteAddress(id: number) {
    setAddresses((current) => {
      const next = current.filter((item) => item.id !== id);
      if (current.find((item) => item.id === id)?.isDefault && next.length) next[0] = { ...next[0], isDefault: true };
      return next;
    });
    toast("Đã xóa địa chỉ demo", undefined, "info");
  }

  return <div className="space-y-4">
    <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold text-secondary">Sổ địa chỉ</h2><p className="text-xs text-text-muted">Thêm, chỉnh sửa và chọn địa chỉ giao hàng mặc định.</p></div><Button size="sm" onClick={openAddForm}>Thêm địa chỉ</Button></div>
    {formOpen && <Card className="p-5"><h3 className="mb-4 font-semibold">{editingId !== null ? "Chỉnh sửa địa chỉ" : "Địa chỉ mới"}</h3><form onSubmit={saveAddress} className="grid gap-3 sm:grid-cols-2"><div><label htmlFor="address-name" className="field-label">Tên người nhận</label><Input id="address-name" required placeholder="Tên người nhận" value={name} onChange={(event) => setName(event.target.value)}/></div><div><label htmlFor="address-phone" className="field-label">Số điện thoại</label><Input id="address-phone" required placeholder="Số điện thoại" value={phone} onChange={(event) => setPhone(event.target.value)}/></div><div className="sm:col-span-2"><label htmlFor="address-full" className="field-label">Địa chỉ đầy đủ</label><Input id="address-full" required placeholder="Địa chỉ đầy đủ" value={address} onChange={(event) => setAddress(event.target.value)}/></div><div className="flex gap-2 sm:col-span-2"><Button type="submit">Lưu địa chỉ</Button><Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Hủy</Button></div></form></Card>}
    {addresses.map((item) => <Card key={item.id} className="p-4 sm:p-5"><div className="flex items-start gap-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-secondary">{item.name}</p>{item.isDefault && <Badge variant="success">Mặc định</Badge>}</div><p className="mt-1 text-sm text-text-secondary">{item.phone}</p><p className="mt-1 text-sm text-text-secondary">{item.address}</p><div className="mt-3 flex flex-wrap gap-2">{!item.isDefault && <Button size="sm" variant="outline" onClick={() => setDefault(item.id)}>Đặt mặc định</Button>}<Button size="sm" variant="outline" onClick={() => openEditForm(item)}>Sửa</Button><Button size="sm" variant="ghost" className="text-danger hover:bg-danger-soft" onClick={() => deleteAddress(item.id)}>Xóa</Button></div></div></div></Card>)}
    <p className="text-[11px] text-text-muted">Danh sách địa chỉ đang lưu demo trong trình duyệt. API Address Book sẽ được kết nối khi backend sẵn sàng.</p>
  </div>;
}
