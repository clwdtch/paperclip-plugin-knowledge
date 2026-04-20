import { definePlugin, runWorker } from "@paperclipai/plugin-sdk";

const DEFAULT_API_URL = "http://localhost:3001";
const DEFAULT_API_KEY = "";

interface ApiConfig {
  url: string;
  key: string;
}

interface Workspace {
  id: number;
  name: string;
  slug: string;
  createdAt: string;
  openAiTemp?: number;
  lastUpdatedAt: string;
  openAiHistory: number;
  openAiPrompt?: string;
}

interface ChatMessage {
  id: string;
  type: "chat";
  close: boolean;
  error: string | null;
  chatId: string;
  textResponse: string;
  sources: Array<{ title: string; chunk: string; url?: string }>;
  finalizedAt?: string;
}

async function getApiConfig(ctx: Parameters<Parameters<typeof definePlugin>[0]["setup"]>[0]): Promise<ApiConfig> {
  const stored = await ctx.state.get({
    scopeKind: "instance",
    stateKey: "api-config",
  });
  if (stored && typeof stored === "object") {
    const config = stored as Partial<ApiConfig>;
    return {
      url: config.url ?? DEFAULT_API_URL,
      key: config.key ?? DEFAULT_API_KEY,
    };
  }
  return { url: DEFAULT_API_URL, key: DEFAULT_API_KEY };
}

