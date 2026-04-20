# Paperclip Knowledge Plugin

Extração publicada do plugin `knowledge-base` encontrado na instalação local do Paperclip em `/home/paperclip/plugins/knowledge-base`.

## O que faz

Plugin Paperclip para integração com AnythingLLM, incluindo:

- listagem de workspaces
- consulta à base de conhecimento
- criação e exclusão de workspaces
- upload de documentos
- criação de documentos em texto
- ferramenta de agente `query-knowledge-base`

## Estrutura principal

- `src/manifest.ts` — manifesto do plugin
- `src/worker.ts` — worker do plugin e integrações com AnythingLLM
- `src/ui/` — componentes de UI do plugin
- `esbuild.config.mjs` — build do plugin

## Build

```bash
npm install
npm run build
```

## Observações

- O repositório foi sanitizado para não carregar caminhos locais da máquina de origem.
- Nenhum segredo de configuração foi incluído; a configuração da API é persistida em runtime via estado do plugin.
