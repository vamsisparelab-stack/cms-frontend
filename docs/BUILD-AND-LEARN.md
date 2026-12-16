> **Current mode: authenticated backend integration.** `/` and `/admin` open the real admin sign-in screen. API origin: `https://cms-backend-89u2.onrender.com`, with `/api/v1` appended by the client. Both routes explicitly disable demo mode. Use the designated backend administrator account.

# SpareLab admin dashboard: build and learning guide

## What was built

The admin dashboard opens a full-width form for the selected section. Use the toolbar to switch views, undo, redo, save a draft or publish.

Open Desktop/cms-frontend in VS Code and run `npm run dev`. Open `/admin` on the port shown in the terminal. The `/` entry opens the same login/editor experience. Login and the dashboard are two views on the same route, avoiding a page reload that would discard the in-memory token and draft.

Split renders the selected section next to the editor or below it on phones. Preview renders the full draft. The frame receives local React state through same-origin messages.

## What was created or changed

- Added `src/app/admin/page.tsx` and made the root route admin-only, with noindex metadata.
- Added `src/components/admin` for login, the dashboard shell, recursive field controls, preview frames, design inspection and publication confirmation.
- Added `src/lib/cms` for API types, authenticated requests, validation and immutable field updates.
- Added `src/data/landing.json` and copied existing SpareLab assets for internal previews. The reference project was not modified.
- Built a responsive editing workspace with locally hosted fonts.
- Added `.env.example`, preserved/configured `.env.local`, and ensured local environment settings remain ignored by Git. The example file can be committed.
- Added contract tests and npm scripts for type checking and API-contract tests.
- Preserved your earlier `src/app/lib/apis/client.ts`; the implemented client lives in `src/lib/cms/client.ts`.
- Removed the standalone public page and dedicated catalogue manager after the clarified scope.

No new npm runtime dependencies were installed. Tailwind remains installed from the original setup; this implementation uses scoped CSS directly for reliable iframe styling.

## Frameworks and concepts

| Technology/concept | Its role here |
|---|---|
| Next.js App Router | File-based routes, layouts, metadata and production compilation |
| React | Components, events, state, effects, and the login-to-editor view change |
| TypeScript | Checks document shapes, field paths, function arguments and API results |
| CSS Grid / Flexbox | Three-column editor layout, toolbar alignment and mobile panel switching |
| CSS media queries | Independent responsive layouts in the selected device viewport |
| React Context | Supplies the draft content to the preview through LandingProvider |
| React portals + iframe | Renders the draft in a real independent-width browsing context |
| Fetch | Browser-to-Express requests with JSON, Bearer tokens and ETags |
| Immutable updates | Copies and changes one field while preserving the rest of the draft |
| Undo / Redo history | Restores local draft snapshots without changing saved/published data |
| Environment variables | Configures the backend origin separately from source code |
| npm scripts | Runs development, validation, tests and production builds |

Next.js serves the editor and proxies authentication requests. Express and PostgreSQL handle drafts and publication.

## Following an edit

```text
Sign in
  → Express returns access token
  → resolve homepage ID
  → fetch full private draft + revision + ETag
  → show dashboard

Choose section on left
  → the main form shows that section
  → edit one field
  → local draft updates
  → Split updates the preview

Save draft
  → validate local content
  → PUT full content with original If-Match
  → retain returned revision + ETag
  → public site remains unchanged

Confirm Publish
  → POST saved expectedRevision
  → backend updates its publication
  → dashboard reports publication version
```

A draft revision and publication version are separate counters. Publishing identical content can reuse the same public version. Saving is manual. Publish is blocked while local content is unsaved or invalid.

## Why the ETag matters

Suppose two tabs load `"draft-7"`. Tab A saves first and receives `"draft-8"`. Tab B still has `"draft-7"`, so its save receives 412. The dashboard keeps B's local work, blocks another write and explains how to download it before deliberately reloading the saved state. It never retries against a newer revision automatically.

The complete `content` object is sent directly, not wrapped in `data`. Fields outside the selected panel and the unrelated top-level `sections` array remain intact. Hiding a section changes only `landing.layout.sections` and retains its content.

## Security and sessions

Access tokens stay in memory. The browser sends a rotating HttpOnly cookie through the same-origin Next.js auth proxy on reload or when a protected request returns 401. Private drafts stay in memory.

A 401 while editing hides the dashboard and requests sign-in, while preserving the local draft and original ETag in the same tab. Logout calls the backend to revoke the session and handles its empty 204 response. A failed or uncertain write keeps local work and requires checking/reloading state before repeating the request.

