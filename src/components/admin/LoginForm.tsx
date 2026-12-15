"use client";
import { useState } from "react";
export default function LoginForm({
  onLogin,
  busy,
  resuming,
}: {
  onLogin: (email: string, password: string) => Promise<void>;
  busy: boolean;
  resuming: boolean;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <div className="login-layout">
      <section className="login-story">
        <span className="eyebrow">SPARELAB CONTENT STUDIO</span>
        <h1>
          Your editing dashboard.
          <br />
          <em>Ready when you are.</em>
        </h1>
        <p>
          Choose a section, edit its content, review the preview, and publish
          when ready.
        </p>
        <div className="login-art">
          <div className="mini-browser">
            <span>● ● ●</span>
            <div className="mini-layout">
              <i />
              <i />
              <i />
            </div>
            <p>Everything your vehicle needs.</p>
          </div>
          <div className="floating-badge">✓ Your live site stays protected</div>
        </div>
        <small>One dashboard. Your content, in control.</small>
      </section>
      <section className="login-card">
        <span className="label-pill">ADMIN ACCESS</span>
        <h2>{resuming ? "Welcome back" : "Welcome to your workspace"}</h2>
        <p>
          {resuming
            ? "Sign in to recover the local edits kept in this tab."
            : "Sign in with your designated administrator account."}
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const secret = password;
            setPassword("");
            await onLogin(email, secret);
          }}
        >
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            maxLength={254}
            autoComplete="username"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={busy}
          />
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            maxLength={256}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={busy}
          />
          <button className="primary" disabled={busy}>
            {busy ? "Opening workspace…" : "Sign in to workspace"}{" "}
            <span>→</span>
          </button>
        </form>
        <div className="login-note">
          ◈ Your session stays in this tab. Reloading requires sign-in.
        </div>
      </section>
    </div>
  );
}
