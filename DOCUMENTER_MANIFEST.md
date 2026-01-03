
# DOCUMENTER_MANIFEST.md: Technical Source of Truth (v2.0)

## 1. Architecture Overview

**Core Framework**: Next.js 13+ (App Router), TypeScript, Tailwind CSS.  
**State Management**: React `useState` / `useEffect` context-driven (AuthContext).  
**Authentication**: Hybrid GitHub OAuth (Stateless HttpOnly Cookie).

### Component Map
*   **Frontend**: `app/page.tsx` (Controller), `components/Sidebar.tsx` (Navigation), `components/ChatInterface.tsx` (Interaction), `components/RepoPicker.tsx` (Context Switcher), `components/DiffViewer.tsx` (Visualization).
*   **Backend (API)**:
    *   `/api/chat`: AI Logic & Context Builder (Gemini).
    *   `/api/read-docs`: File System / GitHub Fetcher.
    *   `/api/write-doc` / `/api/delete-doc`: Local File System Mutators.
    *   `/api/github-sync`: Local-to-Remote Synchronization.
    *   `/api/auth/*`: OAuth Flow & Cookie Management.
    *   `/api/github/proxy`: Secure Token Gateway.

### Data Flow
1.  **Local Mode**: `fs` module reads local `./docs` -> Frontend -> AI Context.
2.  **Remote Mode**: `Octokit` reads GitHub Repo -> Frontend -> AI Context.
3.  **Sync**: Local changes are committed to GitHub `main` branch via Octokit.

---

## 2. Current Workflow Map

### A. User Prompts & Context Injection
1.  **User Input**: User types in `ChatInterface`.
2.  **Request**: `POST /api/chat` sent with `messages`, `x-github-token` (cookie handled), and `x-github-repo`.
3.  **Context Building (`getProjectContext`)**:
    *   **Local**: Node `fs` reads `README.md` and `docs/*.md`.
    *   **Remote**: `Octokit.rest.repos.getContent` fetches file list and contents.
4.  **Inference**: Google Gemini 1.5/Pro processed the System Prompt + Context + User Query.
5.  **Response**: Returns markdown answer OR `toolCall` (`update_file`, `delete_file`).

### B. Tool Execution (Code Editing)
1.  **Proposal**: AI proposes changes. Frontend shows `DiffViewer`.
2.  **Approval**: User clicks "Approve".
3.  **Mutation**: `POST /api/write-doc` writes content to local disk (even in Remote mode, the app treats "Local" as the staging area before Sync).
4.  **Refresh**: `loadFiles()` triggers, fetching updated content.

### C. GitHub Sync
1.  **Trigger**: User clicks "Sync to GitHub".
2.  **Process**: `POST /api/github-sync` is called.
3.  **Execution**:
    *   Server reads all local `docs/` files.
    *   Fetches `main` branch SHA.
    *   Creates Blobs -> Tree -> Commit -> Update Ref.
4.  **Result**: Changes pushed to remote.

---

## 3. Internal Logic Audit

### Context Injection Strategy
*   **Method**: Full Text Injection.
*   **Implementation**: `app/api/chat/route.ts`.
*   **Format**:
    ```text
    --- File: docs/intro.md ---
    [Content...]
    ```
*   **Limit**: Relies on Gemini's large context window. Large repos (>1MB text) will fail or be truncated implicitly.

### Diff Calculation
*   **Location**: Client-Side (`components/DiffViewer.tsx`).
*   **Library**: `diff` package (`createTwoFilesPatch`).
*   **Mechanism**: Compares `oldCode` (from current Frontend state) vs `newCode` (from AI Tool Call arg).
*   **Note**: The AI *generates the full new file*, not a diff. The Frontend calculates the visual diff.

---

## 4. Environment & Secrets

### Required Keys (`.env.local`)
*   **AI**: `GEMINI_API_KEY`
*   **GitHub**: `GITHUB_TOKEN` (Legacy/Local), `GITHUB_OWNER`, `GITHUB_REPO`
*   **OAuth App**: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`
*   **Security**: `JWT_SECRET`, `ENCRYPTION_KEY`
*   **Database**: `MONGODB_URI` (Currently unused/disabled in Auth flow)

### Protection
*   `.gitignore` correctly includes `.env*`, `node_modules`, `.next`. Secrets are not committed.

---

## 5. Launch-Blocking Issues & Fragility

1.  **Sync Conflict Blindness**:
    *   **Issue**: `/api/github-sync` forces a commit on top of `latestCommitSha`.
    *   **Risk**: If the remote repo has moved ahead (updates from another user), the sync will fail (non-fast-forward) or potentially overwrite history if force flags were used (they are not, so it will error).
    *   **Fix**: Need `pull` or `rebase` logic, or at least a check for divergence.

2.  **API Rate Handling**:
    *   **Issue**: `Octokit` requests are made sequentially/parallel without rate limit catchers.
    *   **Risk**: Rapid repo browsing or syncing large docs could trigger 403/429.

3.  **Frontend-Backend Token Disconnect**:
    *   **Status**: **RESOLVED** (v2.1).
    *   **Note**: Previous fragility with `localStorage` tokens has been replaced by HttpOnly Cookies + Middleware proxy.

4.  **Large Documentation Sets**:
    *   **Issue**: `getProjectContext` reads *everything*.
    *   **Risk**: Repos with 100+ md files will hit Gemini token limits or timeout.
    *   **Fix**: Implement RAG (Vector Search) or "relevant file" selection.

5.  **Database Dependency**:
    *   **Issue**: MongoDB code exists but is commented out in `callback` to prevent crashes.
    *   **Risk**: Future features relying on saved User profiles will fail.