## Style controls and backend scope

The supplied backend does not support saving a design object. Every style control is therefore labelled preview-only. Changes to colour, typography, spacing, alignment, borders, corners, image fit/focal point and device-specific overrides remain in memory and are never represented as saved/published.

Base styles apply to all widths. Explicit mobile overrides apply at ≤760 px, tablet at 761–1050 px, and desktop at ≥1051 px. Reset removes an override and restores inheritance. The controls generate allowlisted values; they do not expose raw CSS, HTML or script editing.

The backend can save normal content fields, SEO, section order and visibility. Product/category fields already present in the homepage document remain intact, but there is no separate catalogue management application.

The internal renderer uses bundled assets and a static vehicle illustration. Preview search, quantity, quote and tracking interactions illustrate existing content; they do not create real orders or tracking records.

## Configuration and live acceptance checks

1. The deployed backend is configured at `https://cms-backend-89u2.onrender.com`.
2. Run the local CMS on port 4000 during development. For production set NEXT_PUBLIC_CMS_URL to the backend origin without /api/v1 before building.
3. Set backend `SITE_ORIGIN` to the exact frontend origin. CORS must expose `ETag` and permit Authorization, Content-Type and If-Match. No cookies are used.
4. Open `/admin` directly. It should show only login, with title SpareLab Admin. Invalid credentials should keep the form available.
5. Sign in with the designated backend admin account. Select a section, edit its fields, then switch to Split. Verify the preview updates and switching sections retains edits.
6. Check mobile/tablet/desktop previews, rotation, custom widths, and the desktop List view / Settings sidebar toggles. On a phone use Sections / Preview / Inspector.
7. Change content. Publish should be disabled until Save succeeds. After saving, check the existing separate public site: its old publication must remain.
8. Cancel publication, then confirm it. Verify the publication version and the change on the existing public site. Repeat Publish and confirm identical content reuses the version.
9. Test two tabs with stale saves, invalid URLs, backend errors and expiry. Local work must remain recoverable without a silent overwrite.
10. Change a style and save content. Verify the warning says styles are preview-only and the API payload contains no unsupported design field.
11. Sign out and verify the old backend session can no longer read the draft.

## Learning order after the work is verified

1. Read `app/admin/page.tsx` and `LoginForm.tsx`: routes, components, props and forms.
2. Read `AdminWorkspace.tsx`: local state, async requests, saved state and publication.
3. Read `FieldGroup.tsx` and `validation.ts`: recursion, typed values and immutable field paths.
4. Use browser DevTools Network while reading `client.ts`: HTTP methods, headers, errors, JSON and ETags.
5. Read `PreviewFrame.tsx`: iframe sizing, portals and responsive CSS.
6. Read `globals.css` by component and change one small presentational detail.
7. Run lint, type checking, tests and build after a change.

References: [WordPress Site Editor](https://wordpress.org/documentation/article/site-editor/), [settings sidebar](https://wordpress.org/documentation/article/page-post-settings-sidebar/), and the Next.js documentation shipped in `node_modules/next/dist/docs`.

## Complete deployed API integration

All eight documented operations use the existing `src/lib/cms/client.ts`:

| Operation | Where used |
|---|---|
| GET /health | Connection indicator on the admin header; unwrapped response |
| POST /auth/login | Admin login, then homepage lookup and draft retrieval |
| POST /auth/logout | Sign out and revoke the current session; empty 204 handled |
| GET /content/home | Resolve the only editable homepage ID |
| GET /content/pages/:id/draft | Initial draft loading and deliberate reload |
| PUT /content/pages/:id/draft | Full-document Save draft with the original quoted If-Match |
| POST /content/pages/:id/publish | Confirmation followed by expectedRevision publication |
| GET /public/pages/home | Check live publication button; never replaces the private draft |

The public request also supports ETag / 304 revalidation when a cached snapshot is supplied to the client. A 404 on publication check reports that no homepage has been published yet. Requests allow up to 60 seconds for Render startup/slow responses; failed writes are never retried automatically.

The supplied HTTP health link redirects to HTTPS. The application calls the HTTPS origin directly, avoiding redirects on cross-origin authentication preflight. The deployed API was verified to allow `http://localhost:3000`, expose ETag, and accept Authorization, Content-Type and If-Match headers. Other frontend origins must be configured on the backend before they can sign in.

Existing file and folder paths were preserved. No runtime dependencies or new application files were added for this integration.
