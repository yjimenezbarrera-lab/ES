import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { ComposioMcpClient } from "./mcp-client.js";
import { Agent } from "./agent.js";

async function main(): Promise<void> {
  const anthropicApiKey = process.env.ANTHROPIC_API_KEY;
  if (!anthropicApiKey) {
    console.error("Missing ANTHROPIC_API_KEY. Copy .env.example to .env and fill it in.");
    process.exit(1);
  }

  const mcpUrl = process.env.COMPOSIO_MCP_URL ?? "https://connect.composio.dev/mcp";
  const composioApiKey = process.env.COMPOSIO_API_KEY || undefined;
  const model = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5";

  const mcp = new ComposioMcpClient(mcpUrl, composioApiKey);
  const agent = new Agent(mcp, model, anthropicApiKey);

  console.log(`Connecting to Composio MCP server at ${mcpUrl} ...`);
  await agent.init();
  console.log(`Connected. ${agent.toolCount} tool(s) available.\n`);

  const taskArg = process.argv.slice(2).join(" ").trim();
  if (taskArg) {
    const answer = await agent.run(taskArg, (line) => console.log(line));
    console.log(`\n${answer}`);
    await mcp.close();
    return;
  }

  console.log("Interactive mode. Type a task and press enter (Ctrl+C to exit).\n");
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    for (;;) {
      const task = await rl.question("> ");
      if (!task.trim()) continue;
      const answer = await agent.run(task, (line) => console.log(line));
      console.log(`\n${answer}\n`);
    }
  } finally {
    rl.close();
    await mcp.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
