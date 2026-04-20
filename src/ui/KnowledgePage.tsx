import React, { useState, useRef } from "react";
import { usePluginData, usePluginAction } from "@paperclipai/plugin-sdk/ui";
import type { PluginPageProps } from "@paperclipai/plugin-sdk/ui";

interface Workspace {
  id: number;
  name: string;
  slug: string;
  createdAt: string;
  lastUpdatedAt: string;
}

interface SearchResult {
  response: string;
  sources: Array<{ title: string; chunk: string; url?: string }>;
  chatId: string;
}

type Tab = "workspaces" | "search" | "upload" | "settings";

export function KnowledgePage(_props: PluginPageProps) {
  const [activeTab, setActiveTab] = useState<Tab>("workspaces");
  const [selectedWorkspace, setSelectedWorkspace] = useState<Workspace | null>(null);

  // --- workspaces tab state ---
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [workspaceMsg, setWorkspaceMsg] = useState("");
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);

  // --- search tab state ---
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [searching, setSearching] = useState(false);

  // --- upload tab state ---
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadMsg, setUploadMsg] = useState("");
  const [uploading, setUploading] = useState(false);

  // --- create document state ---
  const [showCreateDoc, setShowCreateDoc] = useState(false);
  const [createDocTitle, setCreateDocTitle] = useState("");
  const [createDocContent, setCreateDocContent] = useState("");
  const [createDocMsg, setCreateDocMsg] = useState("");
  const [creatingDoc, setCreatingDoc] = useState(false);

  // --- settings tab state ---
  const [apiUrl, setApiUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [settingsMsg, setSettingsMsg] = useState("");

  const { data: workspacesData, loading: loadingWorkspaces, refresh: refreshWorkspaces } =
    usePluginData<{ workspaces: Workspace[] }>("workspaces-list");

  const createWorkspace = usePluginAction("create-workspace");
  const deleteWorkspace = usePluginAction("delete-workspace");
  const searchKnowledge = usePluginAction("search-knowledge");
  const uploadDocument = usePluginAction("upload-document");
  const createDocument = usePluginAction("create-document");
  const configureApi = usePluginAction("configure-api");

  const workspaces = workspacesData?.workspaces ?? [];

  async function handleCreateWorkspace() {
    if (!newWorkspaceName.trim()) return;
    setWorkspaceMsg("");
    try {
      await createWorkspace({ name: newWorkspaceName.trim() });
      setNewWorkspaceName("");
      setWorkspaceMsg("Workspace criado com sucesso.");
      refreshWorkspaces();
    } catch (err) {
      setWorkspaceMsg(`Erro: ${String(err)}`);
    }
  }

  async function handleDeleteWorkspace(slug: string) {
    if (!confirm("Tem certeza que deseja excluir este workspace?")) return;
    setDeletingSlug(slug);
    setWorkspaceMsg("");
    try {
      await deleteWorkspace({ slug });
      setWorkspaceMsg("Workspace excluído.");
      if (selectedWorkspace?.slug === slug) setSelectedWorkspace(null);
      refreshWorkspaces();
    } catch (err) {
      setWorkspaceMsg(`Erro: ${String(err)}`);
    } finally {
      setDeletingSlug(null);
    }
  }

  async function handleSearch() {
    if (!selectedWorkspace || !searchQuery.trim()) return;
    setSearching(true);
    setSearchResult(null);
    try {
      const res = await searchKnowledge({
        workspaceSlug: selectedWorkspace.slug,
        query: searchQuery.trim(),
      });
      setSearchResult(res as SearchResult);
    } catch (err) {
      setSearchResult({
        response: `Erro ao pesquisar: ${String(err)}`,
        sources: [],
        chatId: "",
      });
    } finally {
      setSearching(false);
    }
  }

  async function handleUpload() {
    const file = fileInputRef.current?.files?.[0];
    if (!file || !selectedWorkspace) return;
    setUploading(true);
    setUploadMsg("");
    try {
      const arrayBuffer = await file.arrayBuffer();
      const base64 = btoa(
        Array.from(new Uint8Array(arrayBuffer))
          .map((b) => String.fromCharCode(b))
          .join("")
      );
      await uploadDocument({
        workspaceSlug: selectedWorkspace.slug,
        fileName: file.name,
        fileContent: base64,
        mimeType: file.type || "application/octet-stream",
      });
      setUploadMsg(`"${file.name}" enviado com sucesso.`);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      setUploadMsg(`Erro ao enviar: ${String(err)}`);
    } finally {
      setUploading(false);
    }
  }

  async function handleCreateDocument() {
    if (!selectedWorkspace || !createDocTitle.trim() || !createDocContent.trim()) return;
    setCreatingDoc(true);
    setCreateDocMsg("");
    try {
      await createDocument({
        workspaceSlug: selectedWorkspace.slug,
        title: createDocTitle.trim(),
        content: createDocContent.trim(),
      });
      setCreateDocMsg(`Documento "${createDocTitle.trim()}" criado com sucesso.`);
      setCreateDocTitle("");
      setCreateDocContent("");
      setShowCreateDoc(false);
    } catch (err) {
      setCreateDocMsg(`Erro: ${String(err)}`);
    } finally {
      setCreatingDoc(false);
    }
  }

  async function handleSaveSettings() {
    setSettingsMsg("");
    try {
      await configureApi({
        ...(apiUrl ? { url: apiUrl } : {}),
        ...(apiKey ? { key: apiKey } : {}),
      });
      setSettingsMsg("Configurações salvas com sucesso.");
      setApiUrl("");
      setApiKey("");
    } catch (err) {
      setSettingsMsg(`Erro: ${String(err)}`);
    }
  }

  // -------------------------------------------------------------------------
  // Styles
  // -------------------------------------------------------------------------
  const colors = {
    bg: "#0f0f1a",
    surface: "#1a1a2e",
    border: "#2a2a3e",
    primary: "#4a4aff",
    primaryHover: "#6060ff",
    text: "#e0e0f0",
    muted: "#8888aa",
    error: "#ff6b6b",
    success: "#4caf50",
  };

  const s = {
    page: {
      display: "flex",
      flexDirection: "column",
      height: "100%",
      background: colors.bg,
      color: colors.text,
      fontFamily: "system-ui, sans-serif",
      fontSize: "14px",
    } as React.CSSProperties,
    header: {
      padding: "20px 24px 0",
      borderBottom: `1px solid ${colors.border}`,
    },
    title: {
      margin: "0 0 16px",
      fontSize: "20px",
      fontWeight: 600,
      display: "flex",
      alignItems: "center",
      gap: "8px",
    },
    tabs: {
      display: "flex",
      gap: "0",
    },
    tab: (active: boolean): React.CSSProperties => ({
      padding: "10px 18px",
      cursor: "pointer",
      border: "none",
      background: "transparent",
      color: active ? colors.primary : colors.muted,
      borderBottom: active ? `2px solid ${colors.primary}` : "2px solid transparent",
      fontSize: "13px",
      fontWeight: active ? 600 : 400,
      transition: "color 0.15s",
    }),
    body: {
      flex: 1,
      overflowY: "auto",
      padding: "24px",
    } as React.CSSProperties,
    section: {
      marginBottom: "24px",
    },
    label: {
      display: "block",
      marginBottom: "6px",
      color: colors.muted,
      fontSize: "12px",
      textTransform: "uppercase" as const,
      letterSpacing: "0.05em",
    },
    input: {
      width: "100%",
      padding: "8px 12px",
      background: colors.surface,
      border: `1px solid ${colors.border}`,
      borderRadius: "6px",
      color: colors.text,
      fontSize: "14px",
      boxSizing: "border-box" as const,
    },
    btn: (variant: "primary" | "danger" | "secondary" = "primary"): React.CSSProperties => ({
      padding: "8px 16px",
      border: "none",
      borderRadius: "6px",
      cursor: "pointer",
      fontSize: "13px",
      fontWeight: 500,
      background:
        variant === "primary"
          ? colors.primary
          : variant === "danger"
          ? "#c0392b"
          : colors.surface,
      color: colors.text,
      transition: "opacity 0.15s",
    }),
    workspaceItem: (selected: boolean): React.CSSProperties => ({
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "10px 14px",
      borderRadius: "8px",
      border: `1px solid ${selected ? colors.primary : colors.border}`,
      marginBottom: "8px",
      cursor: "pointer",
      background: selected ? `${colors.primary}22` : colors.surface,
      transition: "border-color 0.15s, background 0.15s",
    }),
    msg: (isError: boolean): React.CSSProperties => ({
      marginTop: "8px",
      padding: "8px 12px",
      borderRadius: "6px",
      background: isError ? `${colors.error}22` : `${colors.success}22`,
      color: isError ? colors.error : colors.success,
      fontSize: "13px",
    }),
    searchResult: {
      marginTop: "16px",
      padding: "16px",
      background: colors.surface,
      borderRadius: "8px",
      border: `1px solid ${colors.border}`,
      lineHeight: 1.6,
    },
    source: {
      marginTop: "12px",
      paddingTop: "12px",
      borderTop: `1px solid ${colors.border}`,
    },
    sourceTitle: {
      fontWeight: 600,
      color: colors.muted,
      fontSize: "12px",
      textTransform: "uppercase" as const,
      letterSpacing: "0.05em",
      marginBottom: "6px",
    },
    sourceItem: {
      padding: "6px 0",
      color: colors.muted,
      fontSize: "12px",
    },
    textarea: {
      width: "100%",
      padding: "8px 12px",
      background: colors.surface,
      border: `1px solid ${colors.border}`,
      borderRadius: "6px",
      color: colors.text,
      fontSize: "14px",
      resize: "vertical" as const,
      minHeight: "80px",
      boxSizing: "border-box" as const,
    },
    selectorNote: {
      color: colors.muted,
      fontSize: "12px",
      marginBottom: "12px",
    },
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <h1 style={s.title}>
          <span>📚</span> Knowledge
        </h1>
        <div style={s.tabs}>
          {(["workspaces", "search", "upload", "settings"] as Tab[]).map((tab) => (
            <button
              key={tab}
              style={s.tab(activeTab === tab)}
              onClick={() => setActiveTab(tab)}
            >
              {tab === "workspaces" && "Workspaces"}
              {tab === "search" && "Pesquisar"}
              {tab === "upload" && "Enviar Documento"}
              {tab === "settings" && "Configurações"}
            </button>
          ))}
        </div>
      </div>

      <div style={s.body}>
        {/* ------------------------------------------------------------------ */}
        {/* WORKSPACES TAB */}
        {/* ------------------------------------------------------------------ */}
        {activeTab === "workspaces" && (
          <div>
            <div style={s.section}>
              <label style={s.label}>Criar novo workspace</label>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  style={s.input}
                  placeholder="Nome do workspace..."
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreateWorkspace()}
                />
                <button style={s.btn("primary")} onClick={handleCreateWorkspace}>
                  Criar
                </button>
              </div>
              {workspaceMsg && (
                <div style={s.msg(workspaceMsg.startsWith("Erro"))}>
                  {workspaceMsg}
                </div>
              )}
            </div>

            <div style={s.section}>
              <label style={s.label}>
                Workspaces ({loadingWorkspaces ? "carregando..." : workspaces.length})
              </label>
              {workspaces.length === 0 && !loadingWorkspaces && (
                <div style={{ color: colors.muted }}>Nenhum workspace encontrado.</div>
              )}
              {workspaces.map((ws) => (
                <div
                  key={ws.slug}
                  style={s.workspaceItem(selectedWorkspace?.slug === ws.slug)}
                  onClick={() =>
                    setSelectedWorkspace(
                      selectedWorkspace?.slug === ws.slug ? null : ws
                    )
                  }
                >
                  <div>
                    <div style={{ fontWeight: 500 }}>{ws.name}</div>
                    <div style={{ color: colors.muted, fontSize: "12px" }}>
                      {ws.slug}
                    </div>
                  </div>
                  <button
                    style={{ ...s.btn("danger"), padding: "4px 10px", fontSize: "12px" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteWorkspace(ws.slug);
                    }}
                    disabled={deletingSlug === ws.slug}
                  >
                    {deletingSlug === ws.slug ? "..." : "Excluir"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* SEARCH TAB */}
        {/* ------------------------------------------------------------------ */}
        {activeTab === "search" && (
          <div>
            <div style={s.section}>
              <p style={s.selectorNote}>
                Selecione um workspace na aba <strong>Workspaces</strong> e depois
                pesquise abaixo.
              </p>
              {selectedWorkspace ? (
                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: "6px",
                    background: `${colors.primary}22`,
                    border: `1px solid ${colors.primary}`,
                    marginBottom: "12px",
                    fontSize: "13px",
                  }}
                >
                  Workspace selecionado: <strong>{selectedWorkspace.name}</strong>
                </div>
              ) : (
                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: "6px",
                    background: colors.surface,
                    border: `1px solid ${colors.border}`,
                    marginBottom: "12px",
                    color: colors.muted,
                    fontSize: "13px",
                  }}
                >
                  Nenhum workspace selecionado.
                </div>
              )}

              <label style={s.label}>Consulta</label>
              <textarea
                style={s.textarea}
                placeholder="Digite sua pergunta ou consulta..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSearch();
                  }
                }}
              />
              <div style={{ marginTop: "8px" }}>
                <button
                  style={s.btn("primary")}
                  onClick={handleSearch}
                  disabled={searching || !selectedWorkspace || !searchQuery.trim()}
                >
                  {searching ? "Pesquisando..." : "Pesquisar"}
                </button>
              </div>
            </div>

            {searchResult && (
              <div style={s.searchResult}>
                <div style={{ whiteSpace: "pre-wrap" }}>{searchResult.response}</div>
                {searchResult.sources.length > 0 && (
                  <div style={s.source}>
                    <div style={s.sourceTitle}>
                      Fontes ({searchResult.sources.length})
                    </div>
                    {searchResult.sources.map((src, i) => (
                      <div key={i} style={s.sourceItem}>
                        <strong>{i + 1}. {src.title}</strong>
                        {src.url && (
                          <span style={{ marginLeft: "6px", color: colors.primary }}>
                            {src.url}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* UPLOAD TAB */}
        {/* ------------------------------------------------------------------ */}
        {activeTab === "upload" && (
          <div>
            <div style={s.section}>
              <p style={s.selectorNote}>
                Selecione um workspace na aba <strong>Workspaces</strong> antes de
                enviar documentos.
              </p>
              {selectedWorkspace ? (
                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: "6px",
                    background: `${colors.primary}22`,
                    border: `1px solid ${colors.primary}`,
                    marginBottom: "16px",
                    fontSize: "13px",
                  }}
                >
                  Workspace: <strong>{selectedWorkspace.name}</strong>
                </div>
              ) : (
                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: "6px",
                    background: colors.surface,
                    border: `1px solid ${colors.border}`,
                    marginBottom: "16px",
                    color: colors.muted,
                    fontSize: "13px",
                  }}
                >
                  Nenhum workspace selecionado.
                </div>
              )}

              <label style={s.label}>Selecionar arquivo</label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.docx,.csv,.json"
                style={{ ...s.input, padding: "6px 12px" }}
              />
              <div style={{ marginTop: "8px", color: colors.muted, fontSize: "12px" }}>
                Formatos suportados: PDF, TXT, MD, DOCX, CSV, JSON
              </div>
              <div style={{ marginTop: "12px" }}>
                <button
                  style={s.btn("primary")}
                  onClick={handleUpload}
                  disabled={uploading || !selectedWorkspace}
                >
                  {uploading ? "Enviando..." : "Enviar Documento"}
                </button>
              </div>

              {uploadMsg && (
                <div style={s.msg(uploadMsg.startsWith("Erro"))}>
                  {uploadMsg}
                </div>
              )}
            </div>

            <div style={{ ...s.section, borderTop: `1px solid ${colors.border}`, paddingTop: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <label style={{ ...s.label, margin: 0 }}>Criar documento por texto</label>
                <button
                  style={s.btn(showCreateDoc ? "secondary" : "primary")}
                  onClick={() => setShowCreateDoc(!showCreateDoc)}
                >
                  {showCreateDoc ? "Cancelar" : "Criar Documento"}
                </button>
              </div>

              {showCreateDoc && (
                <div>
                  {!selectedWorkspace && (
                    <div
                      style={{
                        padding: "8px 12px",
                        borderRadius: "6px",
                        background: `${colors.error}22`,
                        border: `1px solid ${colors.error}`,
                        marginBottom: "12px",
                        color: colors.error,
                        fontSize: "13px",
                      }}
                    >
                      ⚠️ Selecione um workspace na aba <strong>Workspaces</strong> antes de criar um documento.
                    </div>
                  )}
                  <label style={s.label}>Título</label>
                  <input
                    style={{ ...s.input, marginBottom: "12px" }}
                    placeholder="Nome do documento..."
                    value={createDocTitle}
                    onChange={(e) => setCreateDocTitle(e.target.value)}
                  />
                  <label style={s.label}>Conteúdo</label>
                  <textarea
                    style={{ ...s.textarea, minHeight: "150px" }}
                    placeholder="Digite ou cole o conteúdo do documento aqui..."
                    value={createDocContent}
                    onChange={(e) => setCreateDocContent(e.target.value)}
                  />
                  <div style={{ marginTop: "12px", display: "flex", alignItems: "center", gap: "12px" }}>
                    <button
                      style={{
                        ...s.btn("primary"),
                        opacity: (!selectedWorkspace || !createDocTitle.trim() || !createDocContent.trim()) ? 0.5 : 1,
                        cursor: (!selectedWorkspace || !createDocTitle.trim() || !createDocContent.trim()) ? "not-allowed" : "pointer",
                      }}
                      onClick={handleCreateDocument}
                      disabled={creatingDoc || !selectedWorkspace || !createDocTitle.trim() || !createDocContent.trim()}
                    >
                      {creatingDoc ? "Salvando..." : "Salvar Documento"}
                    </button>
                    {selectedWorkspace && (
                      <span style={{ fontSize: "12px", color: colors.muted }}>
                        → {selectedWorkspace.name}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {createDocMsg && (
                <div style={s.msg(createDocMsg.startsWith("Erro"))}>
                  {createDocMsg}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* SETTINGS TAB */}
        {/* ------------------------------------------------------------------ */}
        {activeTab === "settings" && (
          <div>
            <div style={s.section}>
              <label style={s.label}>URL da API AnythingLLM</label>
              <input
                style={s.input}
                placeholder="http://localhost:3001"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
              />
              <div
                style={{ marginTop: "4px", fontSize: "12px", color: colors.muted }}
              >
                Padrão: http://localhost:3001
              </div>
            </div>

            <div style={s.section}>
              <label style={s.label}>Chave da API</label>
              <input
                style={s.input}
                type="password"
                placeholder="Insira a chave da API..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </div>

            <button style={s.btn("primary")} onClick={handleSaveSettings}>
              Salvar Configurações
            </button>

            {settingsMsg && (
              <div style={s.msg(settingsMsg.startsWith("Erro"))}>
                {settingsMsg}
              </div>
            )}

            <div
              style={{
                marginTop: "32px",
                padding: "16px",
                background: colors.surface,
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
              }}
            >
              <div
                style={{
                  fontWeight: 600,
                  marginBottom: "8px",
                  color: colors.muted,
                  fontSize: "12px",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Ferramenta para Agentes
              </div>
              <div style={{ fontSize: "13px", lineHeight: 1.6, color: colors.text }}>
                A ferramenta <code style={{ background: "#2a2a3e", padding: "1px 5px", borderRadius: "3px" }}>query-knowledge-base</code> está
                disponível para agentes Paperclip. Configure o workspace e os agentes
                poderão pesquisar automaticamente na base de conhecimento.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
