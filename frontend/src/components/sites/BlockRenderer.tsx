// Server-safe renderer for a SitePage's or FunnelStep's blocksJson array. Each block is
// dispatched by its `kind`. Styling uses Syncrolum's design tokens so the
// published pages inherit the brand look.

import type { Block } from '@/lib/syncrolum/site-blocks';
import { SafeMarkdown } from './SafeMarkdown';
import { SiteFormBlock } from './SiteFormBlock';
import { TestimonialsBlock } from './TestimonialsBlock';
import { SiteCheckoutBlock } from './SiteCheckoutBlock';
import {
  OptinFormBlock,
  BookingEmbedBlock,
  VslVideoBlock,
  CountdownTimerBlock,
  SocialProofBlock,
  FaqAccordionBlock,
  PricingCardsBlock,
  CheckoutBumpBlock,
  UpsellDecisionBlock,
  DeliveryActionBlock,
} from '@/components/funnels/blocks';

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
                  {...(block.successRedirectUrl !== undefined
                    ? { successRedirectUrl: block.successRedirectUrl }
                    : {})}
                />
              </section>
            );

          // ─── 10 BLOCS DE CONVERSION TUNNELS (1 Clic) ───────────────────────
          case 'optin_form':
          case 'OPTIN_FORM':
            return (
              <section key={key} className="px-4 py-8 sm:py-12">
                <OptinFormBlock
                  title={block.title}
                  subtitle={block.subtitle}
                  fields={block.fields}
                  submitLabel={block.submitLabel}
                  applyTag={block.applyTag}
                  redirectUrl={block.redirectUrl}
                  funnelId={siteId}
                />
              </section>
            );

          case 'booking_embed':
          case 'BOOKING_EMBED':
            return (
              <section key={key} className="px-4 py-8 sm:py-12">
                <BookingEmbedBlock
                  calendarId={block.calendarId}
                  durationMin={block.durationMin}
                  confirmStepId={block.confirmStepId}
                  title={block.title}
                  subtitle={block.subtitle}
                  redirectUrl={block.redirectUrl}
                />
              </section>
            );

          case 'vsl_video':
          case 'VSL_VIDEO':
            return (
              <section key={key} className="px-4 py-8 sm:py-12">
                <VslVideoBlock
                  title={block.title}
                  provider={block.provider}
                  videoUrl={block.videoUrl}
                  autoplay={block.autoplay}
                  revealCtaAfterSec={block.revealCtaAfterSec}
                  ctaLabel={block.ctaLabel}
                  ctaHref={block.ctaHref}
                />
              </section>
            );

          case 'countdown_timer':
          case 'COUNTDOWN_TIMER':
            return (
              <section key={key} className="px-4 py-6">
                <CountdownTimerBlock
                  title={block.title}
                  mode={block.mode}
                  endDate={block.endDate}
                  durationMin={block.durationMin}
                  onExpireAction={block.onExpireAction}
                  redirectUrl={block.redirectUrl}
                />
              </section>
            );

          case 'social_proof':
          case 'SOCIAL_PROOF':
            return (
              <section key={key} className="px-4 py-8 sm:py-12 bg-slate-50/70">
                <SocialProofBlock
                  title={block.title}
                  subtitle={block.subtitle}
                  layout={block.layout}
                  items={block.items}
                  showPaymentBadges={block.showPaymentBadges}
                />
              </section>
            );

          case 'faq_accordion':
          case 'FAQ_ACCORDION':
            return (
              <section key={key} className="px-4 py-8 sm:py-12">
                <FaqAccordionBlock
                  title={block.title}
                  subtitle={block.subtitle}
                  items={block.items}
                  defaultOpenIndex={block.defaultOpenIndex}
                />
              </section>
            );

          case 'pricing_cards':
          case 'PRICING_CARDS':
            return (
              <section key={key} className="px-4 py-8 sm:py-12">
                <PricingCardsBlock
                  title={block.title}
                  subtitle={block.subtitle}
                  plans={block.plans}
                />
              </section>
            );

          case 'checkout_bump':
          case 'CHECKOUT_BUMP':
            return (
              <section key={key} className="px-4 py-8 sm:py-12">
                <CheckoutBumpBlock
                  title={block.title}
                  mainOfferId={block.mainOfferId}
                  bumpOfferId={block.bumpOfferId}
                  bumpHeadline={block.bumpHeadline}
                  bumpDescription={block.bumpDescription}
                  providers={block.providers}
                  mainOfferPriceXof={block.mainOfferPriceXof}
                  bumpOfferPriceXof={block.bumpOfferPriceXof}
                  mainOfferName={block.mainOfferName}
                  bumpOfferName={block.bumpOfferName}
                  funnelId={siteId}
                />
              </section>
            );

          case 'upsell_decision':
          case 'UPSELL_DECISION':
            return (
              <section key={key} className="px-4 py-8 sm:py-12">
                <UpsellDecisionBlock
                  offerId={block.offerId}
                  offerName={block.offerName}
                  priceXof={block.priceXof}
                  acceptLabel={block.acceptLabel}
                  declineLabel={block.declineLabel}
                  showProgressSteps={block.showProgressSteps}
                  nextStepUrl={block.nextStepUrl}
                  altStepUrl={block.altStepUrl}
                  parentOrderId={block.parentOrderId}
                  funnelId={siteId}
                />
              </section>
            );

          case 'delivery_action':
          case 'DELIVERY_ACTION':
            return (
              <section key={key} className="px-4 py-8 sm:py-12">
                <DeliveryActionBlock
                  title={block.title}
                  subtitle={block.subtitle}
                  actionType={block.actionType}
                  targetUrl={block.targetUrl}
                  whatsappNumber={block.whatsappNumber}
                  whatsappMessage={block.whatsappMessage}
                  label={block.label}
                />
              </section>
            );

          default: {
            const _never: never = block;
            void _never;
            return null;
          }
        }
      })}
    </>
  );
}
