"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { notify } from "./notify";
import { LoadingScreen, TopLoader } from "./TopLoader";
import { authOperation, authorized, restoreSession } from "@/lib/cms/session";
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
import { DEFAULT_DESIGN } from "@/components/landing/design";
import PreviewFrame from "./PreviewFrame";
import VehiclePicker from "./VehiclePicker";
import DashboardSearch from "./DashboardSearch";
import { settings, type SearchHit } from "@/lib/cms/search";
import FieldGroup from "./FieldGroup";
import { AdminColors, CmsThemeToggle } from "./CmsTheme";
import LoginForm from "./LoginForm";
import ConfirmationDialog from "./ConfirmationDialog";
import DesignPanel from "./DesignPanel";
import StyleControls from "./StyleControls";
import {
  LoaderCircle,
  Layers,
  PanelLeft,
  Undo2,
  Redo2,
  Save,
  ArrowUpRight,
  Power,
  PencilLine,
  Columns2,
  Eye,
  GripVertical,
  ChevronUp,
  ChevronDown,
  EyeOff,
  Sun,
  Moon,
  RotateCw,
  Globe,
  Download,
  History,
  Menu,
  Image as ImageIcon,
  Network,
  ShieldCheck,
  Search,
  Package,
  BadgeCheck,
  Workflow,
  Activity,
  LayoutGrid,
  PanelBottom,
  ArrowUpCircle,
  Palette,
  Car,
  Settings2,
  LayoutList,
  FileText,
  type LucideIcon,
} from "lucide-react";

const sectionIcons: Record<string, LucideIcon> = {
  navigation: Menu,
  hero: ImageIcon,
  network: Network,
  trust: ShieldCheck,
  search: Search,
  products: Package,
  "oe-promise": BadgeCheck,
  workflow: Workflow,
  telemetry: Activity,
  categories: LayoutGrid,
  footer: PanelBottom,
  backToTop: ArrowUpCircle,
  design: Palette,
  "vehicle-categories": Car,
  site: Settings2,
  seo: Globe,
  layout: LayoutList,
};
function SectionIcon({ name }: { name: string }) {
  const Icon = sectionIcons[name] ?? FileText;
  return <Icon aria-hidden size={17} />;
}
const views = { edit: PencilLine, split: Columns2, preview: Eye };
type View = keyof typeof views;

