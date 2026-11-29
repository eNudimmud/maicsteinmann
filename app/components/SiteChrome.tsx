"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/seance", label: "La séance" },
  { href: "/questions", label: "Questions" },
  { href: "/blog", label: "Journal" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
];

function withBase(base: string, path: string) {
  const root = base.replace(/\/$/, "");
  if (path === "/") return root ? `${root}/` : "/";
  return `${root}${path}`;
}

export function SiteHeader({ base = "" }: { base?: string }) {
  const pathname = usePathname();
  const overlay = pathname === "/" || pathname === "/seance";
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(!overlay);
  const [path, setPath] = useState(pathname);
  if (path !== pathname) {
    setPath(pathname);
    setOpen(false);
    setSolid(!overlay);
  }

  useEffect(() => {
    const header = document.querySelector("[data-header]");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setSolid(!overlay || window.scrollY > 12);
        if (reduce || !header) return;
        document.querySelectorAll<HTMLElement>("[data-drift]").forEach((el) => {
          const box = el.getBoundingClientRect();
          const delta = box.top + box.height / 2 - window.innerHeight / 2;
          const shift = Math.max(-28, Math.min(28, delta * -0.035));
          el.style.setProperty("--drift", `${shift}px`);
        });
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [overlay]);

  useEffect(() => {
    document.body.classList.toggle("nav-open", open);
    return () => document.body.classList.remove("nav-open");
  }, [open]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const showDock = pathname !== "/" && !pathname.startsWith("/reserver");

  return (
    <>
      <header className={`site-header${overlay ? " is-overlay" : ""}${solid ? " is-solid" : ""}${open ? " is-open" : ""}`} data-header>
        <div className="wrap header-row">
          <Link className="brand" href={withBase(base, "/")}>
            Maïc Steinmann
          </Link>
          <input
            id="nav-menu"
            className="nav-toggle"
            type="checkbox"
            checked={open}
            aria-controls="menu-principal"
            onChange={(event) => setOpen(event.target.checked)}
          />
          <label className="menu-btn" htmlFor="nav-menu">
            <span className="when-closed">Menu</span>
            <span className="when-open">Fermer</span>
          </label>
          <nav id="menu-principal" aria-label="Principal">
            <div className="menu-links">
              {NAV.map((item) => (
                <Link key={item.href} href={withBase(base, item.href)} onClick={() => setOpen(false)}>
                  {item.label}
                </Link>
              ))}
              <Link className="btn" href={withBase(base, "/reserver")} onClick={() => setOpen(false)}>
                Prendre rendez-vous
              </Link>
            </div>
            <div className="menu-meta">
              <p>En Condémine 17, 1315 La Sarraz</p>
              <p>
                <a href="tel:+41788538678">078 853 86 78</a>
              </p>
              <p>
                <a href="mailto:maicsito@gmail.com">maicsito@gmail.com</a>
              </p>
            </div>
          </nav>
        </div>
      </header>
      {showDock ? (
        <Link className="dock" href={withBase(base, "/reserver")}>
          Réserver
        </Link>
      ) : null}
    </>
  );
}

export function SiteFooter({
  address = "En Condémine 17, 1315 La Sarraz",
  phone = "078 853 86 78",
  base = "",
}: {
  address?: string;
  phone?: string;
  base?: string;
}) {
  const digits = phone.replace(/\D/g, "");
  const tel = digits.startsWith("41") ? `+${digits}` : digits.startsWith("0") ? `+41${digits.slice(1)}` : `+${digits}`;
  return (
    <footer className="site-footer" id="contact">
      <div className="wrap footer-grid">
        <div>
          <p>
            <Link className="brand" href={withBase(base, "/")}>
              Maïc Steinmann
            </Link>
          </p>
          <p>Shiatsu · La Sarraz</p>
        </div>
        <div>
          <p>{address}</p>
          <p>
            <a href={`tel:${tel}`}>{phone}</a>
          </p>
          <p>
            <a href="mailto:maicsito@gmail.com">maicsito@gmail.com</a>
          </p>
        </div>
        <div>
          <p>
            <Link href={withBase(base, "/seance")}>La séance</Link>
          </p>
          <p>
            <Link href={withBase(base, "/questions")}>Questions</Link>
          </p>
          <p>
            <Link href={withBase(base, "/blog")}>Journal</Link>
          </p>
          <p>
            <Link href={withBase(base, "/contact")}>Contact</Link>
          </p>
          <p>
            <Link href={withBase(base, "/mentions-legales")}>Mentions légales</Link>
          </p>
          <p>
            <Link href={withBase(base, "/confidentialite")}>Confidentialité</Link>
          </p>
          <p className="fine">Annulation ou déplacement : au moins 24 h à l’avance.</p>
        </div>
      </div>
    </footer>
  );
}
