"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import EditorSheet from "@/components/EditorSheet";
import LockGate from "@/components/LockGate";
import LoginCard from "@/components/LoginCard";
import { CATEGORIES, blankLogin } from "@/lib/categories";
import { strengthOf } from "@/lib/password";
import { createVault, eraseVault, hasVault, unlockVault, writeEntries } from "@/lib/vault";

const OLD_PASSWORD_DAYS = 365;

export default function HarbourApp() {
  const [status, setStatus] = useState("loading");
  const [healthAsOf, setHealthAsOf] = useState(0);
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const view =
    !ready ? "loading" : status === "loading" ? (hasVault() ? "locked" : "setup") : status;
  const [cryptoKey, setCryptoKey] = useState(null);
  const [entries, setEntries] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editor, setEditor] = useState(null);
  const [editorMode, setEditorMode] = useState("create");
  const [revealed, setRevealed] = useState({});
  const [copied, setCopied] = useState("");
  const [pendingDelete, setPendingDelete] = useState("");
  const [notice, setNotice] = useState("");
  const [healthFilter, setHealthFilter] = useState("all");
  const searchRef = useRef(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 2200);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape" && editor) {
        event.preventDefault();
        setEditor(null);
        return;
      }

      if (
        editor ||
        status !== "open" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.target instanceof HTMLElement &&
          (event.target.isContentEditable ||
            event.target.matches("input, textarea, select"))
      ) {
        return;
      }

      if (event.key === "/") {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key.toLowerCase() === "n" && !editor) {
        event.preventDefault();
        setEditorMode("create");
        setEditor(blankLogin());
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editor, status]);

  const health = useMemo(() => {
    const reusedIds = new Set();
    const passwords = new Map();
    entries.forEach((entry) => {
      if (!entry.password) return;
      const matchingIds = passwords.get(entry.password) || [];
      matchingIds.push(entry.id);
      passwords.set(entry.password, matchingIds);
    });

    passwords.forEach((ids) => {
      if (ids.length > 1) ids.forEach((id) => reusedIds.add(id));
    });

    const weakIds = new Set(
      entries
        .filter((entry) => strengthOf(entry.password).label === "Weak")
        .map((entry) => entry.id)
    );
    const oldIds = new Set(
      entries
        .filter((entry) => {
          const lastChanged = entry.updatedAt || entry.createdAt;
          return (
            lastChanged &&
            healthAsOf - lastChanged >= OLD_PASSWORD_DAYS * 24 * 60 * 60 * 1000
          );
        })
        .map((entry) => entry.id)
    );

    return { weakIds, reusedIds, oldIds };
  }, [entries, healthAsOf]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries
      .filter((entry) => filter === "all" || entry.category === filter)
      .filter((entry) => {
        if (healthFilter === "weak") return health.weakIds.has(entry.id);
        if (healthFilter === "reused") return health.reusedIds.has(entry.id);
        if (healthFilter === "old") return health.oldIds.has(entry.id);
        return true;
      })
      .filter((entry) => {
        if (!needle) return true;
        return [entry.site, entry.username, entry.link, entry.category]
          .join(" ")
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [entries, filter, health, healthFilter, query]);

  async function setup(password) {
    setBusy(true);
    setError("");
    await new Promise((resolve) => setTimeout(resolve, 40));
    try {
      const key = await createVault(password);
      setCryptoKey(key);
      setEntries([]);
      setHealthAsOf(Date.now());
      setStatus("open");
    } catch (setupError) {
      setError(setupError.message || "The shelf could not be created.");
    } finally {
      setBusy(false);
    }
  }

  async function unlock(password) {
    setBusy(true);
    setError("");
    await new Promise((resolve) => setTimeout(resolve, 40));
    try {
      const result = await unlockVault(password);
      setCryptoKey(result.key);
      setEntries(result.entries);
      setHealthAsOf(Date.now());
      setStatus("open");
    } catch (unlockError) {
      setError(unlockError.message || "Harbour could not be unlocked.");
    } finally {
      setBusy(false);
    }
  }

  function lock() {
    setCryptoKey(null);
    setEntries([]);
    setHealthAsOf(0);
    setEditor(null);
    setRevealed({});
    setStatus("locked");
    setQuery("");
    setFilter("all");
    setHealthFilter("all");
  }

  function wipe() {
    eraseVault();
    setCryptoKey(null);
    setEntries([]);
    setError("");
    setStatus("setup");
  }

  async function commit(next, successNote) {
    try {
      await writeEntries(cryptoKey, next);
      setEntries(next);
      setNotice(successNote);
      return true;
    } catch (saveError) {
      setNotice(saveError.message);
      return false;
    }
  }

  async function saveLogin(draft) {
    const site = draft.site.trim();
    if (!site || !draft.password) {
      setNotice("Add a name and a password.");
      return;
    }

    const nextEntry = {
      ...draft,
      site,
      username: draft.username.trim(),
      link: draft.link.trim(),
      updatedAt: Date.now(),
    };
    const exists = entries.some((entry) => entry.id === nextEntry.id);
    const next = exists
      ? entries.map((entry) => (entry.id === nextEntry.id ? nextEntry : entry))
      : [nextEntry, ...entries];
    const saved = await commit(next, exists ? "Changes saved" : "Login added");
    if (saved) setEditor(null);
  }

  async function copyValue(id, field, value) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(`${id}:${field}`);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setNotice("Copy was blocked by the browser.");
    }
  }

  if (view === "loading") {
    return (
      <main
        className="mx-auto grid min-h-screen max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[220px_1fr] lg:px-8"
        aria-busy="true"
        aria-label="Loading Harbour"
      >
        <div className="space-y-5" aria-hidden="true">
          <div className="skeleton-shimmer h-10 w-40 rounded-full" />
          <div className="skeleton-shimmer h-4 w-28 rounded-full" />
          <div className="space-y-2 pt-4">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="skeleton-shimmer h-10 rounded-full" />
            ))}
          </div>
        </div>
        <div className="space-y-5" aria-hidden="true">
          <div className="skeleton-shimmer h-12 rounded-full" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="skeleton-shimmer h-64 rounded-[24px]"
              />
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (view !== "open") {
    return (
      <LockGate
        mode={view}
        busy={busy}
        error={error}
        onSetup={setup}
        onUnlock={unlock}
        onErase={wipe}
      />
    );
  }

  return (
    <div className="mx-auto grid min-h-screen max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[220px_1fr] lg:px-8 lg:py-10">
      <aside className="flex flex-col gap-6 lg:sticky lg:top-8 lg:h-[calc(100vh-4rem)]">
        <div>
          <p className="font-display text-4xl text-[#1a1714]">Harbour</p>
          <p className="mt-2 text-sm leading-6 text-[#6b625a]">
            {entries.length} saved {entries.length === 1 ? "login" : "logins"}
          </p>
        </div>
        <nav className="flex gap-2 overflow-x-auto lg:flex-col" aria-label="Shelves">
          <FilterButton active={filter === "all"} onClick={() => setFilter("all")}>
            All
          </FilterButton>
          {CATEGORIES.map((category) => (
            <FilterButton
              key={category.id}
              active={filter === category.id}
              onClick={() => setFilter(category.id)}
            >
              {category.label}
            </FilterButton>
          ))}
        </nav>
        <button
          type="button"
          onClick={lock}
          className="mt-auto hidden rounded-full border border-[#e0d3c4] px-4 py-2 text-sm font-semibold text-[#3c342e] lg:inline-flex"
        >
          Lock
        </button>
      </aside>

      <main>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor="search">
            Search logins
          </label>
          <input
            id="search"
            ref={searchRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search logins..."
            aria-label="Search saved logins"
            aria-keyshortcuts="/"
            aria-describedby="keyboard-shortcuts"
            className="w-full rounded-full border border-[#e0d3c4] bg-[#fffaf3] px-5 py-3 text-[#1a1714] outline-none focus:border-[#b8432f]"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEditorMode("create");
                setEditor(blankLogin());
              }}
              aria-keyshortcuts="N"
              aria-describedby="keyboard-shortcuts"
              className="rounded-full bg-[#1a1714] px-5 py-3 text-sm font-semibold text-[#f6efe6]"
            >
              Add login
            </button>
            <button
              type="button"
              onClick={lock}
              className="rounded-full border border-[#e0d3c4] px-4 py-3 text-sm font-semibold lg:hidden"
            >
              Lock
            </button>
          </div>
        </div>

        <p className="sr-only" id="keyboard-shortcuts">
          Keyboard shortcuts: slash focuses search, N adds a login, and Escape
          closes the editor.
        </p>

        <section className="mt-6" aria-labelledby="health-title">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-[#6b625a] uppercase">
                Quiet check-in
              </p>
              <h2 id="health-title" className="font-display mt-1 text-2xl text-[#1a1714]">
                Password health
              </h2>
            </div>
            <p className="text-xs text-[#5e564e]">
              Old = unchanged for 365+ days
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <HealthStat
              label="Weak"
              count={health.weakIds.size}
              active={healthFilter === "weak"}
              onClick={() => setHealthFilter(healthFilter === "weak" ? "all" : "weak")}
            />
            <HealthStat
              label="Reused"
              count={health.reusedIds.size}
              active={healthFilter === "reused"}
              onClick={() => setHealthFilter(healthFilter === "reused" ? "all" : "reused")}
            />
            <HealthStat
              label="1 year+"
              count={health.oldIds.size}
              active={healthFilter === "old"}
              onClick={() => setHealthFilter(healthFilter === "old" ? "all" : "old")}
            />
          </div>
          <p className="sr-only" aria-live="polite">
            Password health counts are checked in this browser. No password data
            is sent to a server.
          </p>
        </section>

        {visible.length === 0 ? (
          <div className="mt-6 rounded-[28px] border border-dashed border-[#d3c3b0] bg-[#fffaf3]/80 px-5 py-10 text-center sm:px-8 sm:py-14">
            {entries.length === 0 ? (
              <>
                <EmptyShelfIllustration />
                <h2 className="font-display mt-5 text-3xl text-[#1a1714] sm:text-4xl">
                  Your shelf starts here
                </h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#5e564e]">
                  Keep your logins together, encrypted in this browser, and easy
                  to recognise at a glance.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditorMode("create");
                    setEditor(blankLogin());
                  }}
                  className="mt-6 rounded-full bg-[#1a1714] px-6 py-3 text-sm font-semibold text-[#f6efe6] transition hover:bg-[#3a312b]"
                  aria-keyshortcuts="N"
                >
                  Add your first login
                </button>
              </>
            ) : (
              <>
                <h2 className="font-display text-3xl text-[#1a1714] sm:text-4xl">
                  Nothing matches
                </h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#5e564e]">
                  Try another search, clear the health check, or switch the
                  shelf filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                    setHealthFilter("all");
                  }}
                  className="mt-5 rounded-full border border-[#bca895] px-5 py-2.5 text-sm font-semibold text-[#3c342e]"
                >
                  Clear filters
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((entry) => (
              <LoginCard
                key={entry.id}
                entry={entry}
                revealed={Boolean(revealed[entry.id])}
                copied={copied === `${entry.id}:username` ? "username" : copied === `${entry.id}:password` ? "password" : ""}
                pendingDelete={pendingDelete === entry.id}
                onToggle={() =>
                  setRevealed((current) => ({
                    ...current,
                    [entry.id]: !current[entry.id],
                  }))
                }
                onCopy={(field, value) => copyValue(entry.id, field, value)}
                onEdit={() => {
                  setEditorMode("edit");
                  setEditor(entry);
                }}
                onAskDelete={() => setPendingDelete(entry.id)}
                onCancelDelete={() => setPendingDelete("")}
                onConfirmDelete={() => {
                  setPendingDelete("");
                  commit(
                    entries.filter((item) => item.id !== entry.id),
                    "Login removed"
                  );
                }}
              />
            ))}
          </div>
        )}
      </main>

      {editor && (
        <EditorSheet
          draft={editor}
          mode={editorMode}
          onChange={setEditor}
          onClose={() => setEditor(null)}
          onSave={saveLogin}
        />
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="animate-toast fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full bg-[#1a1714] px-4 py-3 text-sm text-[#f6efe6] shadow-xl"
        >
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#2f5d50] text-xs font-bold text-white" aria-hidden="true">
            ✓
          </span>
          <span>{notice}</span>
        </div>
      )}
    </div>
  );
}

