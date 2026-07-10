# composio-mcp-agent

A small Node.js/TypeScript AI agent that connects to [Composio](https://composio.dev)'s
MCP server and lets Claude use whatever tools you've connected there (Gmail, Slack,
GitHub, Notion, etc.) to complete tasks.

## How it works

- `src/mcp-client.ts` connects to a Composio MCP endpoint over Streamable HTTP
  (falling back to SSE) using the official MCP TypeScript SDK, and exposes
  `listTools()` / `callTool()`.
- `src/agent.ts` runs an agentic loop against the Anthropic API: it gives Claude
  the MCP tools' schemas, and whenever Claude requests a tool call, forwards it
  to Composio's MCP server and feeds the result back until Claude produces a
  final answer.
- `src/index.ts` is the CLI: run it with a task as an argument, or with no
  arguments for an interactive prompt.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in:
   - `ANTHROPIC_API_KEY` — your Anthropic API key.
   - `COMPOSIO_MCP_URL` — the MCP URL generated from your Composio dashboard
     (it already embeds the auth for your connected apps). Defaults to the
     generic `https://connect.composio.dev/mcp` endpoint.
   - `COMPOSIO_API_KEY` — only needed if your MCP URL does *not* already embed
     auth; sent as a Bearer token.

3. Run it:

   ```bash
   npm run dev "list my unread emails from today"
   ```

   or start an interactive session:

   ```bash
   npm run dev
   ```

## Build

```bash
npm run build
npm start "your task here"
```
