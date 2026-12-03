import { evaluate } from '@mdx-js/mdx';
import { BookOpen, ChevronRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ComponentProps } from 'react';
import * as runtime from 'react/jsx-runtime';
import rehypeHighlight from 'rehype-highlight';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import type { Element, ElementContent, Root } from 'hast';
import { visit } from 'unist-util-visit';

import { getDoc, getDocById, getDocPages, getSidebar, getSidebarPages, getVersionLink, resolveDocHref } from '@/lib/docs.mjs';

import ApiIndex from './ApiIndex';
import CodeBlock from './CodeBlock';
import ColorSwatches from './ColorSwatches';
import ContrastPair, { ContrastRow } from './ContrastPair';
import DocNavigation from './DocNavigation';
import { OutlineLinks, PageOutline, type Heading } from './PageOutline';
import TableScroll from './TableScroll';
import styles from './docs.module.css';

type PageProps = { params: Promise<{ slug: string[] }> };
type Doc = NonNullable<ReturnType<typeof getDoc>>;
type SidebarItem = string | { label: string; items: SidebarItem[] };

export function generateStaticParams() {
  return getDocPages().map(({ route }) => ({ slug: route.slice('/docs/'.length).split('/') }));
}

async function pageDoc({ params }: PageProps) {
  const { slug } = await params;
  const doc = getDoc('/docs/' + slug.join('/'));
  if (!doc) notFound();
  return doc;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const doc = await pageDoc(props);
  // Next replaces the layout's Open Graph metadata when the page supplies its own.
  return {
    title: doc.seoTitle,
    description: doc.description,
    keywords: doc.version === 'v2' ? undefined : doc.keywords,
    alternates: { canonical: doc.route },
    robots: doc.version !== 'v2' ? { index: false, follow: true } : undefined,
    openGraph: {
      title: doc.seoTitle,
      description: doc.description,
      url: doc.route,
      type: 'article',
      siteName: 'Colore JS',
      images: [{ url: '/img/social-card-v2.png', width: 1200, height: 630, alt: 'Colore JS: the color library that’s right by default' }],
    },
    twitter: { card: 'summary_large_image', title: doc.seoTitle, description: doc.description },
  };
}

function containsDoc(id: string, items: SidebarItem[]): boolean {
  return items.some((item) => typeof item === 'string' ? item === id : containsDoc(id, item.items));
}

function SidebarTree({ items, doc }: {items: SidebarItem[]; doc: Doc}) {
  return (
    <ul className={styles.sidebarList}>
      {items.map((item) => {
        if (typeof item === 'string') {
          const entry = getDocById(doc.version, item);
          if (!entry) throw new Error(`Unknown document in sidebar: ${item}`);
          return (
            <li key={entry.id}>
              <Link href={entry.route} aria-current={entry.route === doc.route ? 'page' : undefined}>
                {entry.sidebarLabel}
              </Link>
            </li>
          );
        }
        return (
          <li key={item.label}>
            <details open={containsDoc(doc.id, item.items) || undefined}>
              <summary>
                {item.label}
                <ChevronRight className={styles.sidebarChevron} size={14} aria-hidden="true" />
              </summary>
              <SidebarTree items={item.items} doc={doc} />
            </details>
          </li>
        );
      })}
    </ul>
  );
}

function headingText(children: ElementContent[]): string {
  return children.map((child) =>
    child.type === 'text' ? child.value : child.type === 'element' ? headingText(child.children) : '',
  ).join('');
}

