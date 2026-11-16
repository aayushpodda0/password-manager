"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import EditorSheet from "@/components/EditorSheet";
import LockGate from "@/components/LockGate";
import LoginCard from "@/components/LoginCard";
import { CATEGORIES, blankLogin } from "@/lib/categories";
import { createVault, eraseVault, hasVault, unlockVault, writeEntries } from "@/lib/vault";

export default function HarborApp() {
  const [status, setStatus] = useState("loading");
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

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 2200);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") setEditor(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries
      .filter((entry) => filter === "all" || entry.category === filter)
      .filter((entry) => {
        if (!needle) return true;
        return [entry.site, entry.username, entry.link, entry.category]
          .join(" ")
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [entries, filter, query]);

  async function setup(password) {
    setBusy(true);
    setError("");
    await new Promise((resolve) => setTimeout(resolve, 40));
    try {
      const key = await createVault(password);
      setCryptoKey(key);
      setEntries([]);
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
      setStatus("open");
    } catch (unlockError) {
      setError(unlockError.message || "Harbor could not be unlocked.");
    } finally {
      setBusy(false);
    }
  }

  function lock() {
    setCryptoKey(null);
    setEntries([]);
    setEditor(null);
    setRevealed({});
    setStatus("locked");
    setQuery("");
    setFilter("all");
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
      <div className="grid min-h-screen place-items-center">
        <p className="font-display text-4xl text-[#1a1714]">Harbor</p>
      </div>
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
          <p className="font-display text-4xl text-[#1a1714]">Harbor</p>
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
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search Facebook, email, work..."
            className="w-full rounded-full border border-[#e0d3c4] bg-[#fffaf3] px-5 py-3 text-[#1a1714] outline-none focus:border-[#b8432f]"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEditorMode("create");
                setEditor(blankLogin());
              }}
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

        {visible.length === 0 ? (
          <div className="mt-8 rounded-[28px] border border-dashed border-[#d3c3b0] bg-[#fffaf3]/70 px-6 py-16 text-center">
            <h2 className="font-display text-4xl text-[#1a1714]">
              {entries.length === 0 ? "Your shelf is empty" : "Nothing matches"}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#6b625a]">
              {entries.length === 0
                ? "Add a login and pin a photo — a Facebook logo, an app icon, or a screenshot — so you can spot it later."
                : "Try another name, or switch the shelf filter."}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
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
        <p className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#1a1714] px-4 py-2 text-sm text-[#f6efe6] shadow-lg">
          {notice}
        </p>
      )}
    </div>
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
