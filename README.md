> **Current mode: authenticated backend integration.** `/` and `/admin` open the real admin sign-in screen. API origin: `https://cms-backend-89u2.onrender.com`, with `/api/v1` appended by the client. Both routes explicitly disable demo mode. Use the designated backend administrator account.

# SpareLab Admin — content editing dashboard

An admin-only Next.js frontend connected directly to the existing Express CMS. The interface follows the WordPress editor structure: content list on the left, editing canvas in the centre, settings on the right, and Save / Publish in the top toolbar.

There is no separate public website, catalogue manager, inventory application, or extra dashboard modules. `/` and `/admin` open the same signed-out admin shell. Sign-in reveals the editing dashboard on the same URL.

## Run in VS Code

Open the `cms-frontend` folder, open its terminal, and run:

```sh
npm install
npm run dev
```

Open http://localhost:3000/admin. If the terminal reports another port, use that port.

The deployed backend is already configured at `https://cms-backend-89u2.onrender.com`. `.env.local` sets:

```dotenv
NEXT_PUBLIC_CMS_URL=https://cms-backend-89u2.onrender.com
```

Use the backend origin only, without `/api/v1`. Restart Next.js after changing it. Set backend `SITE_ORIGIN` to your exact frontend origin (for example `http://localhost:3000`) and expose `ETag` through CORS. Allow Authorization, Content-Type, and If-Match request headers. This is Bearer authentication, without cookies.

## Dashboard workflow

1. Sign in with the designated backend administrator account.
2. Choose a content section from the left list. The centre shows its private editing preview.
3. Edit its text, links, images, lists and labels in the right Content panel. Click a field in the canvas to select its settings.
4. Use Style or Layout settings, Undo / Redo, device dimensions, rotation, and light/dark inspection as needed.
5. Save draft. This sends the full content document and its original quoted ETag; the existing public site does not change.
6. Switch to Preview to review the whole document, then confirm Publish. The backend returns the publication version.

List view and Settings buttons toggle the left/right panels on desktop. On a phone, use Sections / Preview / Inspector to show one panel at a time.

The backend exposes one editable homepage document. Its existing section names and fields are kept, including fields for any product/category content. There is no dedicated catalogue management screen. The centre's renderer is only an internal content preview, not a public route in this application.

## Backend limitations

The current backend rejects persistent design fields. Colour, font, spacing, border, image presentation and breakpoint overrides are **preview only**, clearly labelled, and excluded from save/publication payloads. Persisting them requires a backend schema extension. Ordinary content, section order, visibility and SEO are saved through the documented API.

Private drafts and tokens stay in memory in this browser tab. Reload requires sign-in and discards unsaved edits; download a local copy before reloading if necessary. On session expiry the editor hides, but sign-in can resume the local edits and original ETag in the same tab. Conflicts never auto-overwrite another tab's changes.

## Folder structure

```text
src/
  app/
    page.tsx                  admin entry at /
    admin/page.tsx            admin entry at /admin
    layout.tsx                shared HTML and noindex metadata
    globals.css               dashboard and internal-preview CSS
  components/
    admin/
      AdminWorkspace.tsx      authentication, editor shell, draft and publication
      LoginForm.tsx           sign-in form
      PreviewFrame.tsx        isolated responsive editing canvas
      FieldGroup.tsx          nested content inputs
      DesignPanel.tsx         preview-only global styling
      StyleControls.tsx       preview-only section/element/device overrides
      ConfirmationDialog.tsx  keyboard-accessible confirmation wrapper
    landing/
      LandingProvider.tsx     draft content context
      LandingPage.tsx         internal preview renderer only
  lib/cms/
    client.ts                 typed Express API client
    types.ts                  content, draft, revision and response types
    validation.ts             field updates and client validation
  data/landing.json            bundled field shapes and preview defaults
public/
  products/                   assets used only inside relevant content previews
  vehicle.png                 bundled vehicle illustration for preview
```

Your earlier `src/app/lib/apis/client.ts` was preserved. The dashboard uses `src/lib/cms/client.ts`.

## Checks

```sh
npm run lint
npm run typecheck
npm run test:contract
npm run build
```

The API-contract tests use mocked responses, not a live backend. See `docs/BUILD-AND-LEARN.md` for the separate explanation of the technologies, files, workflow, and manual integration checks.

Reference: [WordPress Site Editor](https://wordpress.org/documentation/article/site-editor/) and [settings sidebar](https://wordpress.org/documentation/article/page-post-settings-sidebar/). This project uses Next.js and React, not WordPress/PHP.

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
