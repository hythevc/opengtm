import { Code } from "lucide-react"
import { OriginCredit } from "@/components/brand"
import { PRODUCT_NAME, SOURCE_CODE_URL } from "@/lib/brand"
import { ConnectionHeader } from "./connection-header"

export function LauncherBrand() {
  return <section className="launcher-brand" aria-label={PRODUCT_NAME}>
    <ConnectionHeader />
    <nav className="launcher-project-links" aria-label="Project links">
      <a href={SOURCE_CODE_URL} target="_blank" rel="noreferrer"><Code size={15} aria-hidden="true" /> Source code</a>
    </nav>
  </section>
}

export function LauncherCommunity() {
  return <footer className="launcher-community">
    <p><OriginCredit /></p>
  </footer>
}
