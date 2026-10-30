// Minimal, XSS-safe markdown-to-HTML for Site page blocks.
// Deliberately NOT dangerouslySetInnerHTML with a third-party parser: we
// escape every character first, then enable a conservative subset of
// markdown that cannot inject HTML or JavaScript. Trade-off: markdown
// features we don't support (tables, images, raw HTML) render literally.

const ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ESCAPE_MAP[c] ?? c);
}

// Inline formatting: **bold**, *italic*, `code`, [link](url).
// `url` must start with http(s)://, mailto:, tel:, # or / to prevent
// `javascript:` payloads.
function applyInline(line: string): string {
  let out = line;
  // Code first — its content is kept verbatim.
  out = out.replace(/`([^`]+)`/g, (_, code: string) => `<code>${code}</code>`);
  // Bold.
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic (single star or underscore, non-greedy).
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  out = out.replace(/_([^_]+)_/g, '<em>$1</em>');
  // Links.
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text: string, href: string) => {
    const safe = /^(https?:\/\/|mailto:|tel:|#|\/)/i.test(href) ? href : '#';
    return `<a href="${safe}" rel="noopener noreferrer">${text}</a>`;
  });
  return out;
}

function renderBlock(text: string): string {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const html: string[] = [];
  let listBuffer: string[] | null = null;
  let paragraph: string[] | null = null;

  const flushList = () => {
    if (listBuffer) {
      html.push(`<ul>${listBuffer.map((li) => `<li>${li}</li>`).join('')}</ul>`);
      listBuffer = null;
    }
  };
  const flushParagraph = () => {
    if (paragraph) {
      html.push(`<p>${paragraph.join(' ')}</p>`);
      paragraph = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (line === '') {
      flushList();
      flushParagraph();
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.+)$/);
    if (h) {
      flushList();
      flushParagraph();
      const level = h[1]!.length;
      html.push(`<h${level}>${applyInline(escapeHtml(h[2]!))}</h${level}>`);
      continue;
    }
    const li = line.match(/^[-*]\s+(.+)$/);
    if (li) {
      flushParagraph();
      if (!listBuffer) listBuffer = [];
      listBuffer.push(applyInline(escapeHtml(li[1]!)));
      continue;
    }
    flushList();
    if (!paragraph) paragraph = [];
    paragraph.push(applyInline(escapeHtml(line)));
  }
  flushList();
  flushParagraph();
  return html.join('\n');
}

export function SafeMarkdown({ body }: { body: string }): React.ReactElement {
  const html = renderBlock(body);
  return (
    <div
      className="prose-site"
      // Safe: every input char has been escaped before formatting markers
      // are turned into tags; links are href-validated.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
