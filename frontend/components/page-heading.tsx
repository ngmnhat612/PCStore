import type { ReactNode } from "react";

export function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div>{eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}<h1 className="text-3xl font-bold tracking-tight text-secondary sm:text-4xl">{title}</h1>{description && <p className="mt-3 max-w-2xl text-[15px] leading-7 text-text-secondary">{description}</p>}</div>{action}</div>;
}
