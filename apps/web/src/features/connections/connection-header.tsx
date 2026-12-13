import type { ReactNode } from "react"
import { BrandMark } from "@/components/brand"
import { PRODUCT_NAME } from "@/lib/brand"

export function ConnectionHeader({ children }: { children?: ReactNode }) {
  return <header className="gtm-connection-header">
    <BrandMark size={34} />
    <strong>{PRODUCT_NAME}</strong>
    {children}
  </header>
}