const loadingLabels = {
  login: "Signing in and loading your draft…",
  save: "Saving draft…",
  publish: "Publishing homepage…",
  reload: "Reloading saved draft…",
  logout: "Signing out…",
  publication: "Checking publication…",
};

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
  const [restoring, setRestoring] = useState(!demo);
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
  const [pending, setPending] = useState<keyof typeof loadingLabels | "">("");
  const [backendConnection, setBackendConnection] = useState("Checking API…");
  const [panel, setPanel] = useState("hero");
  const [showRail, setShowRail] = useState(true);
  const [sectionsOpen, setSectionsOpen] = useState(false);

  const [history, setHistory] = useState<DraftContent[]>([]);
  const [future, setFuture] = useState<DraftContent[]>([]);
  const [mode, setMode] = useState<View>("edit");
  const [device, setDevice] = useState("desktop");
  const [width, setWidth] = useState(1440);
  const [height, setHeight] = useState(900);
  const [dark, setDark] = useState(false);
  const [design, setDesign] = useState(DEFAULT_DESIGN);
  const [styleSearch, setStyleSearch] = useState({ image: false, revision: 0 });
  const [inspectorTab, setInspectorTab] = useState("content");
  const [confirm, setConfirm] = useState<
    "publish" | "reload" | "logout" | null
  >(null);
  const [publication, setPublication] = useState<number | null>(null);
  const [blocked, setBlocked] = useState(false);

  const [dragging, setDragging] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [issuesFromApi, setIssuesFromApi] = useState<Issue[]>([]);
  const group = useRef({ key: "", time: 0 });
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
  function failure(error: unknown, action: string) {
    if (error instanceof ApiError) {
      setIssuesFromApi(error.details);
      if (error.status === 401) {
        clearSession();
        notify(
          "error",
          action === "login"
            ? "Invalid email or password."
            : "Your session expired. Sign in again to recover the edits kept in this tab.",
        );
        return;
      }
      if ([400, 412].includes(error.status)) {
        setBlocked(true);
        notify("error", "Draft conflict. Download a copy before reloading.");
        return;
      }
      if (error.status === 0 && ["save", "publish"].includes(action)) {
        setBlocked(true);
        notify("error", "Result unknown. Download a copy, then reload.");
        return;
      }
      if (error.status === 404 && !error.authEndpoint) {
        notify("error", "Homepage or draft missing.");
        return;
      }
      notify(
        "error",
        error.status === 413 ? "Draft too large." : error.details[0]?.message || error.message,
      );
    } else
      notify(
        "error",
        error instanceof Error
          ? error.message
          : "Request failed. Edits kept.",
      );
  }
  function clearSession() {
    setToken("");
  }

  async function openSession(
    credentials: { email: string; password: string } | null,
    signal?: AbortSignal,
  ) {
    let action = "restore";
    try {
      action = credentials ? "login" : "restore";
      const session = credentials
        ? await authOperation(() =>
            cms.login(credentials.email, credentials.password),
          )
        : await restoreSession();
      if (!session || signal?.aborted) return;
      action = "load";
      if (content && draft) {
        setToken(session.accessToken);
        notify("success", "Signed in. Edits kept.");
      } else {
        const id = await cms.home(session.accessToken, signal);
        const result = await cms.draft(session.accessToken, id, signal);
        if (signal?.aborted) return;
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
        if (credentials)
          notify("success", "Signed in. Draft loaded.");
      }
    } catch (error) {
      if (signal?.aborted) return;
      failure(error, action);
    } finally {
      if (!signal?.aborted) {
        setRestoring(false);
        setPending("");
      }
    }
  }
  const restore = useEffectEvent((signal: AbortSignal) =>
    openSession(null, signal),
  );
  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      try {
        sessionStorage.removeItem("cms.admin:" + cmsOrigin());
      } catch {
        // Storage may be disabled. Authentication uses an HttpOnly cookie.
      }
      void restore(controller.signal);
    });
    return () => controller.abort();
  }, [demo]);

  async function login(email: string, password: string) {
    if (busy) return;
    setPending("login");
    await openSession({ email, password });
  }

  function change(path: Path, value: unknown) {
    if (!content || busy) return;
    const key = path.join(".");
    // This function runs only from editor input and reorder event handlers.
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
      notify("error", "Fix the highlighted fields.");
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
      notify("success", "Demo saved in this tab.");
      return;
    }
    setPending("save");
    try {
      const result = await authorized(token, setToken, (access) =>
        cms.save(access, draft.id, content, etag),
      );
      setDraft(result.draft);
      setEtag(result.etag);
      setContent(result.draft.content);
      setSaved(JSON.stringify(result.draft.content));
      group.current = { key: "", time: 0 };
      setPublication(null);
      notify(
        "success",
        styleDirty ? "Draft saved. Styles stay in preview." : "Draft saved.",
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
      notify("success", "Demo preview ready.");
      return;
    }
    setPending("publish");
    try {
      const result = await authorized(token, setToken, (access) =>
        cms.publish(access, draft.id, draft.revision),
      );
      setPublication(result.version);
      notify(
        "success",
        styleDirty ? "Published. Styles stay in preview." : "Homepage published.",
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
      notify("info", "Demo reset.");
      return;
    }
    setPending("reload");
    try {
      const result = await authorized(token, setToken, (access) =>
        cms.draft(access, draft.id),
      );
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
      notify("success", "Draft reloaded.");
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
      await authOperation(async () => {
        try {
          await cms.logout(token);
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 401) throw error;
          await cms.logout("");
        }
      });
      clearSession();
      setContent(null);
      setDraft(null);
      setSaved("");
      setEtag("");
      setHistory([]);
      setFuture([]);
      setDesign(DEFAULT_DESIGN);
      setBlocked(false);
      setPublication(null);
      notify("info", "Signed out.");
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
      notify(
        "info",
        `Live version ${snapshot.data.version}.`,
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 404)
        notify("info", "No homepage published yet.");
      else
        notify(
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
    setStyleSearch(prev => ({ ...prev, image: false }));
    setSectionsOpen(false);
    if (mode === "preview") setMode("edit");
    if (path) focusField(["landing", ...path]);
    setInspectorTab("content");
  }

  function openResult({ panel, id, area }: SearchHit) {
    if (panel) {
      select(panel);
      if (id?.startsWith("style-")) {
        setInspectorTab("style");
        setStyleSearch(prev => ({
          image: id === "style-fit" || id === "style-position",
          revision: prev.revision + 1,
        }));
      }
    } else {
      setSectionsOpen(area === "rail");
      if (area === "preview") setMode("preview");
    }
    focusControl(area ? area + "-" + id : id ?? "panel-heading");
  }

  function focusField(path: Path) {
    focusControl("field-" + path.join("-"));
  }

  function focusControl(id: string) {
    requestAnimationFrame(() => {
      const input = document.getElementById(id);
      for (let node = input?.parentElement; node; node = node.parentElement) {
        if (node instanceof HTMLDetailsElement) node.open = true;
      }
      input?.focus({ preventScroll: true });
      if (input && input.matches(":disabled")) {
        input.animate([{ outline: "3px solid #ad94ff" }, { outline: "3px solid transparent" }], 1600);
      }
      input?.scrollIntoView({ block: "center" });
      if (id === "panel-heading") document.querySelector(".inspector-body")?.scrollTo(0, 0);
    });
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
    notify("info", `${label(key)} moved to position ${index + direction + 1}.`);
  }
  function toggle(key: string) {
    if (!content) return;
    const list = content.landing.layout.sections;
    if (list.includes(key) && list.length === 1) {
      notify("error", "Keep at least one visible section.");
      return;
    }
    change(
      ["landing", "layout", "sections"],
      list.includes(key) ? list.filter((k) => k !== key) : [...list, key],
    );
    notify(
      "info",
      `${label(key)} ${list.includes(key) ? "hidden" : "restored"}.`,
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
    notify(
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
    notify("info", "Private draft downloaded.");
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
      {pending && <TopLoader label={loadingLabels[pending]} />}
      {restoring ? (
        <LoadingScreen label="Checking your session…" />
      ) : !demo && !token ? (
        <div className="login-page">
          <LoginForm onLogin={login} busy={busy} resuming={!!content} />
          <StudioFooter />
        </div>
      ) : content && draft ? (
        <>
          <header className={showRail ? "studio-bar" : "studio-bar rail-hidden"}>
            <div className="studio-brand">
              <Layers size={27} />
              <strong>
                Spare<span>Lab</span>
              </strong>
            </div>
            <button
              className="icon-action desktop-menu"
              aria-label={showRail ? "Collapse sidebar" : "Expand sidebar"}
              aria-controls="section-rail"
              aria-expanded={showRail}
              onClick={() => setShowRail(!showRail)}
            >
              <PanelLeft />
            </button>
            <button
              className="icon-action mobile-menu"
              aria-label="Toggle sections"
              aria-expanded={sectionsOpen}
              onClick={() => setSectionsOpen(!sectionsOpen)}
            >
              <Menu />
            </button>
            <div className="document-title">
              <strong>Homepage</strong>
              <span className={dirty ? "unsaved" : ""} role="status">
                {pending === "save"
                  ? "Saving…"
                  : dirty
                    ? "Unsaved changes"
                    : "Draft saved"}
              </span>
            </div>
            <nav className="view-switch" aria-label="Workspace view">
              {(Object.keys(views) as View[]).map((view) => {
                const Icon = views[view];
                return (
                  <button
                    key={view} id={"toolbar-" + view}
                    className={"view-" + view}
                    aria-pressed={mode === view}
                    onClick={() => {
                      setMode(view);
                      setSectionsOpen(false);
                    }}
                  >
                    <Icon />
                    {label(view)}
                  </button>
                );
              })}
            </nav>
            <div className="history-actions">
              <AdminColors />
              <CmsThemeToggle />
              <button
                className="icon-action"
                disabled={busy || !history.length}
                onClick={undo}
                id="toolbar-undo" aria-label="Undo"
                title="Undo"
              >
                <Undo2 />
              </button>
              <button
                className="icon-action"
                disabled={busy || !future.length}
                onClick={redo}
                id="toolbar-redo" aria-label="Redo"
                title="Redo"
              >
                <Redo2 />
              </button>
            </div>
            <button
              id="toolbar-save" className="save-action"
              disabled={busy || !dirty || blocked || issues.length > 0}
              onClick={save}
            >
              {pending === "save" ? (
                <LoaderCircle aria-hidden className="busy-icon" />
              ) : (
                <Save />
              )}
              {pending === "save"
                ? "Saving…"
                : demo
                  ? "Save locally"
                  : "Save draft"}
            </button>
            <button
              className="primary"
              disabled={busy || dirty || blocked || issues.length > 0}
              id="toolbar-publish" onClick={() => setConfirm("publish")}
            >
              {pending === "publish"
                ? "Publishing…"
                : demo
                  ? "Publish preview"
                  : "Publish"}
              {pending === "publish" ? (
                <LoaderCircle aria-hidden className="busy-icon" />
              ) : (
                <ArrowUpRight />
              )}
            </button>
            {!demo && (
              <button
                className="icon-action"
                id="toolbar-logout" title="Sign out"
                aria-label="Sign out"
                disabled={busy}
                onClick={() => {
                  setSectionsOpen(false);
                  setConfirm("logout");
                }}
              >
                {pending === "logout" ? (
                  <LoaderCircle aria-hidden className="busy-icon" />
                ) : (
                  <Power />
                )}
              </button>
            )}
          </header>
          <div
            className={`studio-grid mode-${mode} ${showRail ? "" : "collapsed"} ${sectionsOpen ? "sections-open" : ""}`}
          >
            <aside
              id="section-rail"
              className="section-rail"
              ref={rail}
              aria-label="Homepage sections"
            >
              <DashboardSearch content={content} demo={demo} onSelect={openResult} />
              <div className="rail-title">
                Page sections{" "}
                <span>{content.landing.layout.sections.length}</span>
              </div>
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
                      <GripVertical size={14} />
                    </span>
                    <button
                      className="section-name"
                      onClick={() => select(key)}
                    >
                      <SectionIcon name={key} />
                      <strong>{label(key)}</strong>
                    </button>
                    <div className="section-row-actions">
                      <button
                        disabled={busy || index === 0}
                        aria-label={`Move ${key} up`}
                        onClick={() => arrange(key, -1)}
                      >
                        <ChevronUp size={15} />
                      </button>
                      <button
                        disabled={
                          busy ||
                          index === content.landing.layout.sections.length - 1
                        }
                        aria-label={`Move ${key} down`}
                        onClick={() => arrange(key, 1)}
                      >
                        <ChevronDown size={15} />
                      </button>
                      <button
                        disabled={
                          busy || content.landing.layout.sections.length === 1
                        }
                        aria-label={`Hide ${key}`}
                        onClick={() => toggle(key)}
                      >
                        <EyeOff size={15} />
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
                <p className="rail-title">Page settings</p>
                {settings.map(
                  (k) => (
                    <button
                      key={k}
                      className={panel === k ? "selected" : ""}
                      onClick={() => select(k)}
                    >
                      <SectionIcon name={k} />
                      {label(k)}
                    </button>
                  ),
                )}
              </div>
              <div className="rail-bottom">
                {!demo && (
                  <button disabled={busy} id="rail-publication" onClick={checkPublication}>
                    {pending === "publication" ? (
                      <LoaderCircle aria-hidden className="busy-icon" />
                    ) : (
                      <Globe />
                    )}
                    {pending === "publication"
                      ? "Checking publication…"
                      : "Check publication"}
                  </button>
                )}
                <button disabled={busy} id="rail-download" onClick={download}>
                  <Download />
                  Download draft
                </button>
                <button disabled={busy} id="rail-reload" onClick={() => setConfirm("reload")}>
                  {pending === "reload" ? (
                    <LoaderCircle aria-hidden className="busy-icon" />
                  ) : (
                    <History />
                  )}
                  {demo ? "Reset demo" : "Reload saved draft"}
                </button>
                {draft.savedAt && (
                  <small>Last updated <time dateTime={draft.savedAt}>
                    {new Date(draft.savedAt).toLocaleString()}
                  </time></small>
                )}
                <small
                  title={
                    demo
                      ? "Local demo"
                      : new Date(draft.savedAt).toLocaleString()
                  }
                >
                  Revision {draft.revision} ·{" "}
                  {publication !== null
                    ? "Published v" + publication
                    : demo
                      ? "Demo"
                      : backendConnection}
                </small>
              </div>
            </aside>
            <main className="inspector" aria-label="Section editor">
              <div className="section-heading">
                <div className="section-symbol">
                  <SectionIcon name={panel} />
                </div>
                <div>
                  <span>
                    {SECTION_KEYS.some((key) => key === panel)
                      ? "Page sections"
                      : "Page settings"}
                  </span>
                  <h1 id="panel-heading" tabIndex={-1}>{label(panel)}</h1>
                </div>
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
              <div className="inspector-body" key={panel + inspectorTab}>
                {panel === "design" || inspectorTab === "style" ? (
                  <>
                    {(panel === "navigation" || panel === "design") && (
                      <div className="field">
                        <label htmlFor="navigation-style">Navigation style</label>
                        <select
                          id="navigation-style"
                          disabled={busy}
                          value={content.landing.navigationStyle ?? "pill"}
                          onChange={(event) =>
                            change(["landing", "navigationStyle"], event.target.value)
                          }
                        >
                          <option value="pill">Floating pill</option>
                          <option value="bar">Full-width bar</option>
                          <option value="card">Rounded card</option>
                        </select>
                      </div>
                    )}
                    <DesignPanel
                      value={{ ...design, ...content.landing.palette }}
                      onChange={({ brand, darkBrand, sectionBackground, ...styles }) => {
                        const palette = { brand, darkBrand, sectionBackground };
                        const current = content.landing.palette ?? DEFAULT_DESIGN;
                        if (brand !== current.brand || darkBrand !== current.darkBrand ||
                            sectionBackground !== current.sectionBackground)
                          change(["landing", "palette"], palette);
                        setDesign({ ...DEFAULT_DESIGN, ...styles });
                      }}
                    />
                    <StyleControls
                      key={panel + styleSearch.revision}
                      initialImage={panel === "products" && styleSearch.image}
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
                    {(panel === "site" || panel === "navigation") && (
                      <div className="object-fields">
                        <FieldGroup
                          value={content.landing.logoUrl ?? ""}
                          path={["landing", "logoUrl"]}
                          issues={issues}
                          onChange={change}
                          disabled={busy}
                        />
                        {content.landing.logoUrl && (
                          <div className="field wide">
                            <label htmlFor="logo-height">Logo height ({content.landing.logoHeight ?? 40} px)</label>
                            <input id="logo-height" type="range" min={20} max={48}
                              disabled={busy} value={content.landing.logoHeight ?? 40}
                              onChange={(event) => change(["landing", "logoHeight"], event.target.valueAsNumber)} />
                          </div>
                        )}
                      </div>
                    )}
                    {panel === "hero" && (
                      <VehiclePicker
                        value={content.landing.vehicleModel}
                        disabled={busy}
                        onChange={(id) => change(["landing", "vehicleModel"], id)}
                      />
                    )}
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
                          focusField(segments);
                        }}
                      >
                        {issue.path}: {issue.message}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </main>
            {mode !== "edit" && (
              <section className="canvas-panel" aria-label="Draft preview">
                <div className="device-controls">
                  <select
                    id="preview-device" aria-label="Device preview"
                    value={device}
                    onChange={(e) => preset(e.target.value)}
                  >
                    <option value="mobile">Mobile · 390</option>
                    <option value="tablet">Tablet · 768</option>
                    <option value="desktop">Desktop · 1440</option>
                    <option value="custom">Custom</option>
                  </select>
                  <input
                    id="preview-width" aria-label="Preview width"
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
                    id="preview-height" aria-label="Preview height"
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
                    id="preview-rotate" title="Rotate preview"
                    onClick={() => {
                      setWidth(height);
                      setHeight(width);
                      setDevice("custom");
                    }}
                  >
                    <RotateCw size={16} />
                  </button>
                  <button
                    id="preview-theme" aria-label="Toggle preview theme"
                    aria-pressed={dark}
                    onClick={() => setDark(!dark)}
                  >
                    {dark ? <Sun size={16} /> : <Moon size={16} />}
                  </button>
                </div>
                <div className="canvas-scroll">
                  <PreviewFrame
                    landing={content.landing}
                    width={width}
                    height={height}
                    busy={busy}
                    edit={mode === "split"}
                    selected={panel}
                    onSelect={select}
                    onTheme={() => setDark((value) => !value)}
                    dark={dark}
                    design={design}
                  />
                </div>
                {styleDirty && (
                  <p className="canvas-footnote">
                    Typography, spacing and section overrides are preview only.
                  </p>
                )}
              </section>
            )}
          </div>
          <StudioFooter />
        </>
      ) : (
        <LoadingScreen label="Loading your private homepage…" />
      )}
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

function StudioFooter() {
  return (
    <footer className="studio-footer">
      &copy; {new Date().getFullYear()} &middot; Designed and maintained by{" "}
      <strong>Sparelab Technologies Pvt. Ltd. IT Team</strong>
    </footer>
  );
}
