/**
 * SYNCROLUM AI STUDIO — Générateur de Projets Complets
 * Produit l'arbre sémantique AST et le code source complet (HTML/CSS/JS)
 */

import { generateAiCompletion } from './provider';
import { healAndSanitizeBundle } from './code-healing';
import type {
  AiPromptAnalysis,
  DesignDna,
  GeneratedProjectBundle,
  LayoutNode,
  PageLayoutTree,
} from '../types';

export function buildFallbackLayoutTree(title: string, analysis: AiPromptAnalysis): PageLayoutTree {
  const dna = analysis.designDna;

  const nodes: LayoutNode[] = [
    {
      id: 'node-hero-1',
      type: 'hero',
      title: analysis.suggestedName,
      tagline: analysis.tagline,
      description: analysis.summary,
      contentJson: {
        ctaPrimaryText: 'Démarrer Maintenant',
        ctaPrimaryUrl: '#pricing',
        ctaSecondaryText: 'En savoir plus',
        ctaSecondaryUrl: '#features',
        badge: 'Nouveau • Propulsé par Syncrolum',
      },
    },
    {
      id: 'node-features-1',
      type: 'features',
      title: 'Des Fonctionnalités Conçues Pour Votre Réussite',
      tagline: 'Efficacité & Conversion',
      contentJson: {
        items: [
          {
            title: 'Performance Maximale',
            description: 'Expérience utilisateur ultra-rapide optimisée pour mobile et ordinateur.',
            icon: 'Zap',
          },
          {
            title: 'Intégration CRM Immédiate',
            description:
              'Capture automatique de vos leads et synchronisation instantanée de vos contacts.',
            icon: 'Users',
          },
          {
            title: 'Paiements Sécurisés',
            description:
              'Acceptez Mobile Money (Wave, Orange, MTN) et Cartes bancaires sans friction.',
            icon: 'ShieldCheck',
          },
        ],
      },
    },
    {
      id: 'node-pricing-1',
      type: 'pricing',
      title: 'Des Tarifs Clairs et Transparents',
      tagline: 'Choisissez votre formule',
      contentJson: {
        tiers: [
          {
            name: 'Formule Démarrage',
            price: '15 000 XOF',
            period: '/mois',
            features: ['Accès complet aux modules', 'Support standard', '1 domaine inclus'],
            highlighted: false,
          },
          {
            name: 'Formule Croissance',
            price: '35 000 XOF',
            period: '/mois',
            features: [
              'Tout de la formule Démarrage',
              'Support prioritaire 24/7',
              'Intégrations CRM & Paiements illimitées',
            ],
            highlighted: true,
          },
        ],
      },
    },
    {
      id: 'node-testimonials-1',
      type: 'testimonials',
      title: 'Ce que disent nos clients',
      contentJson: {
        items: [
          {
            author: 'Awa Traoré',
            role: 'Entrepreneure & Directrice Réseau',
            quote:
              'Une solution d’une efficacité redoutable. Mes taux de conversion ont doublé en 30 jours.',
            rating: 5,
          },
          {
            author: 'Mamadou Diallo',
            role: 'Fondateur Agence E-commerce',
            quote:
              'L’intégration avec Wave et Orange Money a fait toute la différence pour mes clients locaux.',
            rating: 5,
          },
        ],
      },
    },
    {
      id: 'node-form-1',
      type: 'form',
      title: 'Passez à l’Action Dès Aujourd’hui',
      tagline: 'Contactez notre équipe',
      contentJson: {
        buttonText: 'Envoyer ma demande',
        fields: ['Nom complet', 'Adresse email', 'Numéro WhatsApp'],
      },
    },
    {
      id: 'node-footer-1',
      type: 'footer',
      title: analysis.suggestedName,
      contentJson: {
        copyright: `© ${new Date().getFullYear()} ${analysis.suggestedName}. Tous droits réservés.`,
      },
    },
  ];

  return {
    version: '1.0',
    nodes,
  };
}

