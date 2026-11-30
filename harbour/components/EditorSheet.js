"use client";

import { useState } from "react";
import { CATEGORIES } from "@/lib/categories";
import { compressImage } from "@/lib/image";
import { generatePassword, strengthOf } from "@/lib/password";

export default function EditorSheet({ draft, mode, onChange, onClose, onSave }) {
  const [imageError, setImageError] = useState("");
  const [reading, setReading] = useState(false);
  const [showPassword, setShowPassword] = useState(true);
  const strength = strengthOf(draft.password);
  const creating = mode === "create";

  async function attachPhoto(file) {
    if (!file) return;
    setImageError("");
    setReading(true);
    try {
      const image = await compressImage(file);
      onChange({ ...draft, image });
    } catch (error) {
      setImageError(error.message);
    } finally {
      setReading(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    onSave(draft);
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-[#1a1714]/45 p-3 sm:items-center">
      <form
        onSubmit={submit}
        className="animate-entrance max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[28px] bg-[#fffaf3] p-5 shadow-2xl sm:p-7"
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-[#8a5a44] uppercase">
              {creating ? "New login" : "Edit login"}
            </p>
            <h2 id="editor-title" className="font-display mt-1 text-4xl text-[#1a1714]">
              {draft.site.trim() || "Untitled"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login editor"
            className="rounded-full px-3 py-1 text-sm font-semibold text-[#6b625a]"
          >
            Close
          </button>
        </div>

        <label
          className="mt-5 flex min-h-40 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[22px] border border-dashed border-[#d3c3b0] bg-[#f6efe6]"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            attachPhoto(event.dataTransfer.files?.[0]);
          }}
        >
          {draft.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={draft.image} alt="" className="h-44 w-full object-cover" />
          ) : (
            <span className="px-6 text-center text-sm leading-6 text-[#6b625a]">
              {reading
                ? "Reading photo..."
                : "Drop a reference photo, or click to choose one. A logo or screenshot works well."}
            </span>
          )}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Choose a reference photo"
            onChange={(event) => {
              attachPhoto(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        {draft.image && (
          <button
            type="button"
            onClick={() => onChange({ ...draft, image: "" })}
            className="mt-2 text-sm font-semibold text-[#9a3412]"
          >
            Remove photo
          </button>
        )}
        {imageError && (
          <p className="mt-2 text-sm text-[#9a3412]" role="alert">
            {imageError}
          </p>
        )}

        <Field label="Name" htmlFor="site">
          <input
            id="site"
            autoFocus
            value={draft.site}
            onChange={(event) => onChange({ ...draft, site: event.target.value })}
            placeholder="Facebook"
            className={inputClass}
            required
          />
        </Field>

        <Field label="Username or email" htmlFor="username">
          <input
            id="username"
            value={draft.username}
            onChange={(event) => onChange({ ...draft, username: event.target.value })}
            placeholder="you@email.com"
            autoComplete="off"
            className={inputClass}
          />
        </Field>

        <Field label="Password" htmlFor="secret">
          <div className="flex gap-2">
            <input
              id="secret"
              type={showPassword ? "text" : "password"}
              value={draft.password}
              onChange={(event) => onChange({ ...draft, password: event.target.value })}
              autoComplete="new-password"
              className={`${inputClass} font-mono`}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="rounded-2xl border border-[#e0d3c4] px-3 text-sm font-semibold"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className="flex gap-1"
                role="meter"
                aria-label={`Password strength: ${strength.label}`}
                aria-valuemin={0}
                aria-valuemax={5}
                aria-valuenow={strength.score}
              >
                {[0, 1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    className={`h-1.5 w-5 rounded-full ${barColor(strength.score, bar)}`}
                    aria-hidden="true"
                  />
                ))}
              </span>
              <span className="text-xs font-medium text-[#51483f]">
                {strength.label}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onChange({ ...draft, password: generatePassword() });
                setShowPassword(true);
              }}
              className="text-sm font-semibold text-[#2f5d50]"
            >
              Suggest one
            </button>
          </div>
        </Field>

        <fieldset className="mt-4">
          <legend className="text-sm font-medium text-[#3c342e]">Shelf</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORIES.map((category) => {
              const active = draft.category === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => onChange({ ...draft, category: category.id })}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                    active
                      ? "bg-[#1a1714] text-[#f6efe6]"
                      : "bg-[#f3eadf] text-[#5e564e]"
                  }`}
                  aria-pressed={active}
                >
                  {category.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <Field label="Site link, optional" htmlFor="link">
          <input
            id="link"
            value={draft.link}
            onChange={(event) => onChange({ ...draft, link: event.target.value })}
            placeholder="facebook.com"
            className={inputClass}
          />
        </Field>

        <button
          type="submit"
          className="mt-6 w-full rounded-full bg-[#b8432f] px-5 py-3 text-sm font-semibold text-white"
        >
          {creating ? "Add to shelf" : "Save changes"}
        </button>
      </form>
    </div>
  );
}

function barColor(score, index) {
  if (index >= score) return "bg-[#e7ddd0]";
  if (score <= 2) return "bg-[#b8432f]";
  if (score <= 3) return "bg-[#a16207]";
  return "bg-[#2f5d50]";
}

const inputClass =
  "w-full rounded-2xl border border-[#e0d3c4] bg-white px-4 py-3 text-[#1a1714] outline-none focus:border-[#b8432f]";

function Field({ label, htmlFor, children }) {
  return (
    <label className="mt-4 block" htmlFor={htmlFor}>
      <span className="text-sm font-medium text-[#3c342e]">{label}</span>
      <div className="mt-2">{children}</div>
    </label>
  );
}
