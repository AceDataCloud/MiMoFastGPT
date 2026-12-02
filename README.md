# Ace Data Cloud MiMo 2.6 for FastGPT

![MiMo](logo.png)

Add a MiMo text completion to a FastGPT workflow with its own Ace Data Cloud application key. A workflow can summarize or classify text and pass the final answer and reported usage to later nodes. The tool calls `/mimo/chat/completions` with one prompt, thinking disabled, and a 2048-token completion budget. [API contract](https://docs.acedata.cloud/openapi/mimo.json)

## Quick start

1. Install the plugin and configure an application key with access to the MiMo endpoint. [Applications](https://platform.acedata.cloud/console/applications)
2. Add **Ace Data Cloud MiMo 2.6** to your workflow. Select **MiMo 2.6 Pro** or **MiMo 2.6 Flash**, enter up to 8000 characters or connect a text field from an earlier node, then enable **Confirm billable request**.
3. Run the node once and use **Answer text** downstream. Separate outputs report the requested model, the API model, the finish reason, token counts, and the trace ID. A `length` finish reason indicates that the completion reached its response limit.

Each invocation is stateless and uses the key configured in this plugin. After a timeout, check the original application request before retrying. [Privacy](PRIVACY.md)

## Development

Use Node.js 22+ and pnpm 10. Run `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm run type-check`, `pnpm run build`, `pnpm run check`, and `pnpm run pack`. The tests use fixtures. [Apache 2.0 license](LICENSE) · [MiMo product artwork](https://cdn.acedata.cloud/uploads/4a3cfcb5-0e88-4fa8-aa9b-3deffa5fb12a.svg)
