import { input, select } from "@inquirer/prompts";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { Tool } from "@modelcontextprotocol/sdk/types.js";

const mcpClient = new Client(
  {
    name: "text-client-audio",
    version: "1.0.0",
  },
  {
    capabilities: { sampling: {} },
  }
);

const transport = new StdioClientTransport({
  command: "node",
  args: ["build/server.js"],
  // stderr: "ignore",
});

async function main() {
  await mcpClient.connect(transport);
  const [{ tools }, { resources }, { resourceTemplates }] = await Promise.all([
    mcpClient.listTools(),
    // mcpClient.listPrompts(),
    mcpClient.listResources(),
    mcpClient.listResourceTemplates(),
  ]);

  console.log("Client Connected!");

  while (true) {
    const option = await select({
      message: "What you would like to do?",
      choices: ["Query", "Tools", "Resources", "Prompts"],
    });

    switch (option) {
      case "Tools":
        const toolName = await select({
          message: "Please select a tool you want to use",
          choices: tools.map((tool) => ({
            name: tool.annotations?.title || tool.name,
            value: tool.name,
            description: tool.description,
          })),
        });

        const tool = tools.find((item) => item.name === toolName);

        if (tool == null) {
          console.error("Tool not found");
        } else {
          await handleTool(tool);
        }
      // case "Resources":
      //   const resourcesUri = await select({
      //     message: "Please select a resource you want to access",
      //     choices: [
      //       ...resources.map((resource) => ({
      //         name: resource.name,
      //         value: resource.uri,
      //         description: resource.description,
      //       })),
      //       ...resourceTemplates.map((template) => ({
      //         name: template.name,
      //         value: template.uriTemplate,
      //         description: template.description,
      //       })),
      //     ],
      //   });

      //   const uri =
      //     resources.find((item) => item.uri === resourcesUri)?.uri ??
      //     resourceTemplates.find(
      //       (template) => template.uriTemplate === resourcesUri
      //     )?.uriTemplate;

      //   if (uri == null) {
      //     console.error("Resource not found");
      //   } else {
      //     await handleResource(uri);
      //   }
    }
  }
}

async function handleTool(tool: Tool) {
  const args: Record<string, string> = {};

  for (const [key, value] of Object.entries(
    tool.inputSchema.properties ?? {}
  )) {
    args[key] = await input({
      message: `Enter value for ${key} (${(value as { type: string }).type}):`,
    });
  }
  const res = await mcpClient.callTool({
    name: tool.name,
    arguments: args,
  });

  console.log((res.content as [{ text: string }])[0].text);
}

// async function handleResource(uri) {}

main();
