// The product name shown to users. Internal identifiers (storage keys, events,
// window bridges, env vars, binary and MCP names) keep the upstream OpenGTM
// names so upstream changes keep merging.
export const PRODUCT_NAME = "SourceContacts"
export const PRODUCT_DESCRIPTOR = "SourceContacts Research"

// AGPL-3.0 section 13: people who use this modified version over a network are
// offered its source code at this address.
export const SOURCE_CODE_URL = "https://github.com/hythevc/opengtm"
export const UPSTREAM_NAME = "OpenGTM"
export const UPSTREAM_URL = "https://github.com/debpalash/OpenGTM"
// AGPL-3.0 section 5(a): the modification notice states the date.
export const MODIFICATION_NOTICE =
  "This is a modified version of OpenGTM 4.1.0 (upstream commit a517e42). The modifications began on 12 December 2026."
export const LICENCE_NAME = "AGPL-3.0"
export const LICENCE_URL = "https://www.gnu.org/licenses/agpl-3.0.html"

export const pageTitle = (page: string) => `${page} | ${PRODUCT_NAME}`
