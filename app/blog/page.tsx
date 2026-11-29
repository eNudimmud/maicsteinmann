import Link from "next/link";
import { Photo } from "../components/Photo";
import { pageMeta } from "../seo";
import { getPool } from "../../lib/db.mjs";
import { loadSite } from "../../lib/content.mjs";

export const metadata = pageMeta({
  title: "Journal — Maïc Steinmann",
  description: "Textes de Maïc Steinmann sur le Shiatsu à La Sarraz.",
  path: "/blog",
});

export const dynamic = "force-dynamic";

export default async function BlogPage() {
  const posts = (await loadSite(getPool())).posts.filter((item: { published: boolean }) => item.published);
  return (
    <main id="contenu">
      <section className="chapter" aria-labelledby="journal-titre">
        <div className="wrap">
          <h1 id="journal-titre" className="display">
            Journal
          </h1>
          {posts.map((post: { id: string; image: string; published_at: string | null; slug: string; title: string; excerpt: string }) => (
            <article className="split" style={{ marginTop: "2.5rem", alignItems: "center" }} key={post.id}>
              {post.image ? (
                <Photo
                  className="ratio-wide"
                  src={post.image}
                  alt={post.title}
                  sizes="(min-width: 64rem) 36rem, 100vw"
                  position="center 40%"
                  priority
                />
              ) : null}
              <div>
                {post.published_at ? (
                  <p className="eyebrow" style={{ color: "var(--foret)" }}>
                    {new Intl.DateTimeFormat("fr-CH", { timeZone: "Europe/Zurich", day: "numeric", month: "long", year: "numeric" }).format(new Date(post.published_at))}
                  </p>
                ) : null}
                <h2>
                  <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                </h2>
                <p>{post.excerpt}</p>
                <p>
                  <Link href={`/blog/${post.slug}`}>Lire</Link>
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
