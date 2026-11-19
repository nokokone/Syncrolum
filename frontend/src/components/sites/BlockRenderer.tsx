// Server-safe renderer for a SitePage's blocksJson array. Each block is
// dispatched by its `kind`. Styling uses Syncrolum's design tokens so the
// published pages inherit the brand look.

import type { Block } from '@/lib/syncrolum/site-blocks';
import { SafeMarkdown } from './SafeMarkdown';
import { SiteFormBlock } from './SiteFormBlock';
import { TestimonialsBlock } from './TestimonialsBlock';
import { SiteCheckoutBlock } from './SiteCheckoutBlock';

export function BlockRenderer({
  blocks,
  siteId,
}: {
  blocks: Block[];
  siteId: string;
}): React.ReactElement {
  return (
    <>
      {blocks.map((block, idx) => {
        const key = `${block.kind}-${idx}`;
        switch (block.kind) {
          case 'hero':
            return (
              <section
                key={key}
                className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 px-6 py-20 text-white sm:py-28"
              >
                <div className="mx-auto max-w-5xl text-center">
                  <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                    {block.title}
                  </h1>
                  {block.subtitle && (
                    <p className="mx-auto mt-6 max-w-2xl text-lg text-brand-50/90 sm:text-xl">
                      {block.subtitle}
                    </p>
                  )}
                  {block.ctaLabel && block.ctaHref && (
                    <div className="mt-10">
                      <a
                        href={block.ctaHref}
                        className="inline-flex items-center justify-center rounded-lg bg-white px-6 py-3 text-base font-semibold text-brand-700 shadow-lg transition hover:bg-brand-50"
                      >
                        {block.ctaLabel}
                      </a>
                    </div>
                  )}
                </div>
              </section>
            );

          case 'markdown':
            return (
              <section key={key} className="px-6 py-16">
                <div className="mx-auto max-w-3xl">
                  <SafeMarkdown body={block.body} />
                </div>
              </section>
            );

          case 'features':
            return (
              <section key={key} className="bg-ink-50 px-6 py-16 sm:py-20">
                <div className="mx-auto max-w-5xl">
                  {block.title && (
                    <h2 className="text-center text-3xl font-bold text-ink-900 sm:text-4xl">
                      {block.title}
                    </h2>
                  )}
                  {block.subtitle && (
                    <p className="mx-auto mt-3 max-w-2xl text-center text-ink-600">
                      {block.subtitle}
                    </p>
                  )}
                  <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {block.items.map((item, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-ink-200 bg-white p-6 shadow-sm"
                      >
                        <div className="mb-3 h-10 w-10 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center font-bold">
                          {i + 1}
                        </div>
                        <h3 className="text-lg font-semibold text-ink-900">{item.title}</h3>
                        <p className="mt-2 text-sm text-ink-600">{item.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'cta':
            return (
              <section key={key} className="px-6 py-16 sm:py-20">
                <div className="mx-auto max-w-4xl rounded-2xl bg-ink-900 px-8 py-14 text-center text-white sm:px-12">
                  <h2 className="text-3xl font-bold sm:text-4xl">{block.title}</h2>
                  {block.subtitle && (
                    <p className="mx-auto mt-4 max-w-xl text-ink-300">{block.subtitle}</p>
                  )}
                  <a
                    href={block.buttonHref}
                    className="mt-8 inline-flex items-center justify-center rounded-lg bg-brand-500 px-6 py-3 text-base font-semibold text-white shadow-lg transition hover:bg-brand-400"
                  >
                    {block.buttonLabel}
                  </a>
                </div>
              </section>
            );

          case 'form':
            return (
              <section key={key} className="bg-ink-50 px-6 py-16">
                <div className="mx-auto max-w-xl">
                  {block.title && (
                    <h2 className="text-center text-2xl font-bold text-ink-900 sm:text-3xl">
                      {block.title}
                    </h2>
                  )}
                  {block.subtitle && (
                    <p className="mt-2 text-center text-ink-600">{block.subtitle}</p>
                  )}
                  <div className="mt-8">
                    <SiteFormBlock formId={block.formId} />
                  </div>
                </div>
              </section>
            );

          case 'testimonials':
            return (
              <TestimonialsBlock
                key={key}
                siteId={siteId}
                {...(block.title !== undefined ? { title: block.title } : {})}
                {...(block.subtitle !== undefined ? { subtitle: block.subtitle } : {})}
                {...(block.limit !== undefined ? { limit: block.limit } : {})}
              />
            );

          case 'checkout':
            return (
              <section key={key} className="px-6 py-16">
                <SiteCheckoutBlock
                  productId={block.productId}
                  {...(block.title !== undefined ? { title: block.title } : {})}
                  {...(block.subtitle !== undefined ? { subtitle: block.subtitle } : {})}
                  {...(block.successRedirectUrl !== undefined ? { successRedirectUrl: block.successRedirectUrl } : {})}
                />
              </section>
            );

          default: {
            // Exhaustiveness: unknown kinds render nothing in production
            // but surface as empty slot so editors notice.
            const _never: never = block;
            void _never;
            return null;
          }
        }
      })}
    </>
  );
}
