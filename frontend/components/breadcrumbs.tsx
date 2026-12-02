import Link from "next/link";

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-text-muted">{items.map((item, index) => <span key={`${item.label}-${index}`} className="inline-flex items-center gap-2">{index > 0 && <span aria-hidden="true" className="text-slate-300">/</span>}{item.href ? <Link href={item.href} className="transition hover:text-primary">{item.label}</Link> : <span className="max-w-[240px] truncate font-medium text-secondary" aria-current="page">{item.label}</span>}</span>)}</nav>;
}
