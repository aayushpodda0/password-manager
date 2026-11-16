"use client";

import { useState } from "react";

export default function LockGate({ mode, busy, error, onSetup, onUnlock, onErase }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState("");
  const [eraseArmed, setEraseArmed] = useState(false);
  const isSetup = mode === "setup";

  function submit(event) {
    event.preventDefault();
    setLocalError("");

    if (password.length < 8) {
      setLocalError("Use at least 8 characters.");
      return;
    }

    if (isSetup && password !== confirm) {
      setLocalError("Those two passwords do not match.");
      return;
    }

    if (isSetup) onSetup(password);
    else onUnlock(password);
  }

  const message = localError || error;

  return (
    <div className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-5 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
      <section>
        <p className="text-xs font-semibold tracking-[0.22em] text-[#8a5a44] uppercase">
          Personal vault
        </p>
        <h1 className="font-display mt-4 max-w-xl text-5xl leading-[0.95] text-[#1a1714] sm:text-7xl">
          A shelf for every login.
        </h1>
        <p className="mt-6 max-w-md text-lg leading-8 text-[#5e564e]">
          Save the passwords you use for social apps, work, and everything else.
          Pin a photo to each one so you can recognize it at a glance.
        </p>
      </section>

      <form
        onSubmit={submit}
        className="rounded-[28px] border border-[#e4d8c8] bg-[#fffaf3] p-6 shadow-[0_24px_60px_rgba(70,42,24,0.08)] sm:p-8"
      >
        <h2 className="font-display text-3xl text-[#1a1714]">
          {isSetup ? "Create your master password" : "Unlock Harbor"}
        </h2>
        <p className="mt-3 text-sm leading-6 text-[#6b625a]">
          {isSetup
            ? "Harbor encrypts your logins in this browser. The master password is never saved. If you forget it, the shelf cannot be opened."
            : "Your logins stay on this device. Enter the master password to open the shelf."}
        </p>

        <label className="mt-6 block text-sm font-medium text-[#3c342e]" htmlFor="master">
          Master password
        </label>
        <input
          id="master"
          type="password"
          autoComplete={isSetup ? "new-password" : "current-password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 w-full rounded-2xl border border-[#e0d3c4] bg-white px-4 py-3 text-[#1a1714] outline-none focus:border-[#b8432f]"
        />

        {isSetup && (
          <>
            <label className="mt-4 block text-sm font-medium text-[#3c342e]" htmlFor="confirm">
              Confirm master password
            </label>
            <input
              id="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              className="mt-2 w-full rounded-2xl border border-[#e0d3c4] bg-white px-4 py-3 text-[#1a1714] outline-none focus:border-[#b8432f]"
            />
          </>
        )}

        {message && (
          <p className="mt-4 text-sm text-[#9a3412]" role="alert">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-full bg-[#1a1714] px-5 py-3 text-sm font-semibold text-[#f6efe6] transition hover:bg-[#3a312b] disabled:opacity-60"
        >
          {busy ? "Working..." : isSetup ? "Create shelf" : "Unlock"}
        </button>

        {!isSetup && (
          <div className="mt-6 border-t border-[#efe4d6] pt-5">
            {eraseArmed ? (
              <div>
                <p className="text-sm leading-6 text-[#6b625a]">
                  This deletes every saved login in this browser. It cannot be undone.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={onErase}
                    className="rounded-full bg-[#b8432f] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Erase vault
                  </button>
                  <button
                    type="button"
                    onClick={() => setEraseArmed(false)}
                    className="rounded-full px-4 py-2 text-sm font-semibold text-[#5e564e]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEraseArmed(true)}
                className="text-sm text-[#8a5a44] underline-offset-4 hover:underline"
              >
                Erase vault on this browser
              </button>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
