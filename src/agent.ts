import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam, Tool, ToolResultBlockParam } from "@anthropic-ai/sdk/resources/messages";
import { ComposioMcpClient } from "./mcp-client.js";

export class Agent {
  private readonly anthropic: Anthropic;
  private tools: Tool[] = [];

  constructor(
    private readonly mcp: ComposioMcpClient,
    private readonly model: string,
    apiKey?: string,
  ) {
    this.anthropic = new Anthropic({ apiKey });
  }

  async init(): Promise<void> {
    await this.mcp.connect();
    const mcpTools = await this.mcp.listTools();
    this.tools = mcpTools.map((tool) => ({
      name: tool.name,
      description: tool.description ?? "",
      input_schema: tool.inputSchema as Tool["input_schema"],
    }));
  }

  get toolCount(): number {
    return this.tools.length;
  }

  async run(task: string, onEvent?: (line: string) => void): Promise<string> {
    const messages: MessageParam[] = [{ role: "user", content: task }];

    for (let turn = 0; turn < 20; turn++) {
      const response = await this.anthropic.messages.create({
        model: this.model,
        max_tokens: 4096,
        tools: this.tools,
        messages,
      });

      messages.push({ role: "assistant", content: response.content });

      if (response.stop_reason !== "tool_use") {
        return response.content
          .filter((block) => block.type === "text")
          .map((block) => block.text)
          .join("\n");
      }

      const toolResults: ToolResultBlockParam[] = [];
      for (const block of response.content) {
        if (block.type !== "tool_use") continue;
        onEvent?.(`-> calling ${block.name}(${JSON.stringify(block.input)})`);
        try {
          const result = await this.mcp.callTool(
            block.name,
            block.input as Record<string, unknown>,
          );
          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: JSON.stringify(result),
          });
        } catch (err) {
          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: `Error calling tool: ${(err as Error).message}`,
            is_error: true,
          });
        }
      }

      messages.push({ role: "user", content: toolResults });
    }

    return "Reached max turns without a final answer.";
  }
}
