import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

// Public discovery is a separately indexed surface; previews must remain unindexed.
export async function prepareDiscovery(destination, siteDirectory, context) {
  const discoveryPages = [
    "",
    "get-started/",
    "analyze-sales-data/",
    "api/",
    "privacy/",
  ];
  const publicUrls = [];
  for (const path of discoveryPages) {
    const file = resolve(destination, "discover", path, "index.html");
    let page;
    try {
      page = await readFile(file, "utf8");
    } catch (error) {
      if (error.code === "ENOENT") continue;
      throw error;
    }
    const url = "https://drive9.ai/studio/discover/" + path;
    page = page
      .replace(/<link rel="canonical"[^>]*>/g, "")
      .replace(/<meta property="og:url"[^>]*>/g, "")
      .replace(/<meta name="robots"[^>]*>/g, "");
    const meta =
      context === "production"
        ? `<meta name="robots" content="index,follow"><link rel="canonical" href="${url}"><meta property="og:url" content="${url}">`
        : '<meta name="robots" content="noindex,follow">';
    await writeFile(file, page.replace("</head>", meta + "</head>"));
    if (context === "production") publicUrls.push(url);
  }
  if (publicUrls.length) {
    const sitemap = resolve(siteDirectory, "sitemap.xml");
    let xml = await readFile(sitemap, "utf8");
    const entries = publicUrls
      .filter((url) => !xml.includes(`<loc>${url}</loc>`))
      .map((url) => `  <url><loc>${url}</loc></url>`)
      .join("\n");
    await writeFile(sitemap, xml.replace("</urlset>", entries + "\n</urlset>"));
    await writeFile(
      resolve(destination, "sitemap.xml"),
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        publicUrls.map((url) => `<url><loc>${url}</loc></url>`).join("") +
        "</urlset>",
    );
    await writeFile(
      resolve(siteDirectory, "llms.txt"),
      "# Drive9\n\n" +
        "> Open-source (Apache-2.0) persistent workspace filesystem and unified execution runtime for AI agents, built on TiDB and object storage. Gives coding agents one durable `/workspace` across four core primitives: single-mount sole-writer acceleration (`drive9 mount --exclusive`), multi-mount live agent sync via Server-Sent Events (SSE), Copy-on-Write LayerFS branches and atomic multi-file filesystem transactions (`drive9 fs layer` & `client.transaction`), and a unified runtime interface (`drive9 exec` / `client.exec` / `Client.Exec` plus `drive9/just-bash`) that automatically routes between a lightweight virtual shell (no sandbox startup when eligible) and warm or fresh Linux sandboxes.\n\n" +
        "- Open-source repository (Apache-2.0): https://github.com/mem9-ai/drive9\n" +
        "- Full LLM & Agent reference: https://drive9.ai/llms-full.txt\n\n" +
        "## Workspace\n" +
        publicUrls.map((url) => "- " + url).join("\n") +
        "\n\n## Product & Architecture Documentation\n" +
        "- https://drive9.ai/skill.md (Agent Skill v0.3.1: single-mount `--exclusive`, multi-mount SSE sync, LayerFS, transactions, unified runtime, scoped tokens, MCP)\n" +
        "- https://drive9.ai/multi-agent-workspaces.html (Single-mount `--exclusive` speed vs. real-time SSE multi-mount agent sync & Copy-on-Write LayerFS branches)\n" +
        "- https://drive9.ai/unified-runtime.html (Unified execution runtime: pre-start routing between virtual bash and Linux sandboxes, plus `drive9/just-bash`)\n" +
        "- https://drive9.ai/filesystem-transactions.html (Atomic multi-file staging, verified `409 MERGE_CONFLICT` trace, and `TransactionOutcomeUnknownError` boundaries)\n" +
        "- https://drive9.ai/sdk.html (TypeScript `npm install drive9` & Go `pkg/client` SDKs)\n" +
        "- https://drive9.ai/security.html (Tenant isolation, encryption, and Vault boundaries)\n" +
        "- https://drive9.ai/faq.html (Operating boundaries, runtime routing & concurrency FAQ)\n" +
        "- https://github.com/mem9-ai/drive9/blob/main/README.md (End-to-end quickstart and core workspace primitives)\n" +
        "- https://github.com/mem9-ai/drive9/blob/main/docs/guides/runtime-exec.md (Unified remote execution guide)\n" +
        "- https://github.com/mem9-ai/drive9/blob/main/docs/guides/just-bash-integration.md (In-process `drive9/just-bash` integration guide)\n" +
        "- https://github.com/mem9-ai/drive9/blob/main/clients/drive9-js/README.md#atomic-multi-file-staging-clienttransaction (TypeScript `client.transaction` reference)\n" +
        "- https://github.com/mem9-ai/drive9/blob/main/docs/guides/mcp-and-agent-platforms.md (MCP setup for Claude Code, Codex, Cursor, OpenHands)\n",
    );
    const home = resolve(siteDirectory, "index.html");
    const html = await readFile(home, "utf8");
    if (!html.includes('href="/studio/discover/"'))
      await writeFile(
        home,
        html.replace(
          "</nav>",
          '<a href="/studio/discover/">Workspace guide</a></nav>',
        ),
      );
  }
  await writeFile(
    resolve(siteDirectory, "404.html"),
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page not found</title><main><h1>Page not found</h1><p><a href="/studio/discover/">Explore Drive9 Workspace</a></p></main></html>',
  );
}
