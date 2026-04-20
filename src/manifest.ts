const manifest = {
  apiVersion: 1,
  id: "knowledge-base",
  displayName: "Knowledge",
  version: "0.1.0",
  description: "Integração com AnythingLLM para gerenciamento de base de conhecimento",
  author: "Paperclip",
  categories: ["ui"],
  entrypoints: {
    worker: "dist/worker.js",
    ui: "dist/ui",
  },
  capabilities: [
    "plugin.state.read",
    "plugin.state.write",
    "ui.page.register",
    "ui.sidebar.register",
    "ui.action.register",
    "agent.tools.register",
  ],
  tools: [
    {
      name: "query-knowledge-base",
      displayName: "Query Knowledge Base",
      description: "Pesquisa documentos na base de conhecimento usando AnythingLLM.",
    },
  ],
  ui: {
    slots: [
      {
        type: "sidebar",
        id: "knowledge-sidebar",
        displayName: "Knowledge",
        exportName: "KnowledgeSidebar",
      },
      {
        type: "page",
        id: "knowledge-page",
        displayName: "Knowledge",
        exportName: "KnowledgePage",
        routePath: "knowledge-base",
      },
    ],
  },
};

export default manifest;
