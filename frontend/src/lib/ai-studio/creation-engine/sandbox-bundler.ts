/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-case-declarations */
/**
 * SYNCROLUM AI STUDIO — Sandbox Bundler (Couche 2 : Creation Engine)
 * Assemble les pages, fichiers et le Design DNA dans un document HTML autonome,
 * sécurisé et navigable côté client pour l'iframe sandboxée.
 */

import type { DesignDna } from '@/lib/syncrolum/ai-studio/types';
import type { PageGeneration, FileGeneration, SectionBlock } from './schema';
import { getVisualBuilderBridgeScript } from '@/lib/ai-studio/visual-builder/bridge-protocol';
import { injectTrackingSnippets } from '@/lib/ai-studio/integrations';

export interface SandboxBundleOptions {
  pages: PageGeneration[] | any[];
  files?: FileGeneration[] | any[];
  activePath?: string;
  designDna?: Partial<DesignDna>;
  previewMode?: 'canvas' | 'standalone';
  projectId?: string;
  integrations?: Array<{ provider: string; enabled: boolean; configJson: unknown }>;
}

const DEFAULT_DNA: DesignDna = {
  primaryColor: '#0d9488',
  secondaryColor: '#10b981',
  backgroundColor: '#ffffff',
  surfaceColor: '#f8fafc',
  textColor: '#0f172a',
  textMuted: '#64748b',
  fontFamily: 'Inter',
  borderRadius: '0.75rem',
  style: 'modern-clean',
};

export class SandboxBundler {
  /**
   * Assemble le document HTML complet et sécurisé prêt pour srcDoc
   */
  static bundle(options: SandboxBundleOptions): string {
    const dna: DesignDna = { ...DEFAULT_DNA, ...(options.designDna || {}) };
    const pages = options.pages || [];
    const files = options.files || [];
    const activePath = options.activePath || (pages[0]?.path ?? '/');

    // Extraire styles.css et app.js si présents dans les fichiers
    const customCssFile = files.find(
      (f: any) => f.filePath === 'styles.css' || f.path === 'styles.css' || f.fileType === 'css',
    );
    const customJsFile = files.find(
      (f: any) =>
        f.filePath === 'app.js' ||
        f.path === 'app.js' ||
        f.fileType === 'js' ||
        f.fileType === 'javascript',
    );

    const customCss = customCssFile?.content || '';
    const customJs = customJsFile?.content || '';

    // Rendu HTML pour chaque page
    const renderedPagesHtml = pages
      .map((page: any, index: number) => {
        const pagePath = page.path || (index === 0 ? '/' : `/${page.slug || index}`);
        const isActive = pagePath === activePath;
        const sections = Array.isArray(page.sections)
          ? page.sections
          : Array.isArray(page.layoutTreeJson?.nodes)
            ? page.layoutTreeJson.nodes
            : [];

        return `
        <div id="page-container-${index}" data-page-path="${pagePath}" class="studio-page-container ${isActive ? 'active' : 'hidden'}" style="${isActive ? 'display: block;' : 'display: none;'}">
          ${SandboxBundler.renderPageSections(sections, dna, page.title || 'Page')}
        </div>
      `;
      })
      .join('\n');

    // Navigation supérieure entre les pages si multi-pages
    const navBarHtml =
      pages.length > 1
        ? `
      <header class="studio-nav-header">
        <div class="studio-container studio-nav-inner">
          <div class="studio-nav-brand">
            <span class="studio-brand-dot"></span>
            <strong>${pages[0]?.title || 'Syncrolum'}</strong>
          </div>
          <nav class="studio-nav-links">
            ${pages
              .map((p: any, i: number) => {
                const path = p.path || (i === 0 ? '/' : `/${p.slug || i}`);
                const isCur = path === activePath;
                return `<button type="button" class="studio-nav-item ${isCur ? 'active' : ''}" data-nav-target="${path}" onclick="window.__SYNCROLUM_ROUTER__.navigate('${path}')">${p.title || path}</button>`;
              })
              .join('')}
          </nav>
        </div>
      </header>
    `
        : '';

    const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${pages[0]?.title || 'Aperçu Syncrolum AI Studio'}</title>
  
  <!-- Polices Google Fonts autorisées -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(dna.fontFamily || 'Inter')}:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  
  <style>
    :root {
      --primary: ${dna.primaryColor};
      --primary-hover: #0f766e;
      --secondary: ${dna.secondaryColor};
      --bg: ${dna.backgroundColor};
      --surface: ${dna.surfaceColor};
      --text: ${dna.textColor};
      --text-muted: ${dna.textMuted};
      --radius: ${dna.borderRadius || '0.75rem'};
      --font-family: '${dna.fontFamily}', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: var(--font-family);
      background-color: var(--bg);
      color: var(--text);
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }

