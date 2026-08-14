import React from 'react';

/**
 * Minimal markdown-lite renderer for article content_md.
 *
 * Deliberately not a real markdown library: the seed content only ever uses
 * ## / ### headings, blank-line paragraphs, "- " list items, **bold**, and
 * [text](url) links, and building React elements directly (never through an
 * HTML string) means there is no dangerouslySetInnerHTML anywhere in this
 * file — inline formatting is inherently safe from injection because it is
 * never parsed as HTML.
 */

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches **bold** or [label](url), left to right.
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    if (match[1] !== undefined) {
      nodes.push(<strong key={`${keyPrefix}-b-${i++}`}>{match[1]}</strong>);
    } else {
      const isInternal = match[3].startsWith('/');
      nodes.push(
        isInternal ? (
          <a
            key={`${keyPrefix}-a-${i++}`}
            href={match[3]}
            className="text-primary font-medium hover:underline"
          >
            {match[2]}
          </a>
        ) : (
          <a
            key={`${keyPrefix}-a-${i++}`}
            href={match[3]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary font-medium hover:underline"
          >
            {match[2]}
          </a>
        )
      );
    }
    lastIndex = re.lastIndex;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

export default function ArticleBody({ contentMd }: { contentMd: string }) {
  const lines = contentMd.split('\n');
  const blocks: React.ReactNode[] = [];
  let paragraph: string[] = [];
  let listItems: string[] = [];
  let key = 0;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    const text = paragraph.join(' ');
    blocks.push(
      <p key={`p-${key++}`} className="text-base text-foreground leading-relaxed">
        {renderInline(text, `p-${key}`)}
      </p>
    );
    paragraph = [];
  };

  const flushList = () => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul
        key={`ul-${key++}`}
        className="list-disc pl-6 flex flex-col gap-1.5 text-base text-foreground leading-relaxed"
      >
        {listItems.map((item, i) => (
          <li key={`li-${key}-${i}`}>{renderInline(item, `li-${key}-${i}`)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (line === '') {
      flushParagraph();
      flushList();
      continue;
    }
    if (line.startsWith('### ')) {
      flushParagraph();
      flushList();
      blocks.push(
        <h3 key={`h3-${key++}`} className="font-display font-semibold text-lg text-foreground mt-2">
          {renderInline(line.slice(4), `h3-${key}`)}
        </h3>
      );
      continue;
    }
    if (line.startsWith('## ')) {
      flushParagraph();
      flushList();
      blocks.push(
        <h2 key={`h2-${key++}`} className="font-display font-bold text-xl text-foreground mt-4">
          {renderInline(line.slice(3), `h2-${key}`)}
        </h2>
      );
      continue;
    }
    if (line.startsWith('- ')) {
      flushParagraph();
      listItems.push(line.slice(2));
      continue;
    }
    if (listItems.length > 0) flushList();
    paragraph.push(line);
  }
  flushParagraph();
  flushList();

  return <div className="flex flex-col gap-4">{blocks}</div>;
}
