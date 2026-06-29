# PromptForge — Frontend Architecture

## 8. Frontend Architecture

### Technology Stack

| Layer              | Technology                  | Rationale                                            |
| ------------------ | --------------------------- | ---------------------------------------------------- |
| **Framework**      | Next.js 15 (App Router)     | SSR for SEO (landing/marketing), RSC for performance |
| **Language**       | TypeScript 5.x              | Type safety across the full stack                    |
| **Styling**        | CSS Modules + CSS Variables | Zero runtime cost, design token system               |
| **State (Client)** | Zustand                     | Lightweight, no boilerplate, TypeScript-native       |
| **State (Server)** | TanStack Query v5           | Cache, dedupe, background refresh for API data       |
| **Forms**          | React Hook Form + Zod       | Validation shared with backend schemas               |
| **Real-time**      | Socket.io Client            | Generation progress streaming                        |
| **Markdown**       | react-markdown + rehype     | Render generated documents                           |
| **Diagrams**       | Mermaid.js                  | Render architecture/ERD diagrams in documents        |
| **PDF Export**     | Client-side: html2pdf.js    | Offline PDF generation                               |
| **Auth**           | NextAuth.js v5              | GitHub/Google OAuth + credentials                    |
| **Analytics**      | PostHog (self-hosted)       | Privacy-respecting analytics                         |

### Route Structure

```
app/
├── (marketing)/                    # Public marketing pages (SSG)
│   ├── page.tsx                    # Landing page
│   ├── pricing/page.tsx            # Pricing comparison
│   ├── examples/page.tsx           # Public blueprint gallery
│   └── blog/[slug]/page.tsx        # SEO blog posts
│
├── (auth)/                         # Auth pages
│   ├── login/page.tsx
│   ├── register/page.tsx
│   └── forgot-password/page.tsx
│
├── (dashboard)/                    # Protected app pages
│   ├── layout.tsx                  # Sidebar + topbar layout
│   ├── dashboard/page.tsx          # Project list overview
│   ├── new/page.tsx                # New project wizard
│   ├── project/[id]/
│   │   ├── page.tsx                # Project overview
│   │   ├── [docType]/page.tsx      # Individual document viewer
│   │   ├── export/page.tsx         # Export options
│   │   └── settings/page.tsx       # Project settings
│   ├── settings/page.tsx           # User settings
│   ├── billing/page.tsx            # Subscription management
│   └── team/page.tsx               # Team management
│
├── api/                            # API routes (BFF pattern)
│   ├── auth/[...nextauth]/route.ts
│   ├── projects/route.ts
│   ├── generate/route.ts
│   └── webhooks/stripe/route.ts
│
└── layout.tsx                      # Root layout (fonts, meta)
```

### Component Architecture (Atomic Design)

```
components/
├── atoms/                     # Smallest reusable units
│   ├── Button/
│   ├── Input/
│   ├── Badge/
│   ├── Avatar/
│   ├── Spinner/
│   ├── Tooltip/
│   └── Icon/
│
├── molecules/                 # Composed atom groups
│   ├── FormField/             # Label + Input + Error
│   ├── ProjectCard/           # Thumbnail + title + status
│   ├── DocTypeSelector/       # Icon + label checkbox
│   ├── GenerationProgress/    # Progress bar + stage label
│   └── SearchBar/
│
├── organisms/                 # Complex UI sections
│   ├── ProjectWizard/         # Multi-step project input form
│   │   ├── StepDescription/
│   │   ├── StepTechStack/
│   │   ├── StepPreferences/
│   │   └── StepReview/
│   ├── DocumentViewer/        # Markdown renderer + TOC sidebar
│   ├── DocumentNav/           # 9-doc type navigation tabs
│   ├── GenerationStream/      # Real-time generation progress
│   ├── ProjectList/           # Grid/list of project cards
│   ├── Sidebar/               # App navigation sidebar
│   └── Header/
│
├── templates/                 # Page-level layouts
│   ├── DashboardLayout/
│   ├── MarketingLayout/
│   └── AuthLayout/
│
└── providers/                 # Context providers
    ├── AuthProvider/
    ├── ThemeProvider/
    ├── SocketProvider/
    └── QueryProvider/
```

### State Management Strategy

```mermaid
flowchart LR
    subgraph "Server State (TanStack Query)"
        A["Projects List"]
        B["Document Content"]
        C["User Profile"]
        D["Subscription Status"]
    end

    subgraph "Client State (Zustand)"
        E["Wizard Form State"]
        F["UI Preferences (theme, sidebar)"]
        G["Active Document Tab"]
        H["Generation Progress"]
    end

    subgraph "URL State (Next.js Router)"
        I["Current Project ID"]
        J["Current Document Type"]
        K["Search/Filter Params"]
    end

    subgraph "Real-time State (Socket.io)"
        L["Generation Stage Updates"]
        M["Document Completion Events"]
        N["Error Notifications"]
    end
```

### Real-Time Generation UX Flow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant WS as WebSocket
    participant API as API Server
    participant Q as Job Queue

    U->>FE: Click "Generate Blueprint"
    FE->>API: POST /api/generate
    API->>Q: Enqueue generation job
    API-->>FE: 202 Accepted + generation_id
    FE->>WS: Subscribe to generation_id channel

    loop For each document stage
        Q->>WS: Emit stage_start {docType, stage}
        WS-->>FE: Update progress UI
        Q->>WS: Emit stage_complete {docType, content_preview}
        WS-->>FE: Show document thumbnail
    end

    Q->>WS: Emit generation_complete
    WS-->>FE: Redirect to project view
    FE->>API: GET /api/projects/:id/documents
    API-->>FE: Full document package
```

### Responsive Design Breakpoints

| Breakpoint | Width       | Layout Adaptation                               |
| ---------- | ----------- | ----------------------------------------------- |
| Mobile     | < 640px     | Single column, bottom nav, collapsible doc tabs |
| Tablet     | 640–1024px  | Collapsible sidebar, stacked document viewer    |
| Desktop    | 1024–1440px | Full sidebar + document viewer + TOC            |
| Wide       | > 1440px    | Three-panel layout with preview pane            |

### Performance Budget

| Metric                         | Target          |
| ------------------------------ | --------------- |
| First Contentful Paint (FCP)   | < 1.2s          |
| Largest Contentful Paint (LCP) | < 2.5s          |
| Time to Interactive (TTI)      | < 3.0s          |
| Cumulative Layout Shift (CLS)  | < 0.1           |
| JS Bundle (initial)            | < 150KB gzipped |
