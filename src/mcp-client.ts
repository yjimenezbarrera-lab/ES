import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";

export interface McpTool {
  name: string;
  description?: string;
  inputSchema: Record<string, unknown>;
}

export class ComposioMcpClient {
  private client: Client;
  private connected = false;

  constructor(
    private readonly url: string,
    private readonly apiKey?: string,
  ) {
    this.client = new Client({ name: "composio-mcp-agent", version: "0.1.0" });
  }

  async connect(): Promise<void> {
    if (this.connected) return;

    const endpoint = new URL(this.url);
    const requestInit: RequestInit | undefined = this.apiKey
      ? { headers: { Authorization: `Bearer ${this.apiKey}` } }
      : undefined;

    try {
      await this.client.connect(
        new StreamableHTTPClientTransport(endpoint, { requestInit }),
      );
    } catch (err) {
      // Some MCP servers only speak the older HTTP+SSE transport; fall back.
      this.client = new Client({ name: "composio-mcp-agent", version: "0.1.0" });
      await this.client.connect(
        new SSEClientTransport(endpoint, { requestInit }),
      );
    }

    this.connected = true;
  }

  async listTools(): Promise<McpTool[]> {
    const { tools } = await this.client.listTools();
    return tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema as Record<string, unknown>,
    }));
  }

  async callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    const result = await this.client.callTool({ name, arguments: args });
    return result.content;
  }

  async close(): Promise<void> {
    if (this.connected) {
      await this.client.close();
      this.connected = false;
    }
  }
}