export function compileLayoutTreeToHtml(
  tree: PageLayoutTree,
  dna: DesignDna,
): { html: string; css: string; js: string } {
  let sectionsHtml = '';

  for (const node of tree.nodes) {
    if (node.type === 'hero') {
      sectionsHtml += `
      <section data-studio-id="${node.id}" class="relative pt-24 pb-20 px-6 text-center overflow-hidden border-b border-slate-100">
        <div class="max-w-4xl mx-auto">
          ${node.contentJson?.badge ? `<span class="inline-block px-3 py-1 mb-6 text-xs font-semibold tracking-wide text-teal-800 bg-teal-50 border border-teal-200 rounded-full">${node.contentJson.badge}</span>` : ''}
          <h1 class="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 mb-6 leading-tight">
            ${node.title || ''}
          </h1>
          <p class="text-lg sm:text-xl text-slate-600 mb-10 max-w-2xl mx-auto leading-relaxed">
            ${node.description || node.tagline || ''}
          </p>
          <div class="flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href="${node.contentJson?.ctaPrimaryUrl || '#contact'}" class="w-full sm:w-auto px-8 py-4 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-lg transition-all duration-200 hover:-translate-y-0.5">
              ${node.contentJson?.ctaPrimaryText || 'Commencer'}
            </a>
            ${
              node.contentJson?.ctaSecondaryText
                ? `
            <a href="${node.contentJson?.ctaSecondaryUrl || '#features'}" class="w-full sm:w-auto px-8 py-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold rounded-xl transition">
              ${node.contentJson.ctaSecondaryText}
            </a>`
                : ''
            }
          </div>
        </div>
      </section>`;
    } else if (node.type === 'features') {
      const items = node.contentJson?.items || [];
      sectionsHtml += `
      <section data-studio-id="${node.id}" id="features" class="py-20 px-6 bg-slate-50 border-b border-slate-100">
        <div class="max-w-6xl mx-auto">
          <div class="text-center mb-16">
            <h2 class="text-3xl font-bold text-slate-900 mb-4">${node.title || 'Fonctionnalités Clés'}</h2>
            <p class="text-slate-600 max-w-xl mx-auto">${node.tagline || ''}</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            ${items
              .map(
                (it: any) => `
              <div class="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
                <div class="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-6 font-bold text-xl">
                  ✓
                </div>
                <h3 class="text-xl font-bold text-slate-900 mb-3">${it.title}</h3>
                <p class="text-slate-600 text-sm leading-relaxed">${it.description}</p>
              </div>
            `,
              )
              .join('')}
          </div>
        </div>
      </section>`;
    } else if (node.type === 'pricing') {
      const tiers = node.contentJson?.tiers || [];
      sectionsHtml += `
      <section data-studio-id="${node.id}" id="pricing" class="py-20 px-6 bg-white border-b border-slate-100">
        <div class="max-w-5xl mx-auto">
          <div class="text-center mb-16">
            <h2 class="text-3xl font-bold text-slate-900 mb-4">${node.title || 'Tarifs'}</h2>
            <p class="text-slate-600 max-w-xl mx-auto">${node.tagline || ''}</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            ${tiers
              .map(
                (t: any) => `
              <div class="rounded-2xl p-8 border ${t.highlighted ? 'border-teal-500 ring-2 ring-teal-500/20 bg-teal-50/20' : 'border-slate-200 bg-white'} shadow-sm flex flex-col justify-between">
                <div>
                  <h3 class="text-lg font-bold text-slate-900">${t.name}</h3>
                  <div class="mt-4 mb-6">
                    <span class="text-4xl font-extrabold text-slate-900">${t.price}</span>
                    <span class="text-slate-500 text-sm">${t.period || ''}</span>
                  </div>
                  <ul class="space-y-3 mb-8 text-sm text-slate-600">
                    ${(t.features || []).map((f: string) => `<li class="flex items-center gap-2"><span class="text-teal-600 font-bold">✓</span> ${f}</li>`).join('')}
                  </ul>
                </div>
                <button class="w-full py-3.5 px-6 font-bold rounded-xl transition ${t.highlighted ? 'bg-teal-600 text-white hover:bg-teal-700' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'}">
                  Sélectionner cette offre
                </button>
              </div>
            `,
              )
              .join('')}
          </div>
        </div>
      </section>`;
    } else if (node.type === 'testimonials') {
      const items = node.contentJson?.items || [];
      sectionsHtml += `
      <section data-studio-id="${node.id}" class="py-20 px-6 bg-slate-50 border-b border-slate-100">
        <div class="max-w-5xl mx-auto">
          <h2 class="text-3xl font-bold text-center text-slate-900 mb-12">${node.title || 'Témoignages'}</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            ${items
              .map(
                (it: any) => `
              <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div class="flex text-amber-400 mb-3">★★★★★</div>
                <p class="text-slate-700 italic text-sm mb-4">"${it.quote}"</p>
                <div class="font-bold text-slate-900 text-sm">${it.author}</div>
                <div class="text-xs text-slate-500">${it.role}</div>
              </div>
            `,
              )
              .join('')}
          </div>
        </div>
      </section>`;
    } else if (node.type === 'form') {
      sectionsHtml += `
      <section data-studio-id="${node.id}" id="contact" class="py-20 px-6 bg-white border-b border-slate-100">
        <div class="max-w-xl mx-auto bg-slate-50 p-8 rounded-3xl border border-slate-200">
          <div class="text-center mb-8">
            <h2 class="text-2xl font-bold text-slate-900">${node.title || 'Contactez-nous'}</h2>
            <p class="text-slate-600 text-sm mt-1">${node.tagline || 'Remplissez le formulaire ci-dessous'}</p>
          </div>
          <form class="space-y-4" onsubmit="event.preventDefault(); alert('Merci ! Votre demande a été transmise avec succès.');">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Nom Complet</label>
              <input type="text" required placeholder="Votre nom" class="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-teal-500" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Adresse Email</label>
              <input type="email" required placeholder="nom@exemple.com" class="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-teal-500" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Numéro WhatsApp</label>
              <input type="tel" placeholder="+225 07..." class="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-teal-500" />
            </div>
            <button type="submit" class="w-full py-3.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl transition shadow">
              ${node.contentJson?.buttonText || 'Valider et continuer'}
            </button>
          </form>
        </div>
      </section>`;
    } else if (node.type === 'footer') {
      sectionsHtml += `
      <footer data-studio-id="${node.id}" class="py-12 px-6 bg-white text-center text-xs text-slate-500 border-t border-slate-100">
        <div class="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div class="font-bold text-slate-900 text-sm">${node.title}</div>
          <div>${node.contentJson?.copyright || ''}</div>
          <div class="flex gap-4">
            <a href="#" class="hover:text-teal-600">Confidentialité</a>
            <a href="#" class="hover:text-teal-600">Conditions</a>
          </div>
        </div>
      </footer>`;
    }
  }

  const css = `
    /* Styles générés par Syncrolum AI Studio */
    :root {
      --studio-primary: ${dna.primaryColor};
      --studio-secondary: ${dna.secondaryColor};
      --studio-font: ${dna.fontFamily};
    }
    body {
      font-family: var(--studio-font);
      color: #0f172a;
      background-color: #ffffff;
      margin: 0;
      padding: 0;
    }
  `;

  const js = `
    // Scripts interactifs Syncrolum AI Studio
    console.log('[Syncrolum AI Studio] Page interactive prête.');
  `;

  return {
    html: sectionsHtml,
    css,
    js,
  };
}

