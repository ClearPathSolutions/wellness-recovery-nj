import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { getPost, coverFit } from '@/lib/blog';
import { getClarionPost, getMergedPosts } from '@/lib/clarion-blog';
import { Container, Icon } from '@/components/ui';
import { CtaBand } from '@/components/sections';
import ArticleByline from '@/components/ArticleByline';
import { getByline, articleSchema } from '@/lib/byline';
import { blogPostTitle } from '@/lib/site';

export const revalidate = 600;

// Pre-render local posts plus whatever Clarion currently has. Unknown slugs
// (e.g. Clarion posts added after build) still render on demand via the
// default dynamicParams behavior.
export async function generateStaticParams() {
  const slugs = new Set((await getMergedPosts()).map((p) => p.slug));
  return [...slugs].map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const p = getPost(params.slug) ?? (await getClarionPost(params.slug));
  if (!p) return {};
  // SEO title when set, else the H1; brand only within 60 chars (ClickUp 1dfjb8tm5yn).
  const title = blogPostTitle(p.title, p.seoTitle);
  return {
    title: { absolute: title },
    description: p.excerpt,
    alternates: { canonical: `/blog/${params.slug}` },
    openGraph: { title, description: p.excerpt, images: [p.image] },
  };
}

export default async function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = getPost(params.slug) ?? (await getClarionPost(params.slug));
  if (!post) notFound();

  // The next posts after this one (wrapping), not always the two newest: that
  // way every post is linked from other posts rather than the newest two
  // collecting every "related" link on the site.
  const merged = await getMergedPosts();
  const at = merged.findIndex((p) => p.slug === post.slug);
  const related = [1, 2]
    .map((n) => merged[((at < 0 ? -1 : at) + n + merged.length) % merged.length])
    .filter((p, i, all) => p && p.slug !== post.slug && all.findIndex((q) => q?.slug === p.slug) === i);
  const byline = getByline(post);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema(post, byline)) }}
      />
      {/* Article header */}
      <section className="bg-ink-900 text-cream">
        <Container className="py-14 md:py-20">
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-2 text-xs text-cream/60">
              <li>
                <Link href="/" className="hover:text-clay-300">Home</Link>
              </li>
              <li className="text-cream/30">/</li>
              <li>
                <Link href="/blog" className="hover:text-clay-300">Blog</Link>
              </li>
            </ol>
          </nav>
          <div className="flex items-center gap-3 text-xs">
            <span className="rounded-full bg-clay-500/20 px-3 py-1 font-medium text-clay-300">
              {post.category}
            </span>
            <span className="text-cream/70">{post.displayDate}</span>
          </div>
          <h1 className="mt-5 max-w-3xl font-display text-3xl leading-tight text-white sm:text-4xl md:text-[2.9rem]">
            {post.title}
          </h1>
          <div className="mt-5 max-w-3xl text-cream/80">
            <ArticleByline byline={byline} />
          </div>
        </Container>
      </section>

      {/* Cover image */}
      <Container className="-mt-8 md:-mt-12">
        <div
          className={`relative aspect-[16/9] overflow-hidden rounded-3xl shadow-lift ${coverFit(post.source).frame}`}
        >
          <Image
            src={post.image}
            alt={post.imageAlt || post.title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 1024px"
            className={coverFit(post.source).image}
          />
        </div>
      </Container>

      {/* Body */}
      <article className="section">
        <Container>
          {post.bodyHtml ? (
            // First-party HTML from the Clarion feed — styled via .article-html.
            <div
              className="article-html mx-auto max-w-prose"
              dangerouslySetInnerHTML={{ __html: post.bodyHtml }}
            />
          ) : (
            <div className="mx-auto max-w-prose space-y-6 text-lg leading-relaxed text-ink-700">
              {post.body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          )}

          <div className="mx-auto mt-12 flex max-w-prose flex-col items-start gap-4 rounded-3xl border border-clay-200 bg-clay-50 p-7 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-lg text-ink-900">Ready to talk to someone?</p>
              <p className="mt-1 text-sm text-ink-600">Confidential, judgment-free, available 24/7.</p>
            </div>
            <a href="tel:+18668613449" className="btn-primary shrink-0">
              <Icon name="phone" className="h-4 w-4" />
              Call (866) 861-3449
            </a>
          </div>
        </Container>
      </article>

      {/* Related */}
      <section className="section-sm bg-sand-50">
        <Container>
          <h2 className="font-display text-2xl text-ink-900">Keep reading</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {related.map((p) => (
              <Link
                key={p.slug}
                href={`/blog/${p.slug}`}
                className="card card-hover group flex flex-col overflow-hidden sm:flex-row"
              >
                <div
                  className={`relative aspect-[16/10] shrink-0 overflow-hidden sm:aspect-auto sm:w-44 ${coverFit(p.source).frame}`}
                >
                  <Image
                    src={p.image}
                    alt={p.imageAlt || p.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 176px"
                    className={`${coverFit(p.source).image} transition-transform duration-500 group-hover:scale-105`}
                  />
                </div>
                <div className="flex flex-col justify-center p-6">
                  <span className="text-xs text-ink-500">{p.displayDate}</span>
                  <h3 className="mt-2 font-display text-lg leading-snug text-ink-900 group-hover:text-clay-700">
                    {p.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <CtaBand />
    </>
  );
}
