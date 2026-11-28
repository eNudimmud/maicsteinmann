import Link from "next/link";

const NAV = [
  { href: "/seance", label: "La séance" },
  { href: "/a-propos", label: "À propos" },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link className="brand" href="/">
          Maïc Steinmann
        </Link>
        <nav aria-label="Principal">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
          <Link className="btn" href="/reserver">
            Prendre rendez-vous
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <p className="brand">Maïc Steinmann</p>
          <p>Shiatsu · La Sarraz</p>
        </div>
        <div>
          <p>En Condémine 17, 1315 La Sarraz</p>
          <p className="fine">
            La foire aux questions du site actuel indique aussi le numéro 13. Les deux adresses sont à confirmer.
          </p>
          <p>
            <a href="tel:+41788538678">078 853 86 78</a>
          </p>
          <p>
            <a href="mailto:maicsito@gmail.com">maicsito@gmail.com</a>
          </p>
        </div>
        <div>
          <p>
            <Link href="/seance">La séance</Link>
          </p>
          <p>
            <Link href="/a-propos">À propos</Link>
          </p>
          <p>
            <Link href="/reserver">Prendre rendez-vous</Link>
          </p>
          <p className="fine">Annulation ou déplacement : au moins 24 h à l’avance, selon le site actuel.</p>
        </div>
      </div>
    </footer>
  );
}
