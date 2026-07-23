# 🧠 Enterprise Knowledge Assistant — AI Engineering Project

[![AI](https://img.shields.io/badge/AI-Google%20Gemini-4285F4?logo=google&logoColor=white)](https://ai.google.dev)
[![RAG](https://img.shields.io/badge/Architecture-RAG-8A2BE2)](#-rag-pipeline)
[![pgvector](https://img.shields.io/badge/Vector%20DB-pgvector-336791?logo=postgresql&logoColor=white)](https://github.com/pgvector/pgvector)
[![Supabase](https://img.shields.io/badge/Backend-Supabase-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Deno](https://img.shields.io/badge/Edge%20Functions-Deno-000000?logo=deno&logoColor=white)](https://deno.land)
[![TypeScript](https://img.shields.io/badge/Typed-TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](#-license)
[![Status](https://img.shields.io/badge/Status-Production--Ready-success)]()

> An **AI Engineering** project implementing a full **Retrieval-Augmented Generation (RAG)** stack — document intelligence, semantic retrieval, vector search, and role-aware LLM answers — built on Google Gemini, pgvector, and Supabase Edge Functions.
> The React UI is intentionally minimal; it is only a thin client on top of the AI backend.

---

## 📌 Table of Contents

- [Overview](#-overview)
- [AI Technologies](#-ai-technologies)
- [System Architecture](#-system-architecture)
- [RAG Pipeline](#-rag-pipeline)
- [Data Flow](#-data-flow)
- [Backend](#-backend)
- [API Documentation](#-api-documentation)
- [System Design](#-system-design)
- [Frontend](#-frontend)
- [Folder Structure](#-folder-structure)
- [Screenshots](#-screenshots)
- [Deployment](#-deployment)
- [Security](#-security)
- [Performance & Logging](#-performance--logging)
- [Future Enhancements](#-future-enhancements)
- [License](#-license)

---

## 🔍 Overview

This project is an **AI-powered enterprise knowledge assistant**. Users upload internal documents (PDF, DOCX, TXT, CSV); the backend parses, chunks, embeds, and indexes them into a **pgvector**-backed semantic store. A **RAG chat interface** then answers natural-language questions using retrieved context, respecting **role-based access control** (Admin / HR / Developer).

The system is designed as an **AI backend first**: parsing, embedding, retrieval, ranking, prompt assembly, and streaming inference all live server-side in **Deno Edge Functions**. The frontend is a lightweight React shell that only renders responses.

---

## 🤖 AI Technologies

| Layer | Technology |
|------|------------|
| **LLM** | Google Gemini (`gemini-3-flash-preview`) via Lovable AI Gateway |
| **Embeddings** | Gemini-based embedding generation (768-dim) |
| **RAG Orchestration** | Custom Deno pipeline (chunk → embed → retrieve → rank → prompt → stream) |
| **Vector Search** | PostgreSQL + **pgvector** (cosine similarity) + full-text `tsvector` hybrid fallback |
| **Semantic Search** | Query-time embedding + top-K retrieval, filtered by RBAC category |
| **Document Intelligence** | Server-side text extraction for PDF / DOCX / TXT / CSV |
| **Database** | Supabase Postgres (RLS-secured) |
| **Auth** | Supabase Auth (JWT, verified in every Edge Function) |

---

## 🏗 System Architecture

```text
              ┌────────────────────────────────────────────┐
              │                Frontend (React)            │
              │   Minimal UI  •  Auth  •  Chat  •  Upload  │
              └───────────────┬────────────────────────────┘
                              │  HTTPS + JWT
              ┌───────────────▼────────────────────────────┐
              │          Supabase Edge Functions           │
              │  ┌──────────────┐   ┌──────────────────┐   │
              │  │ process-doc  │   │      chat        │   │
              │  │  (Ingestion) │   │  (RAG Inference) │   │
              │  └──────┬───────┘   └────────┬─────────┘   │
              └─────────┼────────────────────┼─────────────┘
                        │                    │
              ┌─────────▼──────┐   ┌─────────▼──────────┐
              │  Google Gemini │   │  Lovable AI Gateway│
              │   (LLM + Emb.) │   │   (routing + auth) │
              └────────────────┘   └────────────────────┘
                        │
              ┌─────────▼──────────────────────────────────┐
              │  PostgreSQL (Supabase)                     │
              │  • documents        • document_chunks      │
              │  • user_roles (RLS) • chat_conversations   │
              │  • pgvector index   • tsvector FTS         │
              │  Storage bucket: documents/  (private, RLS)│
              └────────────────────────────────────────────┘
```

📊 Full diagram: [`docs/architecture.mmd`](docs/architecture.mmd)
📊 Data flow: [`docs/data-flow.mmd`](docs/data-flow.mmd)

---

## 🔁 RAG Pipeline

The retrieval pipeline has **two phases**: offline **ingestion** and online **inference**.

### 1. Ingestion (`process-document`)

```text
Upload → Storage → Extract Text → Clean/Normalize
      → Chunk (500 chars, 50-char overlap)
      → Generate Embedding (768-dim, Gemini)
      → Insert into document_chunks (pgvector)
      → Mark document.processed = true
```

- **Chunking strategy**: fixed-window with overlap to preserve context boundaries.
- **Parsers**: PDF (byte-level stream extraction), DOCX (`<w:t>` unpacking), TXT / CSV (native).
- **Embedding cache-safe**: chunks are addressable by `(document_id, chunk_index)`.
- **Idempotency**: SHA-256 client-side dedup + `processed` flag prevents re-ingest.

### 2. Inference (`chat`)

```text
User Query
  → JWT verify + role lookup (RBAC filter set)
  → Sanitize + tokenize query (tsquery-safe)
  → Hybrid retrieval:
        primary  → full-text search over role-scoped chunks (top-15)
        fallback → recent chunks in allowed categories
  → Rank & dedupe by document
  → Build system prompt + context window
  → Stream completion from Google Gemini
  → Emit `sources` SSE event + token stream to client
```

RBAC is enforced **before retrieval**, so users never see chunks outside their category set.

---

## 🔄 Data Flow

```text
[User] ──upload──▶ [Frontend] ──JWT──▶ [process-document]
                                          │
                                          ├─▶ Storage (private bucket)
                                          ├─▶ Text extraction
                                          ├─▶ Chunk + embed (Gemini)
                                          └─▶ document_chunks (pgvector)

[User] ──query──▶ [Frontend] ──JWT──▶ [chat]
                                          │
                                          ├─▶ Role lookup (user_roles)
                                          ├─▶ Hybrid retrieval (FTS + vector)
                                          ├─▶ Prompt assembly with citations
                                          └─▶ Gemini streaming → SSE → UI
```

---

## 🖥 Backend

All application logic lives in the backend. The frontend is a passive renderer.

### AI APIs
- **Lovable AI Gateway** → routes to Google Gemini (chat + embeddings).
- Unified `Authorization: Bearer ${LOVABLE_API_KEY}` header, server-only.

### Database
- **PostgreSQL 15** with `pgvector` extension.
- Tables: `documents`, `document_chunks`, `user_roles`, `profiles`, `chat_conversations`, `chat_messages`, `crm_data`.
- **RLS enforced on every table**, backed by a `has_role()` `SECURITY DEFINER` function to prevent recursive policy loops.

### Authentication
- Supabase Auth (email/password).
- Every Edge Function verifies the JWT via `auth.getClaims(token)` and rejects anon / service_role tokens.
- Role resolution goes through the `user_roles` table (never stored on `profiles`).

### Edge Functions (Deno)
| Function | Responsibility |
|----------|----------------|
| `process-document` | Ingestion: extract → chunk → embed → store. |
| `chat` | Inference: retrieve → prompt → stream. |

### Retrieval Pipeline
- Query sanitization (removes `tsquery` metacharacters).
- Category filter derived from role (`admin` = all, `hr` = hr+general, `developer` = technical+general).
- Top-15 candidates → dedup by document → context window builder.
- Sources returned as a first-class SSE event before the token stream.

---

## 📚 API Documentation

Base URL: `https://<project-ref>.functions.supabase.co`
All endpoints require `Authorization: Bearer <user_jwt>`.

### `POST /process-document`
Ingest a previously uploaded file.

**Request**
```json
{
  "documentId": "uuid",
  "filePath": "user_id/filename.pdf",
  "mimeType": "application/pdf"
}
```

**Response**
```json
{ "success": true, "chunks": 42 }
```

**Errors**: `401` Unauthorized · `403` Forbidden · `404` Not found · `500` Processing failure.

---

### `POST /chat`
Streamed RAG completion (Server-Sent Events).

**Request**
```json
{
  "conversationId": "uuid",
  "messages": [
    { "role": "user", "content": "Summarize our leave policy." }
  ]
}
```

**Response**: `text/event-stream`
```
data: {"sources":[{"title":"Leave Policy 2024","category":"hr"}]}

data: {"choices":[{"delta":{"content":"Based on"}}]}
data: {"choices":[{"delta":{"content":" semantic retrieval..."}}]}
data: [DONE]
```

**Errors**: `401` · `400` invalid payload · `429` rate limited · `402` credits exhausted.

---

## 🧱 System Design

**Design principles**
1. **Server-authoritative AI** — no model calls, prompts, or keys in the browser.
2. **RBAC at retrieval time** — access control precedes generation, not the other way around.
3. **Hybrid retrieval** — vector search + FTS fallback for robustness on cold indexes.
4. **Streaming-first UX** — SSE token streaming with citations pre-flighted.
5. **Idempotent ingestion** — safe re-processing, no duplicate chunks.
6. **Least-privilege DB** — `SECURITY DEFINER` helpers only for RLS-critical checks; `EXECUTE` revoked from `anon`/`authenticated` on all others.

**Scalability path**: async job queue for ingestion, embedding cache, HNSW index tuning, conversation summarization for long threads.

---

## 🎨 Frontend

A minimal React + Tailwind + shadcn/ui shell. Responsibilities are limited to:
- Auth screens
- File upload widget
- Chat window (renders SSE stream + markdown)
- Admin panel (role management)
- Static knowledge-graph visualization

**No business logic, no prompts, no model selection in the frontend.**

---

## 📁 Folder Structure

```text
.
├── src/                          # Frontend (thin UI layer)
│   ├── pages/                    # Route views
│   ├── components/               # UI components (shadcn/ui)
│   ├── hooks/                    # useAuth, use-toast, use-mobile
│   └── integrations/supabase/    # Auto-generated client + types
│
├── supabase/
│   ├── functions/                # Backend (Deno Edge Functions)
│   │   ├── process-document/     # Ingestion pipeline
│   │   └── chat/                 # RAG inference pipeline
│   ├── migrations/               # SQL: schema, RLS, pgvector, RBAC
│   └── config.toml
│
├── docs/                         # Architecture + data-flow diagrams
│   ├── architecture.mmd
│   └── data-flow.mmd
│
└── README.md
```

---

## 🖼 Screenshots

> Add screenshots to `docs/screenshots/` and reference them here.

| View | Preview |
|------|---------|
| Dashboard | `docs/screenshots/dashboard.png` |
| Chat Assistant (RAG) | `docs/screenshots/chat.png` |
| Upload + Ingestion | `docs/screenshots/upload.png` |
| Knowledge Graph | `docs/screenshots/graph.png` |
| Admin Panel | `docs/screenshots/admin.png` |

---

## 🚀 Deployment

### Prerequisites
- Node.js 18+
- Supabase project with `pgvector` enabled
- `LOVABLE_API_KEY` (Google Gemini access via Lovable AI Gateway)

### Environment
```
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
VITE_SUPABASE_PROJECT_ID=...
# Server-only (Edge Function secrets):
LOVABLE_API_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

### Steps
```bash
# 1. Install
npm install

# 2. Apply DB migrations (schema, RLS, pgvector)
# Managed automatically on Lovable Cloud, or:
supabase db push

# 3. Deploy edge functions
supabase functions deploy process-document
supabase functions deploy chat

# 4. Run frontend
npm run dev
```

Or deploy the whole stack in one click via **Lovable → Publish**.

---

## 🔐 Security

- Row-Level Security on every table.
- `SECURITY DEFINER` limited to `has_role()` / `get_user_role()`; `EXECUTE` revoked on all other definer functions.
- Roles stored in a dedicated `user_roles` table with **RESTRICTIVE** policies preventing self-elevation.
- Storage bucket is **private**, gated by role-scoped policies matching document category.
- JWT verified in every Edge Function; anon and service-role tokens explicitly rejected.
- Input validation: message length caps, tsquery sanitization, MIME whitelist for uploads.

---

## 📈 Performance & Logging

- **Structured logs** in Edge Functions (`[RAG] user, role, chunks retrieved`).
- **Streaming responses** via SSE — sub-second time-to-first-token.
- **Hybrid retrieval** avoids cold-start empty results.
- **Chunk overlap** improves recall on boundary content.
- **Dedup by document** keeps context windows compact.
- **Client-side SHA-256** avoids re-uploading identical files.

---

## 🔮 Future Enhancements

- Async ingestion queue with retry + dead-letter (decouple upload from embedding).
- HNSW index tuning + embedding cache for sub-100ms retrieval at scale.
- Conversation summarization for long chat histories.
- Reranker model (cross-encoder) on top-K candidates for higher precision.
- Multi-tenant workspaces with per-tenant vector namespaces.
- Automated evaluation harness (RAGAS: faithfulness, context precision/recall).
- Tool-calling agent mode (SQL over CRM, calendar, ticketing).
- Multi-modal ingestion (images, audio via Gemini multimodal).

---

## 📄 License

MIT — see `LICENSE`.
