import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link className="brand" href="/">Maïc Steinmann</Link>
        <nav aria-label="Principal">
          <Link href="/seance">La séance</Link>
          <Link className="btn" href="/reserver">Prendre rendez-vous</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>Cabinet de Shiatsu · En Condémine 17, 1315 La Sarraz</p>
        <p>Maquette. Les formulations restent à valider.</p>
      </div>
    </footer>
  );
}