function HealthStat({ label, count, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={`${label} passwords: ${count}. ${active ? "Clear" : "Filter"} health check`}
      className={`min-w-0 rounded-2xl border px-3 py-3 text-left transition sm:px-4 ${
        active
          ? "border-[#8b3c27] bg-[#f3e3d6]"
          : "border-[#e4d8c8] bg-[#fffaf3] hover:border-[#bca895]"
      }`}
    >
      <span className="block text-lg font-semibold leading-none text-[#1a1714] sm:text-xl">
        {count}
      </span>
      <span className="mt-1 block truncate text-xs font-medium text-[#51483f]">
        {label}
      </span>
    </button>
  );
}

function EmptyShelfIllustration() {
  return (
    <svg
      viewBox="0 0 180 120"
      className="mx-auto h-28 w-40 text-[#2f5d50]"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M25 92h130" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M37 88V36a8 8 0 0 1 8-8h90a8 8 0 0 1 8 8v52" fill="#f3eadf" stroke="#1a1714" strokeWidth="3" />
      <path d="M48 53h73M48 68h55" stroke="#bca895" strokeWidth="4" strokeLinecap="round" />
      <rect x="68" y="72" width="47" height="31" rx="8" fill="#b8432f" stroke="#1a1714" strokeWidth="3" />
      <path d="M81 72v-8a10 10 0 0 1 20 0v8" stroke="#1a1714" strokeWidth="3" />
      <circle cx="91.5" cy="86" r="3" fill="#fffaf3" />
      <path d="M145 23c0 8-9 13-9 13s-9-5-9-13a9 9 0 1 1 18 0Z" fill="#b8432f" />
      <circle cx="136" cy="23" r="2" fill="#fffaf3" />
    </svg>
  );
}

function FilterButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-left text-sm font-semibold whitespace-nowrap ${
        active ? "bg-[#1a1714] text-[#f6efe6]" : "text-[#5e564e] hover:bg-[#f3eadf]"
      }`}
    >
      {children}
    </button>
  );
}
