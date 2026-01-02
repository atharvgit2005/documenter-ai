# Documenter Implementation Plan

## 1. Project Setup
- [ ] Initialize Next.js (React 19) project with Tailwind CSS.
- [ ] Install dependencies:
    - `lucide-react` (Icons)
    - `octokit` (GitHub API)
    - `@google/generative-ai` (Gemini SDK)
    - `shadcn/ui` (Components)
- [ ] Configure Tailwind and global styles (Brand: Dark, sleek, glassmorphism).
- [ ] Create `/docs` directory for documentation files.

## 2. Core Architecture
- **Frontend**:
    - `app/page.tsx`: Main dashboard.
    - `app/api/`: Backend routes for local file system operations and Gemini.
    - Components: `ChatInterface`, `FileViewer`, `TerminalOutput`.
- **Backend (Next.js API Routes)**:
    - `/api/read-docs`: Reads `.md` files from `/docs` and `README.md`.
    - `/api/write-doc`: Writes updated content to local files.
    - `/api/chat`: Handles communication with Gemini.
    - `/api/github-sync`: Handles Octokit interactions (stage, commit, push).
- **AI Integration**:
    - System Prompt: "Documenter Brand Voice" (Professional, Precise).
    - Context: Feed all read docs into context window or use RAG if scalable (start with context window for "all .md files" as requested).

## 3. Feature Implementation Steps
### Phase 1: Foundation (Current Step)
- Setup project structure.
- Install packages.
- Create `/docs`.

### Phase 2: Interface & Read
- [x] Implement file reading logic (`/api/read-docs`).
- [x] Build the "Gemini-style" chat UI (dark mode, glass effects).
- [x] Display list of available docs.

### Phase 3: AI Logic & Writing
- [x] Implement file writing logic (`/api/write-doc`).
- [x] Connect `@google/generative-ai` (`/api/chat`).
- [x] Create the System Prompt.
- [x] Implement the "Agentic File Modification" loop:
    1. User request -> AI decides file -> AI drafts content -> User sees diff -> AI writes file.
    *(User asked for Code Diffs - specific component needed for this)*.

### Phase 4: Git Automation
- [x] Configure Octokit authentication (checked in code).
- [x] Implement `git`/Octokit sync logic (`/api/github-sync`).
- [x] Implement "Sync to GitHub" button.

## 4. Safety & Verification
- **Code Diffs**: Before overwriting a file, show a diff view.
- **Terminal Status**: Stream stdout/stderr of git commands to the frontend terminal component.
- **Browser Testing**: Verify UI responsiveness and aesthetics.
