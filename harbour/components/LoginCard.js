"use client";

import { categoryLabel, tileColor } from "@/lib/categories";

export default function LoginCard({
  entry,
  revealed,
  copied,
  pendingDelete,
  onToggle,
  onCopy,
  onEdit,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}) {
  const initial = (entry.site || "?").trim().charAt(0).toUpperCase();

  return (
    <article className="overflow-hidden rounded-[24px] border border-[#e4d8c8] bg-[#fffaf3] shadow-[0_16px_40px_rgba(70,42,24,0.05)]">
      <div className="relative aspect-[16/10] bg-[#efe4d6]">
        {entry.image ? (
          // User photos are local data URLs, so a plain image element is the right fit.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={entry.image}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="flex h-full items-center justify-center text-5xl font-semibold text-white"
            style={{ backgroundColor: tileColor(entry.site) }}
          >
            {initial}
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-[#fffaf3]/90 px-3 py-1 text-xs font-semibold tracking-wide text-[#5e564e] uppercase">
          {categoryLabel(entry.category)}
        </span>
      </div>

      <div className="p-4">
        <h3 className="font-display text-2xl leading-none text-[#1a1714]">
          {entry.site}
        </h3>
        {entry.link && (
          <p className="mt-1 truncate text-xs text-[#6b625a]">{entry.link}</p>
        )}

        <Field
          label="Username"
          site={entry.site}
          value={entry.username || "No username"}
          muted={!entry.username}
          copied={copied === "username"}
          onCopy={() => onCopy("username", entry.username)}
          canCopy={Boolean(entry.username)}
        />
        <Field
          label="Password"
          site={entry.site}
          value={revealed ? entry.password : "•".repeat(Math.min(entry.password.length, 12))}
          mono
          copied={copied === "password"}
          onCopy={() => onCopy("password", entry.password)}
          canCopy
          extra={
            <button
              type="button"
              onClick={onToggle}
              aria-label={`${revealed ? "Hide" : "Show"} password for ${entry.site}`}
              aria-pressed={revealed}
              className="text-xs font-semibold text-[#8a5a44]"
            >
              {revealed ? "Hide" : "Show"}
            </button>
          }
        />

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="rounded-full border border-[#e0d3c4] px-3 py-1.5 text-sm font-semibold text-[#3c342e]"
          >
            Edit
          </button>
          {pendingDelete ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onConfirmDelete}
                className="rounded-full bg-[#b8432f] px-3 py-1.5 text-sm font-semibold text-white"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={onCancelDelete}
                className="px-2 text-sm text-[#6b625a]"
              >
                Keep
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onAskDelete}
              className="rounded-full px-3 py-1.5 text-sm font-semibold text-[#9a3412]"
            >
              Remove
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function Field({ label, site, value, mono, muted, copied, onCopy, canCopy, extra }) {
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-[#6b625a] uppercase">
          {label}
        </p>
        {extra}
      </div>
      <div className="mt-1 flex items-center gap-2">
        <p
          className={`min-w-0 flex-1 truncate text-sm ${
            mono ? "font-mono tracking-wide" : ""
          } ${muted ? "text-[#6b625a]" : "text-[#1a1714]"}`}
        >
          {value}
        </p>
        {canCopy && (
          <button
            type="button"
            onClick={onCopy}
            aria-label={`Copy ${label.toLowerCase()} for ${site}`}
            className="shrink-0 text-xs font-semibold text-[#2f5d50]"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
    </div>
  );
}
