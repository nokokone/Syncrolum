/**
 * SYNCROLUM AI STUDIO — Protocole de Synchronisation Visual Builder (Bridge Protocol)
 * Gère la communication bidirectionnelle sécurisée par postMessage entre le Workspace et l'iframe sandboxée.
 */

export type ParentToIframeMessage =
  | { type: 'TOGGLE_EDIT_MODE'; enabled: boolean }
  | { type: 'SELECT_NODE'; nodeId: string }
  | {
      type: 'UPDATE_NODE_CONTENT';
      nodeId: string;
      content: {
        text?: string | undefined;
        href?: string | undefined;
        src?: string | undefined;
        alt?: string | undefined;
      };
    }
  | { type: 'UPDATE_NODE_STYLE'; nodeId: string; styles: Record<string, string> }
  | { type: 'MOVE_SECTION'; fromIndex: number; toIndex: number }
  | { type: 'DUPLICATE_NODE'; nodeId: string }
  | { type: 'DELETE_NODE'; nodeId: string }
  | { type: 'INSERT_BLOCK'; block: any; index?: number | undefined }
  | { type: 'SYNCROLUM_NAVIGATE_PAGE'; path: string };

export type IframeToParentMessage =
  | { type: 'NODE_HOVERED'; nodeId: string; tag: string; label: string }
  | {
      type: 'NODE_SELECTED';
      nodeId: string;
      tag: string;
      text?: string | undefined;
      href?: string | undefined;
      src?: string | undefined;
      styles?: Record<string, string> | undefined;
      classes?: string | undefined;
    }
  | { type: 'INLINE_TEXT_CHANGED'; nodeId: string; newText: string }
  | {
      type: 'SYNCROLUM_RUNTIME_ERROR';
      error: {
        message: string;
        source?: string | undefined;
        lineno?: number | undefined;
        colno?: number | undefined;
      };
    }
  | { type: 'SYNCROLUM_PAGE_CHANGED'; path: string };

/**
 * Script injecté dans l'iframe sandboxée pour gérer le mode Visual Builder
 */
