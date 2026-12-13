import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BrandMark, OriginCredit } from "@/components/brand"
import { MODIFICATION_NOTICE, PRODUCT_DESCRIPTOR, PRODUCT_NAME, SOURCE_CODE_URL } from "@/lib/brand"

/** Settings → About: what this product is, what it is built on, and where its source code is. */
export function About() {
  return <Card>
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-sm"><BrandMark size={20} /> {PRODUCT_DESCRIPTOR}</CardTitle>
      <CardDescription>
        {PRODUCT_NAME} sells researched packs of named buyer contacts. A person checks every pack before it is delivered.
        This workbench is where that research is done. {PRODUCT_NAME} is a UK business.
      </CardDescription>
    </CardHeader>
    <CardContent className="space-y-3 text-sm [&_a]:text-[var(--gtm-link)] [&_a]:underline [&_a]:underline-offset-2">
      <p><OriginCredit />. You can use, change and share this software under the terms of that licence.</p>
      <p>{MODIFICATION_NOTICE}</p>
      <p>
        <a href={SOURCE_CODE_URL} target="_blank" rel="noreferrer">Source code</a>
        {" "}({SOURCE_CODE_URL.replace("https://", "")})
      </p>
      <p>
        Third-party licences: <a href="/licenses/geist.txt" target="_blank" rel="noreferrer">Geist and Geist Mono</a>
        {" "}(SIL Open Font License 1.1), <a href="/licenses/react-bits.txt" target="_blank" rel="noreferrer">React Bits</a>.
      </p>
    </CardContent>
  </Card>
}
