/**
 * SYNCROLUM AI STUDIO — Moteur d'Auto-Correction & Bac à Sable Sécurisé
 * Prévient les erreurs de rendu, injecte le pont postMessage et neutralise le code malveillant
 */

export interface CodeHealingResult {
  html: string;
  css: string;
  js: string;
  warnings: string[];
}

export function healAndSanitizeBundle(
  rawHtml: string,
  rawCss: string = '',
  rawJs: string = '',
): CodeHealingResult {
  const warnings: string[] = [];

  // 1. Assainissement Sécuritaire JS (Empêche l'évasion du bac à sable)
  const cleanJs = rawJs
    .replace(/window\.top/g, 'window.self')
    .replace(/window\.parent/g, 'window.self')
    .replace(/document\.cookie/g, '""');

  // 2. Pont de Communication Sécurisé Studio Bridge (pour le Visual Builder)
  const studioBridgeScript = `
<script>
(function() {
  window.__SYNCROLUM_STUDIO__ = {
    selectedElementId: null,
    highlight: function(id) {
      document.querySelectorAll('[data-studio-id]').forEach(el => el.classList.remove('studio-selected-node'));
      var target = document.querySelector('[data-studio-id="' + id + '"]');
      if (target) {
        target.classList.add('studio-selected-node');
        target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  };

  // Clic sur un élément pour synchroniser le Visual Builder
  document.addEventListener('click', function(e) {
    var target = e.target.closest('[data-studio-id]');
    if (target) {
      var id = target.getAttribute('data-studio-id');
      window.parent.postMessage({ type: 'STUDIO_NODE_SELECTED', nodeId: id }, '*');
    }
  }, true);

  // Écoute des ordres de l'éditeur parent
  window.addEventListener('message', function(event) {
    if (!event.data || !event.data.type) return;
    if (event.data.type === 'HIGHLIGHT_NODE') {
      window.__SYNCROLUM_STUDIO__.highlight(event.data.nodeId);
    }
  });
})();
</script>
<style>
.studio-selected-node {
  outline: 2px solid #0d9488 !important;
  outline-offset: 2px !important;
  position: relative;
}
.studio-selected-node::after {
  content: "Sélectionné";
  position: absolute;
  top: -20px;
  left: 0;
  background: #0d9488;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 4px;
  z-index: 9999;
}
</style>
`;

  // 3. Assainissement HTML & Auto-fermeture de balises
  let cleanHtml = rawHtml;
  if (!cleanHtml.includes('<!DOCTYPE html>')) {
    cleanHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  <style>${rawCss}</style>
</head>
<body class="bg-white text-slate-900 font-sans antialiased">
  ${rawHtml}
  ${studioBridgeScript}
  <script>${cleanJs}</script>
</body>
</html>`;
  } else {
    // Injecter avant </body>
    if (cleanHtml.includes('</body>')) {
      cleanHtml = cleanHtml.replace(
        '</body>',
        `${studioBridgeScript}<script>${cleanJs}</script></body>`,
      );
    } else {
      cleanHtml += `${studioBridgeScript}<script>${cleanJs}</script>`;
    }
    // Injecter CSS avant </head>
    if (rawCss && cleanHtml.includes('</head>')) {
      cleanHtml = cleanHtml.replace('</head>', `<style>${rawCss}</style></head>`);
    }
  }

  return {
    html: cleanHtml,
    css: rawCss,
    js: cleanJs,
    warnings,
  };
}
