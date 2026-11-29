import Link from "next/link";
import { notFound } from "next/navigation";
import { Photo } from "../../components/Photo";
import { renderMarkdown } from "../../markdown";
import { getPool } from "../../../lib/db.mjs";
import { loadSite } from "../../../lib/content.mjs";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = (await loadSite(getPool())).posts.find((item: { slug: string; published: boolean }) => item.slug === slug && item.published);
  if (!post) return { title: "Journal — Maïc Steinmann" };
  return {
    title: `${post.title} — Maïc Steinmann`,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = (await loadSite(getPool())).posts.find((item: { slug: string; published: boolean }) => item.slug === slug && item.published);
  if (!post) notFound();
  const [lead, ...rest] = renderMarkdown(post.body).split("</p>");
  const opening = lead ? `${lead}</p>` : "";
  const remainder = rest.filter(Boolean).map((part: string) => `${part}</p>`).join("");
  return (
    <main id="contenu">
      <article className="chapter">
        <div className="wrap measure">
          <p className="eyebrow" style={{ color: "var(--foret)" }}>
            {post.published_at
              ? new Intl.DateTimeFormat("fr-CH", { timeZone: "Europe/Zurich", day: "numeric", month: "long", year: "numeric" }).format(new Date(post.published_at))
              : "Journal"}
            {" · Maïc Steinmann"}
          </p>
          <h1 className="display">{post.title}</h1>
          <div dangerouslySetInnerHTML={{ __html: opening }} />
        </div>
        {post.image ? (
          <Photo
            className="ratio-cinema cap-land"
            src={post.image}
            alt={post.title}
            sizes="(min-width: 64rem) 72rem, 100vw"
            position="center 40%"
            priority
          />
        ) : null}
        <div className="wrap measure" style={{ marginTop: "2.5rem" }}>
          <div dangerouslySetInnerHTML={{ __html: remainder }} />
          <p>
            <Link className="btn" href="/reserver">
              Prendre rendez-vous
            </Link>
          </p>
          <p>
            <Link href="/blog">Retour au journal</Link>
          </p>
        </div>
      </article>
    </main>
  );
}