export function getVisualBuilderBridgeScript(): string {
  return `
    <style id="studio-bridge-styles">
      .studio-edit-mode [data-studio-node] {
        position: relative;
        cursor: pointer;
        transition: outline 0.15s ease;
      }
      .studio-edit-mode [data-studio-hover="true"] {
        outline: 2px dashed #0d9488 !important;
        outline-offset: 2px !important;
      }
      .studio-edit-mode [data-studio-selected="true"] {
        outline: 3px solid #0d9488 !important;
        outline-offset: 3px !important;
      }
      .studio-node-badge {
        position: absolute;
        top: -24px;
        left: 0;
        background-color: #0d9488;
        color: #ffffff;
        font-family: system-ui, sans-serif;
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 4px;
        pointer-events: none;
        z-index: 9999;
        display: none;
        white-space: nowrap;
        box-shadow: 0 2px 4px rgba(0,0,0,0.15);
      }
      .studio-edit-mode [data-studio-selected="true"] > .studio-node-badge {
        display: block !important;
      }
      [contenteditable="true"] {
        outline: 2px solid #14b8a6 !important;
        background: rgba(240, 253, 250, 0.4) !important;
      }
    </style>
    <script>
      (function() {
        var isEditMode = false;
        var selectedNode = null;

        function tagFriendlyName(tag, el) {
          var id = el.id || '';
          if (id.includes('hero')) return 'Section Hero';
          if (id.includes('feature')) return 'Fonctionnalités';
          if (id.includes('pricing')) return 'Tarifs';
          if (id.includes('testimonial')) return 'Témoignages';
          if (id.includes('faq')) return 'FAQ Accordéon';
          if (id.includes('form')) return 'Formulaire';
          if (tag === 'h1' || tag === 'h2' || tag === 'h3') return 'Titre (' + tag.toUpperCase() + ')';
          if (tag === 'p') return 'Paragraphe';
          if (tag === 'button' || tag === 'a') return 'Bouton / Lien';
          if (tag === 'img') return 'Image';
          return tag.toUpperCase();
        }

        // Survol
        document.addEventListener('mouseover', function(e) {
          if (!isEditMode) return;
          var target = e.target.closest('[id], section, article, h1, h2, h3, p, a, button, img, .studio-card');
          if (!target || target === document.body) return;
          target.setAttribute('data-studio-hover', 'true');
        }, true);

        document.addEventListener('mouseout', function(e) {
          var target = e.target.closest('[data-studio-hover]');
          if (target) target.removeAttribute('data-studio-hover');
        }, true);

        // Sélection au clic
        document.addEventListener('click', function(e) {
          if (!isEditMode) return;
          e.preventDefault();
          e.stopPropagation();

          var target = e.target.closest('[id], section, article, h1, h2, h3, p, a, button, img, .studio-card');
          if (!target || target === document.body) return;

          // Désélectionner les autres
          document.querySelectorAll('[data-studio-selected]').forEach(function(el) {
            el.removeAttribute('data-studio-selected');
          });

          target.setAttribute('data-studio-selected', 'true');
          selectedNode = target;

          var nodeId = target.id || target.getAttribute('data-node-id');
          if (!nodeId) {
            nodeId = 'node-' + Math.random().toString(36).substring(2, 9);
            target.setAttribute('data-node-id', nodeId);
          }

          // Ajouter badge si absent
          var badge = target.querySelector('.studio-node-badge');
          if (!badge) {
            badge = document.createElement('div');
            badge.className = 'studio-node-badge';
            badge.innerText = tagFriendlyName(target.tagName.toLowerCase(), target);
            target.appendChild(badge);
          }

          var computed = window.getComputedStyle(target);
          var styles = {
            color: computed.color,
            backgroundColor: computed.backgroundColor,
            fontSize: computed.fontSize,
            fontWeight: computed.fontWeight,
            textAlign: computed.textAlign,
            padding: computed.padding,
            borderRadius: computed.borderRadius
          };

          window.parent.postMessage({
            type: 'NODE_SELECTED',
            nodeId: nodeId,
            tag: target.tagName.toLowerCase(),
            text: (target.innerText || '').slice(0, 500),
            href: target.getAttribute('href') || undefined,
            src: target.getAttribute('src') || undefined,
            styles: styles,
            classes: target.className || ''
          }, '*');
        }, true);

        // Double clic pour édition de texte en ligne (contenteditable)
        document.addEventListener('dblclick', function(e) {
          if (!isEditMode) return;
          var textEl = e.target.closest('h1, h2, h3, h4, p, span, a, button');
          if (!textEl) return;

          textEl.setAttribute('contenteditable', 'true');
          textEl.focus();

          function onBlur() {
            textEl.removeAttribute('contenteditable');
            var nodeId = textEl.id || textEl.getAttribute('data-node-id');
            window.parent.postMessage({
              type: 'INLINE_TEXT_CHANGED',
              nodeId: nodeId,
              newText: textEl.innerText
            }, '*');
            textEl.removeEventListener('blur', onBlur);
          }
          textEl.addEventListener('blur', onBlur);
        }, true);

        // Écoute des ordres du parent Workspace
        window.addEventListener('message', function(event) {
          if (!event.data || typeof event.data !== 'object') return;
          var d = event.data;

          if (d.type === 'TOGGLE_EDIT_MODE') {
            isEditMode = !!d.enabled;
            if (isEditMode) {
              document.body.classList.add('studio-edit-mode');
            } else {
              document.body.classList.remove('studio-edit-mode');
              document.querySelectorAll('[data-studio-selected]').forEach(function(el) {
                el.removeAttribute('data-studio-selected');
              });
            }
          }

          if (d.type === 'SELECT_NODE' && d.nodeId) {
            var el = document.getElementById(d.nodeId) || document.querySelector('[data-node-id="' + d.nodeId + '"]');
            if (el) {
              document.querySelectorAll('[data-studio-selected]').forEach(function(node) {
                node.removeAttribute('data-studio-selected');
              });
              el.setAttribute('data-studio-selected', 'true');
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }

          if (d.type === 'UPDATE_NODE_CONTENT' && d.nodeId && d.content) {
            var el = document.getElementById(d.nodeId) || document.querySelector('[data-node-id="' + d.nodeId + '"]');
            if (el) {
              if (d.content.text !== undefined) el.innerText = d.content.text;
              if (d.content.href !== undefined && el.tagName.toLowerCase() === 'a') el.setAttribute('href', d.content.href);
              if (d.content.src !== undefined && el.tagName.toLowerCase() === 'img') el.setAttribute('src', d.content.src);
              if (d.content.alt !== undefined && el.tagName.toLowerCase() === 'img') el.setAttribute('alt', d.content.alt);
            }
          }

          if (d.type === 'UPDATE_NODE_STYLE' && d.nodeId && d.styles) {
            var el = document.getElementById(d.nodeId) || document.querySelector('[data-node-id="' + d.nodeId + '"]');
            if (el) {
              for (var key in d.styles) {
                el.style[key] = d.styles[key];
              }
            }
          }
        });
      })();
    </script>
  `;
}
