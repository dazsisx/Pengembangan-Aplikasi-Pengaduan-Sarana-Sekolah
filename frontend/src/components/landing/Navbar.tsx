"use client";
import { useState, useRef } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Brand } from "../ui/Brand";
export function Header() {
  const [open, set] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  return (
    <header
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          set(false);
          menu.current?.focus();
        }
      }}
    >
      <div className="wrap bar">
        <Brand />
        <button
          className="menu"
          ref={menu}
          aria-label="Menu"
          aria-controls="main-menu"
          aria-expanded={open}
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          id="main-menu"
          className={open ? "open" : ""}
          onClick={() => set(false)}
        >
          <a href="#cara">Cara lapor</a>

          <a href="#pantau">Pantau</a>

          <a className="btn" href="/login">
            Masuk <ArrowUpRight />
          </a>
        </nav>
      </div>
    </header>
  );
}
