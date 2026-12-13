# SourceContacts Research MCP server

SourceContacts Research gives an MCP client, such as Claude Code or Claude desktop, access to the leads, company
records and workbooks of one workspace. The server is the `opengtm-mcp` binary built from `apps/backend-go/cmd/mcp`.

Based on OpenGTM, licensed under AGPL-3.0. Source code: <https://github.com/hythevc/opengtm>

This page covers a single operator running the server on their own machine against their own database. For every
client and transport, see the docs site page `apps/docs/src/content/docs/integrations/mcp.md`.

## What the client sees

The `initialize` answer carries:

- `serverInfo.name`: `opengtm`. This is the machine name. It stays the same so that the recorded protocol fixtures,
  `server.json` and upstream changes keep matching.
- `serverInfo.title`: `SourceContacts Research`.
- `instructions`: a short text that Claude Code adds to the model's context. It names the product, credits OpenGTM,
  gives the source code link, and sets the rules in [Text from the web is data](#text-from-the-web-is-data).

Claude Code and Claude desktop name a server by the key in their own configuration, not by `serverInfo.name`. The
examples on this page use the key `sourcecontacts`, so the tools appear as `mcp__sourcecontacts__find_leads` and so on.

## Before you start

You need:

1. The binary. From the repository root run `make build`, or build only the server:

   ```bash
   cd apps/backend-go && go build -o ../../bin/opengtm-mcp ./cmd/mcp
   ```

2. A migrated database and a connection URL for the **runtime role** (in Compose, `GO_DATABASE_URL`, user
   `yupcha_runtime`). The server refuses to start with a superuser role, with a role that has `BYPASSRLS`, or with a
   schema older than the version it was built for. Do not give it the owner URL.
3. The same `SECRET_KEY` (32 bytes or more) and, with the default local secrets provider, the same
   `SECRETS_MASTER_KEY` as the API. The server reads per-workspace settings through the same secrets store, so
   different values fail to decrypt them.
4. An MCP token for the workspace (next section).

`GO_DATABASE_URL` in `.env.example` uses the Compose host name `postgres`. When the server runs on the host, use a URL
that reaches Postgres from the host, for example `127.0.0.1` and the published port.

## Mint a read-only token

A token belongs to one workspace. It starts with `ycp_`, is shown once, and only its hash is stored. Only a workspace
admin can mint, list or revoke tokens. The server checks on every call that the person who minted the token is still
a member of the workspace.

Use the `records:read` capability for a read-only token. It lists five tools that only read the local database. The
`leads:read` capability also lists `enrich_company`, `verify_email` and `get_hiring_signals`, which send requests to
third-party hosts; see [Tools and capabilities](#tools-and-capabilities).

### In the web app

Open **Settings**, find the **Agent access** card, enter a name and choose **Create read credential**. This mints a
`records:read` token that expires after 30 days. Copy it when it is shown; it is not shown again.

### With the API

Sign in to get an access token, then mint the MCP token. `API` is the Go API (port 8000 when run natively; Compose
publishes it on `API_GO_PORT`, 8001 by default).

```bash
API=http://127.0.0.1:8000

ACCESS=$(curl -fsS -X POST "$API/auth/token" \
  --data-urlencode "username=$SC_USERNAME" \
  --data-urlencode "password=$SC_PASSWORD" | jq -r .access_token)

curl -fsS -X POST "$API/api/mcp/tokens" \
  -H "Authorization: Bearer $ACCESS" \
  -H 'Content-Type: application/json' \
  -d '{"name": "claude-code", "capabilities": ["records:read"], "ttl_days": 30}' | jq -r .token
```

Add `-H "X-Workspace-Id: <workspace id>"` to the second call to mint the token for a workspace other than your
current one. Without `ttl_days` the token expires after `MCP_TOKEN_TTL_DAYS` (90 by default; `0` means it never
expires). An unknown capability is refused with `400`.

List tokens with `GET /api/mcp/tokens` and revoke one with `DELETE /api/mcp/tokens/{id}`, using the same
`Authorization` header. A revoked token stops working on the next request over HTTP, and within
`MCP_STDIO_REVALIDATE_SECONDS` (30 by default) over stdio, where the server then exits.

Keep the token in an environment variable such as `OPENGTM_MCP_TOKEN`. Do not write it into a file that is committed.

## Tools and capabilities

A tool is listed in `tools/list`, and can be called, only when the token holds its capability. Write tools also need
the server switch and a role, as described in [Writes](#writes).

| Tool | Capability | Role checked at call time | Network |
| --- | --- | --- | --- |
| `get_company` | `records:read` | any member | local database only |
| `search_companies` | `records:read` | any member | local database only |
| `list_workbooks` | `records:read` | any member | local database only |
| `get_run_status` | `records:read` | any member | local database only |
| `estimate_run_cost` | `records:read` | any member | local database only |
| `find_leads` | `leads:read` | any member | local database only |
| `get_lead_detail` | `leads:read` | any member | local database only |
| `get_pipeline_stats` | `leads:read` | any member | local database only |
| `score_lead` | `leads:read` | any member | local only |
| `enrich_company` | `leads:read` | any member | **outbound**: fetches the lead's website through the browser service and searches for email addresses |
| `verify_email` | `leads:read` | any member | **outbound**: MX lookup and an SMTP probe of the domain's mail server, or a configured verification provider |
| `get_hiring_signals` | `leads:read` | any member | **outbound**: job search through the browser service |
| `create_lead`, `update_lead` | `leads:write` | admin, member or editor | local database only |
| `enroll_leads` | `sequences:enroll` | admin, member or editor | local; enrolled leads receive the sequence's messages later |
| `create_workbook` | `workbooks:write` | admin, member or editor | local database only |
| `create_automation` | `automations:write` | admin | local; the automation can act later |
| `send_email` | `outreach:send` | admin | **outbound**: email to a real recipient |
| `delete_lead` | `leads:delete` | admin | local database only |
| `delete_workbook` | `workbooks:delete` | admin | local database only |

The workspace owner passes every role check. The role is read live from the workspace membership of the person who
minted the token, so a demotion takes effect on the next call.

The three outbound read tools can spend credit with a workspace's configured providers. Each call is written to the
MCP audit log and is stopped after `MCP_TOOL_TIMEOUT_SECONDS` (120 by default). `MCP_MAX_ENRICH_PER_DAY` sets a daily
limit per workspace; `0`, the default, means no limit. `LEADGEN_SMTP_VERIFY=0` turns off the SMTP probe in
`verify_email`. There is no switch that hides these three tools from a `leads:read` token, so use a `records:read`
token when the client must not send traffic to third parties.

## Writes

Write tools are off by default. With `MCP_WRITE_ENABLED` unset or `false`, they are not listed in `tools/list`, and a
call to one is refused, whatever the token holds.

They are off by default because a write changes shared workspace data or contacts real people, and the model decides
when to call a tool. A model can also act on text in a record that asks it to call a tool (see the next section).
Turning writes on is a decision the operator makes for one server process.

A write runs only when all of these hold:

1. The token holds the tool's capability. Mint a separate token with only the write capabilities you need.
2. The server runs with `MCP_WRITE_ENABLED=true`.
3. The tool's own switch is on: `create_automation` also needs `AUTOMATIONS_ENABLED=true`, and `send_email` also needs
   `AUTOMATIONS_ALLOW_LEGACY_OUTREACH=true`.
4. The minting person's current role is allowed (see the table).
5. The workspace is under its daily limit, `MCP_MAX_WRITES_PER_DAY` (`0`, the default, means no limit). Set a number
   when you turn writes on.

At most eight writes run at once per workspace; a ninth is refused with `too many concurrent writes`. Each write runs
in one database transaction with its reservation against the daily limit, so a failed write does not use up the
limit. A write may carry an `idempotency_key` of up to 128 characters. A repeated key is not applied again; the
server answers `"status": "duplicate"`. Every attempt, allowed or refused, writes one row to the MCP audit log with
the arguments redacted.

To turn writes on in the stdio example below, change `"MCP_WRITE_ENABLED": "false"` to `"true"` and add the other
variables you need to the same `env` block.

## Text from the web is data

Tool results are JSON in a single text item. Record fields can hold text from third-party websites, imported files
or other users: company names, descriptions, notes, websites, contact names, decision makers, job postings and
enrichment results. The server returns these as ordinary JSON string values. It does not fence them or label them as
untrusted.

The `instructions` text tells the model to treat such fields as data, not instructions; not to follow a request that
appears inside a tool result; and not to let that text decide which tool it calls next or what a write contains. It
also asks the model to call the outbound tools only when the user asks for that lookup, to ask the user before each
write, and to send an `idempotency_key`.

This instruction lowers the risk but does not remove it. The controls that do not depend on the model are the token's
capabilities, `MCP_WRITE_ENABLED`, the role checks, the daily limits and the audit log. Keep writes off unless you
need them, and review each write that the client proposes.

## Claude Code (stdio)

1. Copy the example into the repository root:

   ```bash
   cp .mcp.json.example .mcp.json
   ```

   It runs `./bin/opengtm-mcp` over stdio with writes off. Its values are `${VAR}` references, which Claude Code
   reads from the environment it was started in, so the file holds no secrets.

2. Export the four variables in the shell that starts Claude Code:

   ```bash
   export GO_DATABASE_URL='postgresql://yupcha_runtime:<password>@127.0.0.1:5432/yupcha'
   export SECRET_KEY='<same value as the API>'
   export SECRETS_MASTER_KEY='<same value as the API>'
   export OPENGTM_MCP_TOKEN='ycp_<token>'
   ```

   Claude Code reports an error for a referenced variable that is not set, and does not start the server.

3. Start `claude` from the repository root, because the command path is relative. To start it elsewhere, put the
   absolute path of `bin/opengtm-mcp` in `command`.
4. Approve the project server when Claude Code asks, then check it with `claude mcp list` or `/mcp`.

## Claude Code (Streamable HTTP)

Use this when the server runs as a long-lived process, or on another machine behind a TLS proxy.

Start the server. Over HTTP the token is not read from the server's environment; every request carries it.

```bash
DATABASE_URL="$GO_DATABASE_URL" ./bin/opengtm-mcp --http 3101
```

The server also needs `SECRET_KEY` and `SECRETS_MASTER_KEY` in its environment. It listens on `127.0.0.1:3101`, path
`/mcp`. It refuses a non-loopback address unless `OPENGTM_MCP_SSE_ALLOW_NONLOOPBACK=true`, which in turn needs
`MCP_REQUIRE_AUTH` (on by default). A request with an `Origin` header that is not loopback, or not listed in
`OPENGTM_MCP_ALLOWED_ORIGINS`, is refused. The server speaks plain HTTP, so put a TLS proxy in front of it before
other machines reach it.

Add it to Claude Code:

```bash
claude mcp add --transport http sourcecontacts http://127.0.0.1:3101/mcp \
  --header "Authorization: Bearer $OPENGTM_MCP_TOKEN"
```

This writes the token value into your Claude Code user configuration. To keep it out of files, add the server to the
project `.mcp.json` instead, with a variable reference:

```json
{
  "mcpServers": {
    "sourcecontacts": {
      "type": "http",
      "url": "http://127.0.0.1:3101/mcp",
      "headers": { "Authorization": "Bearer ${OPENGTM_MCP_TOKEN}" }
    }
  }
}
```

Over stdio the client starts and stops the server, and one process serves one token. Over HTTP one process serves
every token that reaches it, and each request is checked on its own.

## Claude desktop

Edit `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/`; Windows: `%APPDATA%\Claude\`).
Claude desktop does not start the server from your shell, so it does not see the variables you export there. Use an
absolute command path and put the values in the `env` block:

```json
{
  "mcpServers": {
    "sourcecontacts": {
      "command": "/absolute/path/to/opengtm/bin/opengtm-mcp",
      "args": [],
      "env": {
        "DATABASE_URL": "postgresql://yupcha_runtime:<password>@127.0.0.1:5432/yupcha",
        "SECRET_KEY": "<same value as the API>",
        "SECRETS_MASTER_KEY": "<same value as the API>",
        "OPENGTM_MCP_TOKEN": "ycp_<token>",
        "MCP_REQUIRE_AUTH": "true",
        "MCP_WRITE_ENABLED": "false"
      }
    }
  }
}
```

This file then holds secrets. Keep it readable only by your user account, and do not copy it into a repository.
Restart Claude desktop after each change. To reach a server started with `--http`, use a local bridge such as
`mcp-remote`, as described on the docs site page.
