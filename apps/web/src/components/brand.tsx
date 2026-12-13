import { LICENCE_NAME, LICENCE_URL, UPSTREAM_NAME, UPSTREAM_URL } from "@/lib/brand"

// "SC" set in Geist and outlined, the same artwork as the docs site's
// sourcecontacts-mark.svg. Colours follow the theme: a near-black tile in
// light mode, a near-white tile in dark mode.
const MARK_LETTERS = "M18.81 0.86Q14.04 0.86 10.57 -0.81Q7.11 -2.48 5.14 -5.48Q3.16 -8.48 2.86 -12.5L9.99 -12.88Q10.32 -10.41 11.43 -8.68Q12.53 -6.96 14.39 -6.07Q16.25 -5.18 18.92 -5.18Q21.19 -5.18 22.78 -5.75Q24.36 -6.31 25.2 -7.42Q26.04 -8.53 26.04 -10.15Q26.04 -11.63 25.33 -12.77Q24.62 -13.91 22.62 -14.86Q20.62 -15.8 16.7 -16.72Q11.94 -17.83 9.08 -19.21Q6.21 -20.6 4.92 -22.67Q3.63 -24.74 3.63 -27.86Q3.63 -31.23 5.29 -33.79Q6.94 -36.34 10.04 -37.77Q13.14 -39.2 17.45 -39.2Q22.03 -39.2 25.23 -37.56Q28.43 -35.91 30.26 -33.05Q32.1 -30.19 32.51 -26.48L25.42 -26.11Q25.19 -28.22 24.19 -29.8Q23.19 -31.38 21.48 -32.27Q19.77 -33.16 17.34 -33.16Q14.3 -33.16 12.54 -31.77Q10.78 -30.38 10.78 -28.12Q10.78 -26.58 11.53 -25.56Q12.28 -24.54 14.15 -23.79Q16.02 -23.04 19.44 -22.25Q24.59 -21.15 27.61 -19.49Q30.63 -17.83 31.91 -15.61Q33.19 -13.38 33.19 -10.52Q33.19 -7.02 31.41 -4.46Q29.62 -1.89 26.4 -0.51Q23.17 0.86 18.81 0.86ZM56.14 0.86Q50.92 0.86 46.92 -1.53Q42.91 -3.92 40.65 -8.39Q38.39 -12.86 38.39 -19.12Q38.39 -25.26 40.6 -29.77Q42.8 -34.28 46.82 -36.74Q50.84 -39.2 56.22 -39.2Q63.56 -39.2 67.62 -35.56Q71.68 -31.92 72.89 -25.36L65.56 -25.01Q64.85 -28.79 62.53 -30.94Q60.21 -33.09 56.22 -33.09Q52.96 -33.09 50.59 -31.38Q48.22 -29.67 46.94 -26.53Q45.65 -23.39 45.65 -19.12Q45.65 -14.8 46.96 -11.69Q48.27 -8.58 50.64 -6.91Q53.01 -5.25 56.18 -5.25Q60.45 -5.25 62.79 -7.59Q65.13 -9.93 65.75 -14.02L73.11 -13.67Q72.36 -9.17 70.2 -5.92Q68.04 -2.67 64.51 -0.9Q60.99 0.86 56.14 0.86Z"

export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return <svg viewBox="0 0 128 128" width={size} height={size} className={className} aria-hidden="true" focusable="false">
    <rect width="128" height="128" rx="26" style={{ fill: "var(--gtm-accent)" }} />
    <path transform="translate(26.41 83.17)" style={{ fill: "var(--gtm-accent-foreground)" }} d={MARK_LETTERS} />
  </svg>
}

/** The origin credit required wherever people look for what this product is built on. */
export function OriginCredit({ linkClassName }: { linkClassName?: string }) {
  return <>Based on <a className={linkClassName} href={UPSTREAM_URL} target="_blank" rel="noreferrer">{UPSTREAM_NAME}</a>, licensed under{" "}
    <a className={linkClassName} href={LICENCE_URL} target="_blank" rel="noreferrer">{LICENCE_NAME}</a></>
}