async function renderDoc(doc: Doc) {
  const headings: Heading[] = [];
  const faqQuestions: { '@type': 'Question'; name: string; acceptedAnswer: { '@type': 'Answer'; text: string } }[] = [];
  const collectHeadings = () => (tree: Root) => {
    visit(tree, 'element', (node: Element) => {
      const id = node.properties.id;
      if ((node.tagName !== 'h2' && node.tagName !== 'h3') || typeof id !== 'string') return;
      headings.push({ id, label: headingText(node.children), depth: Number(node.tagName[1]) });
    });
    if (doc.id !== 'faq' || doc.version !== 'v2') return;

    const sections = tree.children.filter((node): node is Element => node.type === 'element');
    for (const [index, question] of sections.entries()) {
      const answer = sections[index + 1];
      const name = headingText(question.children);
      if (question.tagName !== 'h2' || !name.endsWith('?') || answer?.tagName !== 'p') continue;
      faqQuestions.push({
        '@type': 'Question',
        name,
        acceptedAnswer: { '@type': 'Answer', text: headingText(answer.children) },
      });
    }
  };
  // Route authored JSX tables through the Markdown table's scroll component.
  const wrapTables = () => (tree: Root) => {
    visit(tree, 'mdxJsxFlowElement', (node) => {
      if (node.name === 'table') node.name = 'DocsTable';
    });
  };

  // Replace the legacy Docusaurus import while keeping the authored JSON-LD props.
  const source = doc.file.replace(/^import StructuredData from ['"]@site\/src\/components\/StructuredData['"];?\s*$/gm, '');
  const { default: Content } = await evaluate(source, {
    ...runtime,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypeSlug, rehypeHighlight, wrapTables, collectHeadings],
  });

  function StructuredData({ json }: { json?: Record<string, unknown> }) {
    const payload = json ?? {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: doc.title,
      description: doc.description,
      url: `https://colorejs.dev${doc.route}`,
      author: { '@type': 'Person', name: 'Mallik Cheripally', url: 'https://mallikcheripally.com' },
    };
    return <script type="application/ld+json">{JSON.stringify(payload).replace(/</g, '\\u003c')}</script>;
  }

  function FaqStructuredData() {
    return <StructuredData json={{
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqQuestions,
    }} />;
  }

  const DocsTable = (props: ComponentProps<'table'>) =>
    <TableScroll><table {...props} /></TableScroll>;

  const components = {
    a: ({ href, ...props }: ComponentProps<'a'>) => <a {...props} href={href && resolveDocHref(doc, href)} />,
    h1: ({ id, children }: ComponentProps<'h1'>) =>
      id && typeof children === 'string' && children !== doc.title ? <h2 id={id}>{children}</h2> : null,
    pre: CodeBlock,
    table: DocsTable,
    DocsTable,
    StructuredData,
    FaqStructuredData,
    ApiIndex,
    ColorSwatches,
    ContrastPair,
    ContrastRow,
  };

  return { body: <Content components={components} />, headings };
}

export default async function DocPage(props: PageProps) {
  const doc = await pageDoc(props);
  const { body, headings } = await renderDoc(doc);
  const sidebar = getSidebarPages(doc.version);
  const order = sidebar.findIndex(({doc: entry}) => entry.route === doc.route);
  const parents = order >= 0 ? sidebar[order].parents : [];
  const previous = order > 0 ? sidebar[order - 1].doc : undefined;
  const next = order >= 0 && order + 1 < sidebar.length ? sidebar[order + 1].doc : undefined;
  const docsPath = getDocById(doc.version, doc.version === 'v2' ? 'getting-started' : 'introduction')?.route
    ?? '/docs/getting-started';
  const tree = getSidebar(doc.version) as SidebarItem[];
  const site = 'https://colorejs.dev';
  // Include only breadcrumb levels with their own URL.
  const overview = getDocById(doc.version, 'api/overview');
  const crumbs = [
    { name: 'Docs', item: site + docsPath },
    ...(parents[0] === 'API Reference' && overview && overview.route !== doc.route
      ? [{ name: 'API Reference', item: site + overview.route }] : []),
    { name: doc.sidebarLabel, item: site + doc.route },
  ];
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })),
  };

  return (
    <main id="main-content" className={styles.layout}>
      <script type="application/ld+json">{JSON.stringify(breadcrumbs).replace(/</g, '\\u003c')}</script>
      <PageOutline key={doc.route} headings={headings}>
        <aside className={`${styles.sidebar} scrollbar`}>
          <nav aria-label="Documentation pages">
            <SidebarTree items={tree} doc={doc} />
          </nav>
        </aside>
        <div className={styles.reading}>
          <div className={styles.readingHeader}>
            <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
              <Link href={docsPath}><BookOpen size={15} aria-hidden="true" /> Docs</Link>
              {parents.map((parent, index) => <span key={parent + index}><ChevronRight size={13} aria-hidden="true" /> {parent}</span>)}
            </nav>
            <DocNavigation headings={headings} pages={<SidebarTree items={tree} doc={doc} />} />
          </div>
          <article data-doc-search-content>
            <header className={styles.docHeader}>
              <h1>{doc.title}</h1>
              {doc.version !== 'v2' && (
                <p className={styles.legacy} data-search-ignore>
                  <span>Legacy documentation for Colore JS {doc.version}.</span>
                  <Link href={getVersionLink(doc.route, 'v2')}>View v2 docs</Link>
                </p>
              )}
            </header>
            <div className={styles.body}>{body}</div>
          </article>
          {(previous || next) && (
            <nav className={styles.pagination} aria-label="Related documentation pages">
              {previous && <Link href={previous.route}><span>Previous</span>{previous.sidebarLabel}</Link>}
              {next && <Link href={next.route}><span>Next</span>{next.sidebarLabel}</Link>}
            </nav>
          )}
        </div>
        {headings.length > 0 && (
          <nav className={`${styles.toc} scrollbar`} aria-label="On this page">
            <p>On this page</p>
            <OutlineLinks headings={headings} />
          </nav>
        )}
      </PageOutline>
    </main>
  );
}
