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
        "> Persistent cloud filesystem and workspace runtime for AI agents, built on TiDB and object storage. Decouples durable workspace files from disposable sandboxes via multi-mount FUSE workspaces, atomic multi-file filesystem transactions (`client.transaction` in TypeScript and `Client.Transaction` in Go), Copy-on-Write LayerFS branches for parallel multi-agent attempts, path-scoped delegated handoff tokens, remote execution (`drive9 exec`), and a built-in stdio MCP server (`drive9 mcp`).\n\n" +
        "- Open-source repository (Apache-2.0): https://github.com/mem9-ai/drive9\n" +
        "- Full LLM & Agent reference: https://drive9.ai/llms-full.txt\n\n" +
        "## Workspace\n" +
        publicUrls.map((url) => "- " + url).join("\n") +
        "\n\n## Product & Developer Documentation\n" +
        "- https://drive9.ai/skill.md (Agent Skill v0.3.0: CLI, multi-mount, LayerFS, filesystem transactions, scoped tokens, exec, MCP)\n" +
        "- https://drive9.ai/filesystem-transactions.html (Atomic multi-file staging, `409 MERGE_CONFLICT` trace, and `TransactionOutcomeUnknownError` boundaries)\n" +
        "- https://drive9.ai/multi-agent-workspaces.html (Shared multi-mount SSE workspaces vs. Copy-on-Write LayerFS branches)\n" +
        "- https://drive9.ai/sdk.html (TypeScript `npm install drive9` & Go `pkg/client` SDKs)\n" +
        "- https://drive9.ai/security.html (Tenant isolation, encryption, and Vault boundaries)\n" +
        "- https://drive9.ai/faq.html (Operating boundaries & quickstart FAQ)\n" +
        "- https://github.com/mem9-ai/drive9/blob/main/README.md (Architecture, FUSE profiles, and LayerFS overview)\n" +
        "- https://github.com/mem9-ai/drive9/blob/main/clients/drive9-js/README.md#atomic-multi-file-staging-clienttransaction (TypeScript `client.transaction` reference)\n" +
        "- https://github.com/mem9-ai/drive9/blob/main/docs/guides/runtime-exec.md (Remote sandbox execution guide)\n" +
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
