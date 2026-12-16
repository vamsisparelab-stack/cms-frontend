"use client";

import { CmsThemeToggle } from "./CmsTheme";
import { Button, CircularProgress, Paper, TextField } from "@mui/material";

export default function LoginForm({
  onLogin, busy, resuming,
}: {
  onLogin: (email: string, password: string) => Promise<void>;
  busy: boolean;
  resuming: boolean;
}) {
  return (
    <main className="sign-in">
      <Paper component="form" elevation={0} aria-busy={busy}
        sx={{ width: "100%", maxWidth: 410, p: { xs: 3, sm: 5 }, display: "grid",
          gap: 3, borderRadius: 4, border: "1px solid var(--card-border, #e7e3f4)",
          boxShadow: "0 18px 60px #35235b12" }}
        onSubmit={(event) => {
          event.preventDefault();
          if (busy) return;
          const form = event.currentTarget;
          const data = new FormData(form);
          form.querySelector<HTMLInputElement>("input[type=password]")!.value = "";
          void onLogin(String(data.get("email")).trim(), String(data.get("password")));
        }}>
        <div className="sign-in-heading">
          <h1>{resuming ? "Sign in to resume" : "Sign in"}</h1>
          <CmsThemeToggle />
        </div>
        <TextField label="Email" name="email" type="email" autoComplete="username"
          required disabled={busy} color="secondary" slotProps={{ htmlInput: { maxLength: 254 } }} />
        <TextField label="Password" name="password" type="password" autoComplete="current-password"
          required disabled={busy} color="secondary" slotProps={{ htmlInput: { maxLength: 256 } }} />
        <Button type="submit" variant="contained" disabled={busy} disableElevation
          sx={{ py: 1.5, textTransform: "none", fontWeight: 600, borderRadius: 2,
            bgcolor: "#6938ce", "&&:hover:not(:disabled)": { bgcolor: "#5426b1" } }}>
          {busy ? <CircularProgress size={24} color="inherit" aria-label="Signing in" /> : "Sign in"}
        </Button>
      </Paper>
    </main>
  );
}
