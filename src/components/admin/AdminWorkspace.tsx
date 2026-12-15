"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, cms, cmsOrigin } from "@/lib/cms/client";
import {
  label,
  SECTION_KEYS,
  type Draft,
  type DraftContent,
  type Issue,
  type Path,
} from "@/lib/cms/types";
import { setAt, validate } from "@/lib/cms/validation";
import bundled from "@/data/landing.json";
import { DEFAULT_DESIGN } from "@/components/landing/LandingPage";
import PreviewFrame from "./PreviewFrame";
import FieldGroup from "./FieldGroup";
import LoginForm from "./LoginForm";
import ConfirmationDialog from "./ConfirmationDialog";
import DesignPanel from "./DesignPanel";
import StyleControls from "./StyleControls";
interface Message {
  id: number;
  kind: "success" | "error" | "info";
  text: string;
}
function ToastNotice({
  message,
  onDismiss,
}: {
  message: Message;
  onDismiss: (id: number) => void;
}) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    // Errors remain until dismissed so recovery instructions stay available.
    if (message.kind === "error" || paused) return;
    const timer = setTimeout(
      () => onDismiss(message.id),
      message.kind === "success" ? 6000 : 8000,
    );
    return () => clearTimeout(timer);
  }, [message.id, message.kind, onDismiss, paused]);
  return (
    <div
      className={`admin-toast ${message.kind}`}
      role={message.kind === "error" ? "alert" : "status"}
      aria-atomic="true"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setPaused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onDismiss(message.id);
        }
      }}
    >
      <span className="toast-icon" aria-hidden="true">
        {message.kind === "success"
          ? "✓"
          : message.kind === "error"
            ? "!"
            : "i"}
      </span>
      <div className="toast-content">
        <strong>
          {message.kind === "success"
            ? "Success"
            : message.kind === "error"
              ? "Action needed"
              : "Update"}
        </strong>
        <p>{message.text}</p>
      </div>
      <button
        type="button"
        className="toast-dismiss"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(message.id)}
      >
        ×
      </button>
    </div>
  );
}
const SAMPLE_CONTENT: DraftContent = {
  schemaVersion: 1,
  seo: { ...bundled.site.metadata },
  landing: bundled,
  sections: [],
};
function sampleDraft(): Draft {
  return {
    id: "local-demo",
    revision: 1,
    content: structuredClone(SAMPLE_CONTENT),
    savedAt: "",
  };
}
export default function AdminWorkspace({ demo = false }: { demo?: boolean }) {
  const [token, setToken] = useState("");
  const [draft, setDraft] = useState<Draft | null>(() =>
    demo ? sampleDraft() : null,
  );
  const [content, setContent] = useState<DraftContent | null>(() =>
    demo ? structuredClone(SAMPLE_CONTENT) : null,
  );
  const [etag, setEtag] = useState("");
  const [saved, setSaved] = useState(() =>
    demo ? JSON.stringify(SAMPLE_CONTENT) : "",
  );
  const [pending, setPending] = useState("");
  const [backendConnection, setBackendConnection] = useState("Checking API…");
  const [messages, setMessages] = useState<Message[]>([]);
  const nextMessageId = useRef(0);
  const dismissMessage = useCallback((id: number) => {
    setMessages((current) => current.filter((message) => message.id !== id));
  }, []);
  const [panel, setPanel] = useState("hero");
  const [showRail, setShowRail] = useState(true);
  const [showInspector, setShowInspector] = useState(true);
  const [field, setField] = useState<Path>([]);
  const [history, setHistory] = useState<DraftContent[]>([]);
  const [future, setFuture] = useState<DraftContent[]>([]);
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [device, setDevice] = useState("desktop");
  const [width, setWidth] = useState(1440);
  const [height, setHeight] = useState(900);
  const [dark, setDark] = useState(false);
  const [design, setDesign] = useState(DEFAULT_DESIGN);
  const [inspectorTab, setInspectorTab] = useState("content");
  const [confirm, setConfirm] = useState<
    "publish" | "reload" | "logout" | null
  >(null);
  const [publication, setPublication] = useState<number | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [mobilePanel, setMobilePanel] = useState("preview");
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [issuesFromApi, setIssuesFromApi] = useState<Issue[]>([]);
  const group = useRef({ key: "", time: 0 });
  const expiry = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rail = useRef<HTMLElement>(null);
  const dirty = !!content && JSON.stringify(content) !== saved;
  const styleDirty = JSON.stringify(design) !== JSON.stringify(DEFAULT_DESIGN);
  const issues = content ? [...validate(content), ...issuesFromApi] : [];
  const busy = !!pending;
  useEffect(() => {
    function leave(e: BeforeUnloadEvent) {
      if (dirty || styleDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty, styleDirty]);
  useEffect(
    () => () => {
      if (expiry.current) clearTimeout(expiry.current);
    },
    [],
  );
  useEffect(() => {
    if (demo) return;
    let active = true;
    const controller = new AbortController();
    cms
      .health(controller.signal)
      .then((result) => {
        if (active)
          setBackendConnection(
            result.status === "ok" ? "API connected" : "API responding",
          );
      })
      .catch(() => {
        if (active) setBackendConnection("API unavailable — retry sign-in");
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [demo]);
  function status(kind: Message["kind"], text: string) {
    const id = ++nextMessageId.current;
    setMessages((current) => [
      ...current.filter((message) => message.text !== text).slice(-4),
      { id, kind, text },
    ]);
  }
  function failure(error: unknown, action: string) {
    if (error instanceof ApiError) {
      setIssuesFromApi(error.details);
      if (error.status === 401) {
        setToken("");
        status(
          "error",
          action === "login"
            ? "Invalid email or password."
            : "Your session expired. Sign in again to recover the edits kept in this tab.",
        );
        return;
      }
      if ([400, 412].includes(error.status)) {
        setBlocked(true);
        status(
          "error",
          "The draft changed in another tab, or its revision tag is invalid. Your edits are safe. Download a copy before reloading the saved draft.",
        );
        return;
      }
      if (error.status === 0 && ["save", "publish"].includes(action)) {
        setBlocked(true);
        status(
          "error",
          `${error.message} The result is uncertain. Download a copy and reload the saved state before repeating this action.`,
        );
        return;
      }
      if (error.status === 404) {
        status(
          "error",
          "The homepage or private draft is missing. Ask the backend operator to initialize it.",
        );
        return;
      }
      status(
        "error",
        `${error.status === 413 ? "The draft exceeds the allowed content size." : error.message}${error.details[0] ? ` ${error.details[0].path}: ${error.details[0].message}` : ""}${error.requestId ? ` Request: ${error.requestId}` : ""}`,
      );
    } else
      status(
        "error",
        error instanceof Error
          ? error.message
          : "The request failed. Your local edits are safe.",
      );
  }
  async function login(email: string, password: string) {
    if (busy) return;
    setPending("login");
    try {
      cmsOrigin();
      const session = await cms.login(email, password);
      if (content && draft) {
        setToken(session.accessToken);
        status(
          "success",
          "Signed in again. Your local edits and original revision tag were retained.",
        );
      } else {
        const id = await cms.home(session.accessToken);
        const result = await cms.draft(session.accessToken, id);
        setDraft(result.draft);
        setContent(result.draft.content);
        setSaved(JSON.stringify(result.draft.content));
        setEtag(result.etag);
        setToken(session.accessToken);
        setPanel(
          result.draft.content.landing.layout.sections.includes("hero")
            ? "hero"
            : result.draft.content.landing.layout.sections[0],
        );
        status(
          "success",
          "Signed in successfully. Draft loaded. Changes stay private until you publish.",
        );
      }
      if (expiry.current) clearTimeout(expiry.current);
      expiry.current = setTimeout(() => {
        setToken("");
        status(
          "error",
          "Your one-hour session expired. Sign in to resume your local work.",
        );
      }, session.expiresIn * 1000);
    } catch (error) {
      failure(error, "login");
    } finally {
      setPending("");
    }
  }
  function change(path: Path, value: unknown) {
    if (!content || busy) return;
    const key = path.join(".");
    // This function runs only from editor input and reorder event handlers.
    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();
    if (group.current.key !== key || now - group.current.time > 700) {
      setHistory((h) => [...h.slice(-79), content]);
    }
    group.current = { key, time: now };
    setFuture([]);
    setContent(setAt(content, path, value));
    setIssuesFromApi([]);
  }
  function undo() {
    if (!content || !history.length || busy) return;
    setFuture((f) => [content, ...f]);
    setContent(history[history.length - 1]);
    setHistory(history.slice(0, -1));
    group.current = { key: "", time: 0 };
    setIssuesFromApi([]);
  }
  function redo() {
    if (!content || !future.length || busy) return;
    setHistory((h) => [...h, content]);
    setContent(future[0]);
    setFuture(future.slice(1));
    group.current = { key: "", time: 0 };
    setIssuesFromApi([]);
  }
  async function save() {
    if (!content || !draft || busy || blocked) return;
    if (issues.length) {
      status(
        "error",
        `Fix ${issues.length} validation issue(s) before saving.`,
      );
      return;
    }
    if (demo) {
      const next = {
        ...draft,
        content: structuredClone(content),
        revision: draft.revision + 1,
        savedAt: new Date().toISOString(),
      };
      setDraft(next);
      setSaved(JSON.stringify(content));
      group.current = { key: "", time: 0 };
      setPublication(null);
      status(
        "success",
        `Saved demo revision ${next.revision} in this tab only. Refresh resets the demo; no backend request was made.`,
      );
      return;
    }
    setPending("save");
    try {
      const result = await cms.save(token, draft.id, content, etag);
      setDraft(result.draft);
      setEtag(result.etag);
      setContent(result.draft.content);
      setSaved(JSON.stringify(result.draft.content));
      group.current = { key: "", time: 0 };
      setPublication(null);
      status(
        "success",
        `Draft revision ${result.draft.revision} saved. The public site is unchanged.${styleDirty ? " Preview styling was not saved." : ""}`,
      );
    } catch (error) {
      failure(error, "save");
    } finally {
      setPending("");
    }
  }
  async function publish() {
    if (!draft || dirty || busy || blocked || issues.length) return;
    setConfirm(null);
    if (demo) {
      setPublication(draft.revision);
      setMode("preview");
      status(
        "success",
        `Demo publication preview ready for revision ${draft.revision}. Nothing was published to a live website.`,
      );
      return;
    }
    setPending("publish");
    try {
      const result = await cms.publish(token, draft.id, draft.revision);
      setPublication(result.version);
      status(
        "success",
        `Published version ${result.version}. Visitors see this content on their next reload.${styleDirty ? " Preview-only styling was not published." : ""}`,
      );
    } catch (error) {
      failure(error, "publish");
    } finally {
      setPending("");
    }
  }
  async function reload() {
    if (!draft) return;
    setConfirm(null);
    if (demo) {
      const next = sampleDraft();
      setDraft(next);
      setContent(next.content);
      setSaved(JSON.stringify(next.content));
      setHistory([]);
      setFuture([]);
      setIssuesFromApi([]);
      setBlocked(false);
      setPublication(null);
      setDesign(DEFAULT_DESIGN);
      setPanel("hero");
      setMode("edit");
      group.current = { key: "", time: 0 };
      status(
        "info",
        "Demo reset to sample content. No backend connection is required.",
      );
      return;
    }
    setPending("reload");
    try {
      const result = await cms.draft(token, draft.id);
      setDraft(result.draft);
      setContent(result.draft.content);
      setSaved(JSON.stringify(result.draft.content));
      setEtag(result.etag);
      setHistory([]);
      setFuture([]);
      setIssuesFromApi([]);
      setBlocked(false);
      setPublication(null);
      group.current = { key: "", time: 0 };
      status(
        "success",
        "Loaded the current saved draft. Publication status is unknown until you publish or check the public page.",
      );
    } catch (error) {
      failure(error, "reload");
    } finally {
      setPending("");
    }
  }
  async function logout() {
    setConfirm(null);
    setPending("logout");
    try {
      await cms.logout(token);
      if (expiry.current) clearTimeout(expiry.current);
      setToken("");
      setContent(null);
      setDraft(null);
      setSaved("");
      setEtag("");
      setHistory([]);
      setFuture([]);
      setDesign(DEFAULT_DESIGN);
      setBlocked(false);
      setPublication(null);
      status("info", "Signed out. Your session has been revoked.");
    } catch (error) {
      failure(error, "logout");
    } finally {
      setPending("");
    }
  }
  async function checkPublication() {
    if (busy) return;
    setPending("publication");
    try {
      const { snapshot } = await cms.publicHome();
      setPublication(snapshot.data.version);
      status(
        "info",
        `Live publication version ${snapshot.data.version} · ${new Date(snapshot.meta.publishedAt).toLocaleString()}. Title: ${snapshot.data.seo.title}. Your private draft was not replaced.`,
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 404)
        status(
          "info",
          "No homepage has been published yet. Save your draft and confirm Publish when ready.",
        );
      else
        status(
          "error",
          error instanceof Error
            ? error.message
            : "Could not check the current publication. Your draft is unchanged.",
        );
    } finally {
      setPending("");
    }
  }
  function select(key: string, path?: Path) {
    setPanel(key);
    setField(path ? ["landing", ...path] : []);
    setInspectorTab("content");
  }
  function arrange(key: string, direction: number) {
    if (!content) return;
    const list = [...content.landing.layout.sections];
    const index = list.indexOf(key);
    if (index < 0 || index + direction < 0 || index + direction >= list.length)
      return;
    [list[index], list[index + direction]] = [
      list[index + direction],
      list[index],
    ];
    change(["landing", "layout", "sections"], list);
    status("info", `${label(key)} moved to position ${index + direction + 1}.`);
  }
  function toggle(key: string) {
    if (!content) return;
    const list = content.landing.layout.sections;
    if (list.includes(key) && list.length === 1) {
      status("error", "Keep at least one visible section.");
      return;
    }
    change(
      ["landing", "layout", "sections"],
      list.includes(key) ? list.filter((k) => k !== key) : [...list, key],
    );
    status(
      "info",
      `${label(key)} ${list.includes(key) ? "hidden" : "restored"}. Review links that may point to a hidden section.`,
    );
  }
  function drop(target: string) {
    if (!content || !dragging || dragging === target) {
      setDragging(null);
      setDropTarget(null);
      return;
    }
    const list = content.landing.layout.sections.filter((k) => k !== dragging);
    list.splice(list.indexOf(target), 0, dragging);
    change(["landing", "layout", "sections"], list);
    status(
      "info",
      `${label(dragging)} moved to position ${list.indexOf(dragging) + 1}.`,
    );
    setDragging(null);
    setDropTarget(null);
  }
  function download() {
    if (!content) return;
    const blob = new Blob([JSON.stringify(content, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sparelab-local-draft.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status(
      "info",
      "Downloaded a local draft copy. It contains private content; keep it with your project files.",
    );
  }
  function preset(value: string) {
    setDevice(value);
    const sizes: Record<string, [number, number]> = {
      mobile: [390, 844],
      tablet: [768, 1024],
      desktop: [1440, 900],
    };
    if (sizes[value]) {
      setWidth(sizes[value][0]);
      setHeight(sizes[value][1]);
    }
  }
  const rootPath: Path = panel === "seo" ? ["seo"] : ["landing", panel];
  const panelValue = content
    ? panel === "seo"
      ? content.seo
      : (content.landing as unknown as Record<string, unknown>)[panel]
    : null;
  return (
    <div className={`admin-root ${demo || token ? "is-authenticated" : ""}`}>
      <header className="admin-header">
        <span className="wordmark">
          Spare<span>Lab</span>
          <i>↗</i>
        </span>
        <span className="admin-divider" />
        <span className="admin-label">Content studio</span>
        <span className="header-spacer" />
        <span className="view-site">
          {demo ? "Frontend demo · no authentication" : backendConnection}
        </span>
        {!demo && token && (
          <button disabled={busy} onClick={() => setConfirm("logout")}>
            Sign out
          </button>
        )}
      </header>
      {!demo && !token ? (
        <>
          <LoginForm onLogin={login} busy={busy} resuming={!!content} />
        </>
      ) : content && draft ? (
        <>
          <div className="workspace-heading">
            <div>
              <div className="breadcrumbs">
                DASHBOARD <span>/</span> CONTENT EDITOR
              </div>
              <h1>
                Homepage <span className="page-type">Page editor</span>
              </h1>
              <p>
                Select content on the left, edit on the right, and review it in
                the centre.
              </p>
            </div>
            <div className="document-meta">
              <span className={`save-indicator ${dirty ? "dirty" : ""}`}>
                ●{" "}
                {pending === "save"
                  ? "Saving…"
                  : dirty
                    ? "Unsaved changes"
                    : "Saved draft"}
              </span>
              <small>
                Revision {draft.revision} ·{" "}
                {demo ? "Local demo" : new Date(draft.savedAt).toLocaleString()}
              </small>
              {publication !== null && (
                <small>
                  {demo ? "Previewed revision" : "Published version"}{" "}
                  {publication}
                </small>
              )}
            </div>
          </div>
          <div className="editor-toolbar">
            <div className="button-row">
              <button
                className="list-view-toggle"
                aria-pressed={showRail}
                onClick={() => setShowRail(!showRail)}
                title="Toggle content list"
              >
                ☷ List view
              </button>
              <button
                disabled={busy || !history.length}
                onClick={undo}
                title="Undo"
              >
                ↶ Undo
              </button>
              <button
                disabled={busy || !future.length}
                onClick={redo}
                title="Redo"
              >
                ↷ Redo
              </button>
              <span className="toolbar-divider" />
              <div className="segmented">
                <button
                  aria-pressed={mode === "edit"}
                  onClick={() => setMode("edit")}
                >
                  Edit
                </button>
                <button
                  aria-pressed={mode === "preview"}
                  onClick={() => setMode("preview")}
                >
                  Preview
                </button>
              </div>
            </div>
            <div className="device-controls">
              <select
                aria-label="Device preview"
                value={device}
                onChange={(e) => preset(e.target.value)}
              >
                <option value="mobile">Mobile · 390</option>
                <option value="tablet">Tablet · 768</option>
                <option value="desktop">Desktop · 1440</option>
                <option value="custom">Custom</option>
              </select>
              <input
                aria-label="Preview width"
                type="number"
                min={280}
                max={2560}
                value={width}
                onChange={(e) => {
                  setDevice("custom");
                  setWidth(
                    Math.min(
                      2560,
                      Math.max(280, Number(e.target.value) || 280),
                    ),
                  );
                }}
              />
              <span>×</span>
              <input
                aria-label="Preview height"
                type="number"
                min={320}
                max={1800}
                value={height}
                onChange={(e) =>
                  setHeight(
                    Math.min(
                      1800,
                      Math.max(320, Number(e.target.value) || 320),
                    ),
                  )
                }
              />
              <button
                title="Rotate preview"
                onClick={() => {
                  setWidth(height);
                  setHeight(width);
                  setDevice("custom");
                }}
              >
                ↻
              </button>
              <button
                aria-label="Toggle preview theme"
                aria-pressed={dark}
                onClick={() => setDark(!dark)}
              >
                {dark ? "☾" : "☀"}
              </button>
            </div>
            <div className="button-row">
              <button
                className="settings-toggle"
                aria-pressed={showInspector}
                onClick={() => setShowInspector(!showInspector)}
                title="Toggle settings sidebar"
              >
                ⚙ Settings
              </button>
              <button
                disabled={busy || !dirty || blocked || issues.length > 0}
                onClick={save}
              >
                {pending === "save"
                  ? "Saving…"
                  : demo
                    ? "Save locally"
                    : "Save draft"}
              </button>
              <button
                className="primary"
                disabled={busy || dirty || blocked || issues.length > 0}
                onClick={() => setConfirm("publish")}
              >
                {pending === "publish"
                  ? "Publishing…"
                  : demo
                    ? "Publish preview"
                    : "Publish"}{" "}
                ↗
              </button>
            </div>
          </div>
          <div className="mobile-workspace-nav">
            {["sections", "preview", "inspector"].map((k) => (
              <button
                key={k}
                aria-pressed={mobilePanel === k}
                onClick={() => setMobilePanel(k)}
              >
                {label(k)}
              </button>
            ))}
          </div>
          <div
            className={`editor-grid show-${mobilePanel} ${!showRail ? "hide-rail" : ""} ${!showInspector ? "hide-inspector" : ""}`}
          >
            <aside className="section-rail" ref={rail}>
              <div className="panel-heading">
                <h2>Page structure</h2>
                <span>{content.landing.layout.sections.length} sections</span>
              </div>
              <p className="panel-hint">Drag to arrange. Click to customise.</p>
              <div
                className="section-list"
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setDragging(null);
                    setDropTarget(null);
                  }
                }}
              >
                {content.landing.layout.sections.map((key, index) => (
                  <div
                    className={`section-row ${panel === key ? "selected" : ""} ${dropTarget === key ? "drop-target" : ""}`}
                    key={key}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDropTarget(key);
                      const rect = rail.current?.getBoundingClientRect();
                      if (rect && rail.current) {
                        if (e.clientY < rect.top + 60)
                          rail.current.scrollTop -= 14;
                        if (e.clientY > rect.bottom - 60)
                          rail.current.scrollTop += 14;
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      drop(key);
                    }}
                  >
                    <span
                      className="drag-handle"
                      draggable={!busy}
                      role="button"
                      tabIndex={0}
                      aria-label={`Drag ${label(key)}; use adjacent up and down buttons to reorder with keyboard`}
                      onDragStart={(e) => {
                        setDragging(key);
                        e.dataTransfer.setData("text/plain", key);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => {
                        setDragging(null);
                        setDropTarget(null);
                      }}
                    >
                      ⠿
                    </span>
                    <button
                      className="section-name"
                      onClick={() => select(key)}
                    >
                      {String(index + 1).padStart(2, "0")}{" "}
                      <strong>{label(key)}</strong>
                    </button>
                    <div className="section-row-actions">
                      <button
                        disabled={busy || index === 0}
                        aria-label={`Move ${key} up`}
                        onClick={() => arrange(key, -1)}
                      >
                        ↑
                      </button>
                      <button
                        disabled={
                          busy ||
                          index === content.landing.layout.sections.length - 1
                        }
                        aria-label={`Move ${key} down`}
                        onClick={() => arrange(key, 1)}
                      >
                        ↓
                      </button>
                      <button
                        disabled={
                          busy || content.landing.layout.sections.length === 1
                        }
                        aria-label={`Hide ${key}`}
                        onClick={() => toggle(key)}
                      >
                        ◉
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <details className="hidden-sections">
                <summary>
                  Hidden sections (
                  {
                    SECTION_KEYS.filter(
                      (k) => !content.landing.layout.sections.includes(k),
                    ).length
                  }
                  )
                </summary>
                {SECTION_KEYS.filter(
                  (k) => !content.landing.layout.sections.includes(k),
                ).map((k) => (
                  <button key={k} disabled={busy} onClick={() => toggle(k)}>
                    + {label(k)}
                  </button>
                ))}
              </details>
              <div className="rail-tools">
                <p className="sidebar-group-label">APPEARANCE & SETTINGS</p>
                {["design", "vehicle-categories", "site", "seo", "layout"].map(
                  (k) => (
                    <button
                      key={k}
                      className={panel === k ? "selected" : ""}
                      onClick={() => select(k)}
                    >
                      <span>
                        {(
                          {
                            design: "◐",
                            site: "◎",
                            seo: "⌕",
                            layout: "▤",
                          } as Record<string, string>
                        )[k] || "◈"}
                      </span>
                      {label(k)}
                    </button>
                  ),
                )}
              </div>
              <div className="rail-bottom">
                {!demo && (
                  <button disabled={busy} onClick={checkPublication}>
                    {pending === "publication"
                      ? "Checking publication…"
                      : "↗ Check live publication"}
                  </button>
                )}
                <button disabled={busy} onClick={download}>
                  ↓ Download local copy
                </button>
                <button disabled={busy} onClick={() => setConfirm("reload")}>
                  {demo ? "↻ Reset demo" : "↻ Reload saved draft"}
                </button>
                <small>
                  {demo
                    ? "Local sample content. No backend calls."
                    : "Save privately. Publish deliberately."}
                </small>
              </div>
            </aside>
            <main className="canvas-panel">
              <PreviewFrame
                landing={content.landing}
                width={width}
                height={height}
                edit={mode === "edit"}
                selected={panel}
                onSelect={select}
                dark={dark}
                design={design}
              />
              <p className="canvas-footnote">
                {styleDirty
                  ? "Preview styling is local and will not be saved or published."
                  : "A private preview of your current draft."}{" "}
                ·{" "}
                {mode === "edit"
                  ? "Click a section or field to edit."
                  : "Interactive preview mode."}
              </p>
            </main>
            <aside className="inspector">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">INSPECTOR</p>
                  <h2>{label(panel)}</h2>
                </div>
                <span className="inspector-icon">⚙</span>
              </div>
              <div className="inspector-breadcrumb">
                Page / {label(panel)}
                {field.length > 1
                  ? " / " + field.slice(2).map(String).map(label).join(" / ")
                  : ""}
              </div>
              {panel !== "design" && (
                <div className="inspector-tabs">
                  {["content", "style", "layout"].map((k) => (
                    <button
                      key={k}
                      aria-pressed={inspectorTab === k}
                      onClick={() => setInspectorTab(k)}
                    >
                      {label(k)}
                    </button>
                  ))}
                </div>
              )}
              <div className="inspector-body">
                {panel === "design" || inspectorTab === "style" ? (
                  <>
                    <DesignPanel value={design} onChange={setDesign} />
                    <StyleControls
                      key={panel}
                      design={design}
                      onChange={setDesign}
                      section={panel}
                    />
                  </>
                ) : panel === "layout" || inspectorTab === "layout" ? (
                  <div>
                    <h3>Section arrangement</h3>
                    <p>
                      Use the page structure rail to move, hide, or restore
                      built-in sections. Their content is retained.
                    </p>
                    <h3>Action destinations</h3>
                    <FieldGroup
                      value={Object.fromEntries(
                        Object.entries(content.landing.layout).filter(
                          ([key]) => key !== "sections",
                        ),
                      )}
                      path={["landing", "layout"]}
                      sample={bundled.layout}
                      issues={issues}
                      onChange={change}
                      disabled={busy}
                    />
                  </div>
                ) : panel === "backToTop" ? (
                  <FieldGroup
                    value={content.landing.site.backToTop}
                    path={["landing", "site", "backToTop"]}
                    issues={issues}
                    onChange={change}
                    disabled={busy}
                  />
                ) : (
                  <>
                    <p className="panel-hint">
                      Changes appear in the preview immediately. Save draft when
                      you’re ready.
                    </p>
                    <FieldGroup
                      key={panel}
                      value={panelValue}
                      path={rootPath}
                      sample={
                        panel === "seo"
                          ? bundled.site.metadata
                          : (bundled as unknown as Record<string, unknown>)[
                              panel
                            ]
                      }
                      issues={issues}
                      onChange={change}
                      onFocus={setField}
                      disabled={busy}
                    />
                  </>
                )}
                {issues.length > 0 && (
                  <div className="validation-list">
                    <h3>{issues.length} validation issue(s)</h3>
                    {issues.slice(0, 20).map((issue, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          const segments = issue.path.split(".");
                          select(
                            segments[0] === "seo"
                              ? "seo"
                              : segments[1] || "site",
                          );
                          setTimeout(
                            () =>
                              document
                                .getElementById(
                                  "field-" + issue.path.replaceAll(".", "-"),
                                )
                                ?.focus(),
                            50,
                          );
                        }}
                      >
                        {issue.path}: {issue.message}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                className="return-preview"
                onClick={() => setMobilePanel("preview")}
              >
                ← Return to preview
              </button>
            </aside>
          </div>
        </>
      ) : (
        <p>Loading your private homepage…</p>
      )}
      <section className="toast-stack" aria-label="Notifications">
        {messages.map((message) => (
          <ToastNotice
            key={message.id}
            message={message}
            onDismiss={dismissMessage}
          />
        ))}
      </section>
      {confirm && (
        <ConfirmationDialog onClose={() => setConfirm(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="confirm-dialog"
          >
            <span className="label-pill">
              {confirm === "publish"
                ? demo
                  ? "DEMO PREVIEW"
                  : "GO LIVE"
                : "YOUR WORKSPACE"}
            </span>
            <h2 id="confirm-title">
              {confirm === "publish"
                ? demo
                  ? "Review demo publication?"
                  : "Ready to publish?"
                : confirm === "reload"
                  ? demo
                    ? "Reset the demo?"
                    : "Reload the saved draft?"
                  : "Sign out of this tab?"}
            </h2>
            <p>
              {confirm === "publish"
                ? demo
                  ? `Preview local revision ${draft?.revision}. This is a frontend demonstration; no live website or backend will be changed.`
                  : `Publish saved revision ${draft?.revision}. Visitors will see this content on their next reload. ${styleDirty ? "Local preview styling will not be published." : ""}`
                : confirm === "reload"
                  ? demo
                    ? "Replace all local edits and preview styling with the bundled sample content? Download a copy first if needed."
                    : "This replaces your local content with the backend’s current draft and clears Undo history. Download a local copy first if you need to keep these edits."
                  : `Your session will be revoked. ${dirty || styleDirty ? "Local unsaved content and preview styling will be discarded." : ""}`}
            </p>
            <div className="button-row">
              <button autoFocus onClick={() => setConfirm(null)}>
                Cancel
              </button>
              <button
                className="primary"
                onClick={
                  confirm === "publish"
                    ? publish
                    : confirm === "reload"
                      ? reload
                      : logout
                }
              >
                {confirm === "publish"
                  ? demo
                    ? "Open publication preview"
                    : "Confirm publication"
                  : confirm === "reload"
                    ? demo
                      ? "Reset sample content"
                      : "Replace with saved draft"
                    : "Sign out"}
              </button>
            </div>
          </section>
        </ConfirmationDialog>
      )}
    </div>
  );
}