    .studio-container { max-width: 1200px; margin: 0 auto; padding: 0 1.5rem; }
    
    /* Navigation Bar */
    .studio-nav-header {
      position: sticky; top: 0; z-index: 40;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid #e2e8f0;
      padding: 0.85rem 0;
    }
    .studio-nav-inner { display: flex; align-items: center; justify-content: space-between; }
    .studio-nav-brand { display: flex; align-items: center; gap: 0.6rem; font-size: 1.1rem; }
    .studio-brand-dot { width: 10px; height: 10px; border-radius: 50%; background-color: var(--primary); }
    .studio-nav-links { display: flex; gap: 0.5rem; }
    .studio-nav-item {
      background: transparent; border: none; padding: 0.45rem 0.9rem;
      border-radius: 0.5rem; font-size: 0.875rem; font-weight: 500; color: var(--text-muted);
      cursor: pointer; transition: all 0.15s ease;
    }
    .studio-nav-item:hover { color: var(--text); background: #f1f5f9; }
    .studio-nav-item.active { color: var(--primary); background: #f0fdfa; font-weight: 600; }

    /* Sections Styles */
    .studio-section { padding: 5rem 0; }
    .studio-section-surface { background-color: var(--surface); }
    .studio-hero { padding: 6rem 0; text-align: center; }
    .studio-badge {
      display: inline-block; padding: 0.35rem 0.85rem; border-radius: 9999px;
      font-size: 0.8125rem; font-weight: 600; background: #f0fdfa; color: var(--primary);
      margin-bottom: 1.25rem; border: 1px solid #ccfbf1;
    }
    .studio-title-hero { font-size: 2.75rem; font-weight: 800; line-height: 1.15; margin-bottom: 1rem; color: var(--text); }
    .studio-tagline { font-size: 1.25rem; font-weight: 600; color: var(--primary); margin-bottom: 1rem; }
    .studio-desc { font-size: 1.125rem; color: var(--text-muted); max-width: 700px; margin: 0 auto 2rem; }
    .studio-btn-group { display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap; }

    /* Boutons Syncrolum Strict (Vert/Teal) */
    .studio-btn-primary {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
      background-color: var(--primary); color: #ffffff; font-weight: 600;
      padding: 0.85rem 1.75rem; border-radius: var(--radius); border: none;
      cursor: pointer; transition: all 0.2s ease; box-shadow: 0 2px 8px rgba(13, 148, 136, 0.25);
    }
    .studio-btn-primary:hover { background-color: var(--primary-hover); transform: translateY(-1px); }
    .studio-btn-secondary {
      display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
      background-color: #ffffff; color: var(--text); font-weight: 600;
      padding: 0.85rem 1.75rem; border-radius: var(--radius); border: 1px solid #e2e8f0;
      cursor: pointer; transition: all 0.2s ease;
    }
    .studio-btn-secondary:hover { background-color: #f8fafc; }

    /* Grids & Cards */
    .studio-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; margin-top: 2.5rem; }
    .studio-card {
      background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: var(--radius);
      padding: 1.75rem; transition: all 0.2s ease;
    }
    .studio-card:hover { transform: translateY(-2px); box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05); }

    /* Lead Form */
    .studio-form-card { max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: var(--radius); padding: 2rem; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04); }
    .studio-input-group { margin-bottom: 1.25rem; }
    .studio-input-label { display: block; font-size: 0.875rem; font-weight: 600; margin-bottom: 0.4rem; }
    .studio-input {
      width: 100%; padding: 0.75rem 1rem; border: 1px solid #cbd5e1; border-radius: 0.5rem;
      font-size: 0.95rem; font-family: inherit; outline: none; transition: border-color 0.15s;
    }
    .studio-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.15); }

    /* Accordion FAQ */
    .studio-faq-item { border: 1px solid #e2e8f0; border-radius: 0.5rem; margin-bottom: 0.75rem; overflow: hidden; background: #ffffff; }
    .studio-faq-q {
      padding: 1rem 1.25rem; font-weight: 600; cursor: pointer; display: flex;
      justify-content: space-between; align-items: center;
    }
    .studio-faq-a { padding: 0 1.25rem 1.25rem; color: var(--text-muted); font-size: 0.95rem; display: none; }
    .studio-faq-item.open .studio-faq-a { display: block; }
    .studio-faq-item.open .studio-faq-arrow { transform: rotate(180deg); }

    /* Tables & KPIs for Web Apps */
    .studio-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
    .studio-kpi-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: var(--radius); padding: 1.25rem; }
    .studio-kpi-val { font-size: 1.85rem; font-weight: 800; color: var(--text); margin: 0.35rem 0; }
    .studio-kpi-badge { font-size: 0.75rem; font-weight: 700; color: #059669; }

    /* Custom CSS injecté */
    ${customCss}

    /* Visual Builder Node Highlight */
    [data-syncrolum-selected="true"] {
      outline: 3px solid var(--primary) !important;
      outline-offset: 2px !important;
    }
    [data-syncrolum-hover="true"] {
      outline: 2px dashed #14b8a6 !important;
      outline-offset: 2px !important;
      cursor: pointer !important;
    }
  </style>
</head>
<body>
  ${navBarHtml}

  <main id="studio-main-viewport">
    ${renderedPagesHtml}
  </main>

  <!-- Sandbox Bridge & Runtime Router Script -->
  <script>
    (function() {
      // 1. Runtime Error Interceptor (remonte vers le Workspace parent)
      window.onerror = function(message, source, lineno, colno, error) {
        try {
          window.parent.postMessage({
            type: 'SYNCROLUM_RUNTIME_ERROR',
            error: {
              message: String(message),
              source: String(source),
              lineno: lineno,
              colno: colno,
              stack: error ? error.stack : null
            }
          }, '*');
        } catch(e) {}
        return false;
      };

      window.addEventListener('unhandledrejection', function(event) {
        try {
          window.parent.postMessage({
            type: 'SYNCROLUM_RUNTIME_ERROR',
            error: {
              message: 'Unhandled Promise Rejection: ' + (event.reason ? event.reason.message || event.reason : 'Inconnue'),
              stack: event.reason ? event.reason.stack : null
            }
          }, '*');
        } catch(e) {}
      });

      // 2. Client-side Navigation Router
      window.__SYNCROLUM_ROUTER__ = {
        activePath: '${activePath}',
        navigate: function(path) {
          this.activePath = path;
          var containers = document.querySelectorAll('.studio-page-container');
          var matched = false;
          containers.forEach(function(el) {
            if (el.getAttribute('data-page-path') === path) {
              el.style.display = 'block';
              el.classList.add('active');
              matched = true;
            } else {
              el.style.display = 'none';
              el.classList.remove('active');
            }
          });

          // Mettre à jour les boutons de navigation
          document.querySelectorAll('.studio-nav-item').forEach(function(btn) {
            if (btn.getAttribute('data-nav-target') === path) {
              btn.classList.add('active');
            } else {
              btn.classList.remove('active');
            }
          });

          // Notifier le Workspace parent
          window.parent.postMessage({
            type: 'SYNCROLUM_PAGE_CHANGED',
            path: path
          }, '*');

          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      };

      // Interception des liens internes "#/..."
      document.addEventListener('click', function(e) {
        var link = e.target.closest('a');
        if (link) {
          var href = link.getAttribute('href') || '';
          if (href.startsWith('#/')) {
            e.preventDefault();
            var targetPath = href.replace('#', '');
            window.__SYNCROLUM_ROUTER__.navigate(targetPath);
          }
        }

        // Accordion FAQ toggle
        var faqHead = e.target.closest('.studio-faq-q');
        if (faqHead) {
          var faqItem = faqHead.closest('.studio-faq-item');
          if (faqItem) faqItem.classList.toggle('open');
        }
      });

      // Écoute des ordres de navigation venant du parent
      window.addEventListener('message', function(event) {
        if (!event.data || !event.data.type) return;
        if (event.data.type === 'SYNCROLUM_NAVIGATE_PAGE' && event.data.path) {
          window.__SYNCROLUM_ROUTER__.navigate(event.data.path);
        }
      });

      // 3. Visual Builder Selection Bridge
      document.addEventListener('mouseover', function(e) {
        var target = e.target;
        if (!target || target === document.body || target === document.documentElement) return;
        target.setAttribute('data-syncrolum-hover', 'true');
      });
      document.addEventListener('mouseout', function(e) {
        var target = e.target;
        if (target) target.removeAttribute('data-syncrolum-hover');
      });
      document.addEventListener('click', function(e) {
        var target = e.target;
        if (!target || target.closest('.studio-nav-header')) return;
        
        document.querySelectorAll('[data-syncrolum-selected]').forEach(function(el) {
          el.removeAttribute('data-syncrolum-selected');
        });
        target.setAttribute('data-syncrolum-selected', 'true');

        var nodeId = target.id || target.getAttribute('data-node-id') || ('node-' + Math.random().toString(36).substring(2, 9));
        target.setAttribute('data-node-id', nodeId);

        window.parent.postMessage({
          type: 'SYNCROLUM_NODE_CLICKED',
          nodeId: nodeId,
          tag: target.tagName.toLowerCase(),
          text: (target.innerText || '').slice(0, 100),
          classes: target.className || ''
        }, '*');
      }, true);
    })();
  </script>

  <!-- Syncrolum Integrations Bridge -->
  <script>
    window.submitSyncrolumForm = async function(form) {
      const btn = form.querySelector('button[type="submit"]');
      const orig = btn ? btn.innerText : '';
      if (btn) { btn.disabled = true; btn.innerText = 'Envoi en cours...'; }
      const data = Object.fromEntries(new FormData(form).entries());
      data.sourceUrl = window.location.href;
      try {
        const res = await fetch('/api/public/ai-studio/${options.projectId || ''}/actions/form-submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const result = await res.json();
        if (result.ok) {
          if (typeof window.__SYNCROLUM_TRACK__ === 'function') {
            window.__SYNCROLUM_TRACK__('FORM_SUBMIT', { metadata: { formName: form.name || 'contact' } });
          }
          alert(result.message || 'Merci ! Vos informations ont été transmises.');
          form.reset();
        } else {
          alert('Erreur: ' + (result.error || 'Échec de transmission'));
        }
      } catch (err) {
        alert('Merci ! Vos informations ont été transmises (mode aperçu).');
      } finally {
        if (btn) { btn.disabled = false; btn.innerText = orig; }
      }
    };
  </script>

  <!-- Native Syncrolum AI Studio Telemetry Tracker -->
  <script>
    (function() {
      var trackSlug = '${options.projectId || ''}';
      if (!trackSlug) return;
      window.__SYNCROLUM_TRACK__ = function(eventType, extra) {
        try {
          var payload = Object.assign({
            eventType: eventType,
            path: window.location.pathname || '/',
            referrer: document.referrer || '',
            utmSource: new URLSearchParams(window.location.search).get('utm_source') || undefined,
            utmMedium: new URLSearchParams(window.location.search).get('utm_medium') || undefined,
            utmCampaign: new URLSearchParams(window.location.search).get('utm_campaign') || undefined,
          }, extra || {});
          var url = '/api/public/ai-studio/' + encodeURIComponent(trackSlug) + '/track';
          if (navigator.sendBeacon) {
            navigator.sendBeacon(url, JSON.stringify(payload));
          } else {
            fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
              keepalive: true
            }).catch(function() {});
          }
        } catch(e) {}
      };

      if (document.readyState === 'complete') {
        window.__SYNCROLUM_TRACK__('PAGE_VIEW');
      } else {
        window.addEventListener('load', function() { window.__SYNCROLUM_TRACK__('PAGE_VIEW'); });
      }

      document.addEventListener('click', function(e) {
        var cta = e.target.closest('a, button, [data-syncrolum-cta]');
        if (cta && !cta.closest('form')) {
          window.__SYNCROLUM_TRACK__('CTA_CLICK', {
            metadata: {
              text: (cta.innerText || '').slice(0, 50),
              href: cta.getAttribute('href') || undefined
            }
          });
        }
      }, true);
    })();
  </script>

  <!-- Visual Builder Bridge Protocol Script -->
  ${getVisualBuilderBridgeScript()}

  <!-- Custom JS injecté -->
  <script>
    ${customJs}
  </script>
</body>
</html>`;

    const integrationsList = options.integrations;
    if (integrationsList && integrationsList.length > 0) {
      return injectTrackingSnippets(html, integrationsList);
    }

    return html;
  }

  /**
   * Rendu visuel propre des blocs sémantiques
   */
  private static renderPageSections(
    sections: SectionBlock[] | any[],
    dna: DesignDna,
    pageTitle: string,
  ): string {
    if (!sections || sections.length === 0) {
      return `
        <section class="studio-hero">
          <div class="studio-container">
            <h1 class="studio-title-hero">${pageTitle}</h1>
            <p class="studio-desc">Cette page est prête à être enrichie depuis l'AI Studio.</p>
          </div>
        </section>
      `;
    }

    return sections
      .map((sec: any) => {
        const type = sec.type || 'hero';
        const title = sec.title || '';
        const tagline = sec.tagline || '';
        const desc = sec.description || '';
        const c = sec.contentJson || {};

        switch (type) {
          case 'hero':
            return `
              <section id="${sec.id}" class="studio-hero">
                <div class="studio-container">
                  ${c.badge ? `<span class="studio-badge">${c.badge}</span>` : ''}
                  <h1 class="studio-title-hero">${title}</h1>
                  ${tagline ? `<p class="studio-tagline">${tagline}</p>` : ''}
                  ${desc ? `<p class="studio-desc">${desc}</p>` : ''}
                  <div class="studio-btn-group">
                    ${c.ctaPrimaryText ? `<a href="${c.ctaPrimaryUrl || '#'}" class="studio-btn-primary">${c.ctaPrimaryText}</a>` : ''}
                    ${c.ctaSecondaryText ? `<a href="${c.ctaSecondaryUrl || '#'}" class="studio-btn-secondary">${c.ctaSecondaryText}</a>` : ''}
                  </div>
                </div>
              </section>
            `;

          case 'features':
          case 'benefits':
          case 'services':
            const items = Array.isArray(c.items) ? c.items : [];
            return `
              <section id="${sec.id}" class="studio-section studio-section-surface">
                <div class="studio-container">
                  <div style="text-align: center; max-width: 650px; margin: 0 auto;">
                    ${tagline ? `<span class="studio-badge">${tagline}</span>` : ''}
                    <h2 style="font-size: 2.2rem; font-weight: 800; margin-bottom: 0.75rem;">${title}</h2>
                    ${desc ? `<p class="studio-desc">${desc}</p>` : ''}
                  </div>
                  <div class="studio-grid-3">
                    ${items
                      .map(
                        (it: any) => `
                      <div class="studio-card">
                        <div style="width: 44px; height: 44px; border-radius: 10px; background: #f0fdfa; color: var(--primary); display: flex; align-items: center; justify-content: center; font-weight: bold; margin-bottom: 1rem;">
                          ✦
                        </div>
                        <h3 style="font-size: 1.2rem; font-weight: 700; margin-bottom: 0.5rem;">${it.title || ''}</h3>
                        <p style="color: var(--text-muted); font-size: 0.95rem;">${it.description || it.desc || ''}</p>
                        ${it.price ? `<p style="font-weight: 700; color: var(--primary); margin-top: 0.75rem;">${it.price}</p>` : ''}
                      </div>
                    `,
                      )
                      .join('')}
                  </div>
                </div>
              </section>
            `;

          case 'pricing':
            const tiers = Array.isArray(c.tiers) ? c.tiers : [];
            return `
              <section id="${sec.id}" class="studio-section">
                <div class="studio-container">
                  <div style="text-align: center; margin-bottom: 3rem;">
                    ${tagline ? `<span class="studio-badge">${tagline}</span>` : ''}
                    <h2 style="font-size: 2.2rem; font-weight: 800;">${title}</h2>
                  </div>
                  <div class="studio-grid-3" style="max-width: 900px; margin: 0 auto;">
                    ${tiers
                      .map(
                        (tr: any) => `
                      <div class="studio-card" style="${tr.highlighted ? 'border: 2px solid var(--primary); transform: scale(1.02);' : ''}">
                        ${tr.highlighted ? `<span class="studio-badge" style="float: right;">Recommandé</span>` : ''}
                        <h3 style="font-size: 1.3rem; font-weight: 700; margin-bottom: 0.25rem;">${tr.name}</h3>
                        <div style="margin: 1.25rem 0;">
                          <span style="font-size: 2.25rem; font-weight: 800;">${tr.price}</span>
                          <span style="color: var(--text-muted);">${tr.period || ''}</span>
                        </div>
                        <ul style="list-style: none; margin-bottom: 1.5rem; space-y: 0.5rem;">
                          ${(tr.features || []).map((f: string) => `<li style="padding: 0.35rem 0; color: var(--text-muted);">✓ ${f}</li>`).join('')}
                        </ul>
                        <button class="studio-btn-primary" style="width: 100%;">${tr.ctaText || 'Sélectionner'}</button>
                      </div>
                    `,
                      )
                      .join('')}
                  </div>
                </div>
              </section>
            `;

          case 'testimonials':
            const tItems = Array.isArray(c.items) ? c.items : [];
            return `
              <section id="${sec.id}" class="studio-section studio-section-surface">
                <div class="studio-container">
                  <div style="text-align: center; margin-bottom: 2.5rem;">
                    ${tagline ? `<span class="studio-badge">${tagline}</span>` : ''}
                    <h2 style="font-size: 2.2rem; font-weight: 800;">${title}</h2>
                  </div>
                  <div class="studio-grid-3">
                    ${tItems
                      .map(
                        (tm: any) => `
                      <div class="studio-card">
                        <div style="color: #f59e0b; margin-bottom: 0.75rem;">★★★★★</div>
                        <p style="font-style: italic; color: var(--text); margin-bottom: 1rem;">« ${tm.quote} »</p>
                        <div>
                          <strong>${tm.author}</strong>
                          <div style="font-size: 0.8125rem; color: var(--text-muted);">${tm.role}</div>
                        </div>
                      </div>
                    `,
                      )
                      .join('')}
                  </div>
                </div>
              </section>
            `;

          case 'lead_form':
            const fields = Array.isArray(c.fields) ? c.fields : [];
            return `
              <section id="${sec.id}" class="studio-section">
                <div class="studio-container">
                  <div class="studio-form-card">
                    <h2 style="font-size: 1.8rem; font-weight: 800; margin-bottom: 0.5rem; text-align: center;">${title}</h2>
                    ${desc ? `<p style="color: var(--text-muted); text-align: center; margin-bottom: 1.5rem;">${desc}</p>` : ''}
                    <form onsubmit="event.preventDefault(); window.submitSyncrolumForm ? window.submitSyncrolumForm(this) : alert('Formulaire envoyé !');">
                      ${fields
                        .map(
                          (f: any) => `
                        <div class="studio-input-group">
                          <label class="studio-input-label">${f.label}</label>
                          <input type="${f.type || 'text'}" name="${f.name}" class="studio-input" ${f.required ? 'required' : ''} />
                        </div>
                      `,
                        )
                        .join('')}
                      <button type="submit" class="studio-btn-primary" style="width: 100%; margin-top: 0.5rem;">
                        ${c.submitText || 'Envoyer'}
                      </button>
                    </form>
                  </div>
                </div>
              </section>
            `;

          case 'faq':
            const fItems = Array.isArray(c.items) ? c.items : [];
            return `
              <section id="${sec.id}" class="studio-section">
                <div class="studio-container" style="max-width: 750px;">
                  <div style="text-align: center; margin-bottom: 2rem;">
                    <h2 style="font-size: 2rem; font-weight: 800;">${title}</h2>
                  </div>
                  ${fItems
                    .map(
                      (q: any) => `
                    <div class="studio-faq-item">
                      <div class="studio-faq-q">
                        <span>${q.question}</span>
                        <span class="studio-faq-arrow">▾</span>
                      </div>
                      <div class="studio-faq-a">${q.answer}</div>
                    </div>
                  `,
                    )
                    .join('')}
                </div>
              </section>
            `;

          case 'kpi_grid':
            const metrics = Array.isArray(c.metrics) ? c.metrics : [];
            return `
              <section id="${sec.id}" class="studio-section" style="padding: 2.5rem 0;">
                <div class="studio-container">
                  <h2 style="font-size: 1.6rem; font-weight: 800; margin-bottom: 1.5rem;">${title}</h2>
                  <div class="studio-kpi-grid">
                    ${metrics
                      .map(
                        (m: any) => `
                      <div class="studio-kpi-card">
                        <div style="font-size: 0.85rem; color: var(--text-muted); font-weight: 600;">${m.label}</div>
                        <div class="studio-kpi-val">${m.value}</div>
                        <div class="studio-kpi-badge">${m.delta}</div>
                      </div>
                    `,
                      )
                      .join('')}
                  </div>
                </div>
              </section>
            `;

          default:
            return `
              <section id="${sec.id}" class="studio-section">
                <div class="studio-container">
                  <h2 style="font-size: 1.8rem; font-weight: 800;">${title}</h2>
                  ${desc ? `<p style="color: var(--text-muted);">${desc}</p>` : ''}
                </div>
              </section>
            `;
        }
      })
      .join('\n');
  }
}
