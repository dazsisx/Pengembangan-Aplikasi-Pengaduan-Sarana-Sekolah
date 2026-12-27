"use client";
import { useActionState, useState } from "react";
import { login } from "./actions";
import type { Role } from "./session";
export function LoginForm({ role }: { role: Role }) {
  const admin = role === "admin";
  const [visible, toggle] = useState(false);
  const [id, setId] = useState("");
  const [error, submit, pending] = useActionState(login.bind(null, role), "");
  return (
    <form className="authCard" action={submit}>
      <div>
        <h2>Masuk {role}</h2>
        <p>
          {admin
            ? "Gunakan akun admin sekolah."
            : "Gunakan akun yang diberikan admin sekolah."}
        </p>
      </div>
      <label>
        {admin ? "Username" : "NIS"}
        <input
          name="login"
          value={id}
          onChange={(e) => setId(e.target.value)}
          autoComplete="username"
          inputMode={admin ? "text" : "numeric"}
          required
        />
      </label>
      <div>
        <label htmlFor="password">Kata sandi</label>
        <div className="passwordRow">
          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            aria-pressed={visible}
            onClick={() => toggle(!visible)}
          >
            {visible ? "Sembunyikan" : "Lihat"}
          </button>
        </div>
      </div>
      {error && <div role="alert">{error}</div>}
      <button type="submit" disabled={pending}>
        {pending ? "Memeriksa…" : "Masuk"}
      </button>
      <small>
        {admin
          ? "Lupa kata sandi? Hubungi pengelola sistem sekolah."
          : "Belum punya akun atau lupa kata sandi? Hubungi admin sekolah."}
      </small>
    </form>
  );
}