async function anythingLlmRequest(
  config: ApiConfig,
  method: string,
  path: string,
  body?: unknown
): Promise<unknown> {
  const url = `${config.url}/api/v1${path}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.key}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`AnythingLLM API error ${res.status}: ${text}`);
  }

  return res.json();
}

const plugin = definePlugin({
  async setup(ctx) {
    ctx.logger.info("knowledge-base plugin iniciado");

    // -------------------------------------------------------------------------
    // Data handlers
    // -------------------------------------------------------------------------

    ctx.data.register("workspaces-list", async () => {
      const config = await getApiConfig(ctx);
      try {
        const data = (await anythingLlmRequest(config, "GET", "/workspaces")) as {
          workspaces?: Workspace[];
        };
        return { workspaces: data.workspaces ?? [] };
      } catch (err) {
        ctx.logger.error("Erro ao listar workspaces", { error: String(err) });
        throw err;
      }
    });

    ctx.data.register("search-knowledge", async (params) => {
      const { workspaceSlug, query } = params as { workspaceSlug: string; query: string };
      if (!workspaceSlug || !query) {
        throw new Error("workspaceSlug e query são obrigatórios");
      }
      const config = await getApiConfig(ctx);
      try {
        const data = (await anythingLlmRequest(
          config,
          "POST",
          `/workspace/${workspaceSlug}/chat`,
          { message: query, mode: "query" }
        )) as ChatMessage;
        return {
          response: data.textResponse,
          sources: data.sources ?? [],
          chatId: data.chatId,
        };
      } catch (err) {
        ctx.logger.error("Erro ao pesquisar na base de conhecimento", { error: String(err) });
        throw err;
      }
    });

    // -------------------------------------------------------------------------
    // Actions
    // -------------------------------------------------------------------------

    ctx.actions.register("create-workspace", async (params) => {
      const { name } = params as { name: string };
      if (!name) throw new Error("O nome do workspace é obrigatório");
      const config = await getApiConfig(ctx);
      try {
        const data = (await anythingLlmRequest(config, "POST", "/workspace/new", {
          name,
        })) as { workspace?: Workspace };
        ctx.logger.info("Workspace criado", { name });
        return { workspace: data.workspace };
      } catch (err) {
        ctx.logger.error("Erro ao criar workspace", { name, error: String(err) });
        throw err;
      }
    });

    ctx.actions.register("delete-workspace", async (params) => {
      const { slug } = params as { slug: string };
      if (!slug) throw new Error("O slug do workspace é obrigatório");
      const config = await getApiConfig(ctx);
      try {
        await anythingLlmRequest(config, "DELETE", `/workspace/${slug}`);
        ctx.logger.info("Workspace excluído", { slug });
        return { success: true };
      } catch (err) {
        ctx.logger.error("Erro ao excluir workspace", { slug, error: String(err) });
        throw err;
      }
    });

    ctx.actions.register("upload-document", async (params) => {
      const { workspaceSlug, fileName, fileContent, mimeType } = params as {
        workspaceSlug: string;
        fileName: string;
        fileContent: string; // base64-encoded
        mimeType: string;
      };
      if (!workspaceSlug || !fileName || !fileContent) {
        throw new Error("workspaceSlug, fileName e fileContent são obrigatórios");
      }

      const config = await getApiConfig(ctx);

      // Decode base64 and build multipart body
      const boundary = `----FormBoundary${Date.now()}`;
      const fileBytes = Buffer.from(fileContent, "base64");

      const header =
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="file"; filename="${fileName}"\r\n` +
        `Content-Type: ${mimeType ?? "application/octet-stream"}\r\n\r\n`;

      const footer = `\r\n--${boundary}--\r\n`;
      const body = Buffer.concat([
        Buffer.from(header, "utf-8"),
        fileBytes,
        Buffer.from(footer, "utf-8"),
      ]);

      const url = `${config.url}/api/v1/document/upload`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.key}`,
          "Content-Type": `multipart/form-data; boundary=${boundary}`,
        },
        body,
      });

      if (!res.ok) {
        const text = await res.text().catch(() => res.statusText);
        throw new Error(`Erro ao fazer upload: ${res.status} ${text}`);
      }

      const uploadResult = (await res.json()) as {
        success: boolean;
        error?: string;
        documents?: Array<{ id: string; name: string }>;
      };

      if (!uploadResult.success) {
        throw new Error(uploadResult.error ?? "Falha no upload do documento");
      }

      // Move uploaded document to workspace
      if (uploadResult.documents && uploadResult.documents.length > 0) {
        const docIds = uploadResult.documents.map((d) => d.id);
        try {
          await anythingLlmRequest(
            config,
            "POST",
            `/workspace/${workspaceSlug}/update-embeddings`,
            { adds: docIds, deletes: [] }
          );
        } catch (embedErr) {
          ctx.logger.warn("Documento carregado mas não incorporado ao workspace", {
            error: String(embedErr),
          });
        }
      }

      ctx.logger.info("Documento enviado com sucesso", { fileName, workspaceSlug });
      return { success: true, documents: uploadResult.documents ?? [] };
    });

    ctx.actions.register("create-document", async (params) => {
      const { workspaceSlug, title, content } = params as {
        workspaceSlug: string;
        title: string;
        content: string;
      };
      if (!workspaceSlug || !title || !content) {
        throw new Error("workspaceSlug, title e content são obrigatórios");
      }

      const config = await getApiConfig(ctx);

      // Use AnythingLLM raw-text endpoint to create document from text
      const url = `${config.url}/api/v1/document/raw-text`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.key}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          textContent: content,
          metadata: { title: `${title}.txt` },
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => res.statusText);
        throw new Error(`Erro ao criar documento: ${res.status} ${text}`);
      }

      const createResult = (await res.json()) as {
        success: boolean;
        error?: string;
        documents?: Array<{ id: string; location: string; title: string }>;
      };

      if (!createResult.success) {
        throw new Error(createResult.error ?? "Falha ao criar documento");
      }

      // Move document to workspace embeddings
      if (createResult.documents && createResult.documents.length > 0) {
        const docLocations = createResult.documents.map((d) => d.location);
        try {
          await anythingLlmRequest(
            config,
            "POST",
            `/workspace/${workspaceSlug}/update-embeddings`,
            { adds: docLocations, deletes: [] }
          );
        } catch (embedErr) {
          ctx.logger.warn("Documento criado mas não incorporado ao workspace", {
            error: String(embedErr),
          });
        }
      }

      ctx.logger.info("Documento criado por texto com sucesso", { title, workspaceSlug });
      return { success: true, documents: createResult.documents ?? [] };
    });

    ctx.actions.register("configure-api", async (params) => {
      const { url, key } = params as { url?: string; key?: string };
      const current = await getApiConfig(ctx);
      const newConfig: ApiConfig = {
        url: url ?? current.url,
        key: key ?? current.key,
      };
      await ctx.state.set(
        { scopeKind: "instance", stateKey: "api-config" },
        newConfig
      );
      ctx.logger.info("Configuração da API atualizada");
      return { success: true, url: newConfig.url };
    });

    // -------------------------------------------------------------------------
    // Tool: query-knowledge-base (for agents)
    // -------------------------------------------------------------------------

    ctx.tools.register(
      "query-knowledge-base",
      {
        displayName: "Query knowledge base",
        description:
          "Pesquisa documentos na base de conhecimento usando AnythingLLM. " +
          "Retorna trechos relevantes e fontes para a consulta informada.",
        parametersSchema: {
          type: "object" as const,
          properties: {
            workspaceSlug: {
              type: "string",
              description:
                "Slug do workspace AnythingLLM onde os documentos estão armazenados.",
            },
            query: {
              type: "string",
              description: "Pergunta ou consulta para buscar na base de conhecimento.",
            },
          },
          required: ["workspaceSlug", "query"],
        },
      },
      async (params) => {
        const { workspaceSlug, query } = params as {
          workspaceSlug: string;
          query: string;
        };
        const config = await getApiConfig(ctx);
        try {
          const data = (await anythingLlmRequest(
            config,
            "POST",
            `/workspace/${workspaceSlug}/chat`,
            { message: query, mode: "query" }
          )) as ChatMessage;

          const sourcesText =
            data.sources && data.sources.length > 0
              ? "\n\nFontes:\n" +
                data.sources
                  .map((s, i) => `${i + 1}. ${s.title}${s.url ? ` (${s.url})` : ""}`)
                  .join("\n")
              : "";

          return {
            content: data.textResponse + sourcesText,
            data: {
              sources: data.sources ?? [],
            },
          };
        } catch (err) {
          throw new Error(`Falha ao consultar base de conhecimento: ${String(err)}`);
        }
      }
    );
  },
});

export default plugin;
runWorker(plugin, import.meta.url);