export async function generateProjectBundle(
  analysis: AiPromptAnalysis,
): Promise<GeneratedProjectBundle> {
  const pages: GeneratedProjectBundle['pages'] = [];
  const files: GeneratedProjectBundle['files'] = [];

  for (const p of analysis.pages) {
    const layoutTree = buildFallbackLayoutTree(p.title, analysis);
    pages.push({
      title: p.title,
      slug: p.slug,
      isHomePage: p.isHomePage,
      layoutTree,
      seoTitle: `${p.title} | ${analysis.suggestedName}`,
      seoDescription: analysis.summary,
    });

    const compiled = compileLayoutTreeToHtml(layoutTree, analysis.designDna);
    const healed = healAndSanitizeBundle(compiled.html, compiled.css, compiled.js);

    const fileName = p.isHomePage ? 'index.html' : `${p.slug}.html`;
    files.push({
      path: fileName,
      content: healed.html,
      fileType: 'html',
    });
  }

  // Fichiers CSS et JS partagés
  files.push({
    path: 'styles.css',
    content: `/* Feuille de style principale */\n:root {\n  --primary: ${analysis.designDna.primaryColor};\n}\nbody { font-family: Inter, sans-serif; }`,
    fileType: 'css',
  });

  files.push({
    path: 'app.js',
    content: `// Logique applicative\nconsole.log('[Syncrolum] Projet initialisé avec succès');`,
    fileType: 'js',
  });

  return {
    pages,
    files,
    designDna: analysis.designDna,
  };
}
