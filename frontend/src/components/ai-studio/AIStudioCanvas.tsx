'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Monitor,
  Tablet,
  Smartphone,
  RefreshCw,
  ExternalLink,
  Plus,
  Layers,
  ChevronDown,
} from 'lucide-react';

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';

export function AIStudioCanvas({
  pages,
  activePageSlug,
  onSelectPage,
  compiledHtml,
  onNodeSelected,
  selectedNodeId,
}: {
  pages: Array<{ id: string; title: string; slug: string; isHomePage: boolean }>;
  activePageSlug: string;
  onSelectPage: (slug: string) => void;
  compiledHtml: string;
  onNodeSelected: (node: { id: string; tag: string; text?: string; classes?: string } | null) => void;
  selectedNodeId: string | null;
}) {
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [isReloading, setIsReloading] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Inject postMessage script into HTML for visual selection
  const enhancedHtml = `
    ${compiledHtml}
    <style>
      [data-syncrolum-selected="true"] {
        outline: 3px solid #0d9488 !important;
        outline-offset: 2px !important;
        position: relative !important;
      }
      [data-syncrolum-hover="true"] {
        outline: 2px dashed #14b8a6 !important;
        outline-offset: 2px !important;
        cursor: pointer !important;
      }
    </style>
    <script>
      (function() {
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
          e.preventDefault();
          e.stopPropagation();
          var target = e.target;
          if (!target) return;
          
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
  `;

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.data?.type === 'SYNCROLUM_NODE_CLICKED') {
        onNodeSelected({
          id: event.data.nodeId,
          tag: event.data.tag,
          text: event.data.text,
          classes: event.data.classes,
        });
      }
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onNodeSelected]);

  function handleReload() {
    setIsReloading(true);
    if (iframeRef.current) {
      iframeRef.current.srcdoc = enhancedHtml;
    }
    setTimeout(() => setIsReloading(false), 500);
  }

  const viewportWidths: Record<ViewportMode, string> = {
    desktop: 'w-full',
    tablet: 'w-[768px]',
    mobile: 'w-[375px]',
  };

  return (
    <div className="flex flex-1 flex-col h-full bg-slate-100 overflow-hidden">
      {/* Top Controls Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 shrink-0">
        {/* Page Switcher */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <Layers className="h-4 w-4 text-slate-400 mr-1" />
          {pages.map((p) => {
            const isActive = p.slug === activePageSlug;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPage(p.slug)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {p.title}
              </button>
            );
          })}
        </div>

        {/* Viewport Modes */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            className={`p-1.5 rounded-lg transition ${
              viewport === 'desktop'
                ? 'bg-white text-teal-700 shadow-2xs font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Desktop (100%)"
          >
            <Monitor className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewport('tablet')}
            className={`p-1.5 rounded-lg transition ${
              viewport === 'tablet'
                ? 'bg-white text-teal-700 shadow-2xs font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Tablette (768px)"
          >
            <Tablet className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            className={`p-1.5 rounded-lg transition ${
              viewport === 'mobile'
                ? 'bg-white text-teal-700 shadow-2xs font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Mobile (375px)"
          >
            <Smartphone className="h-4 w-4" />
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleReload}
            className={`p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition ${
              isReloading ? 'animate-spin text-teal-600' : ''
            }`}
            title="Rafraîchir le rendu"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Frame Canvas Area */}
      <div className="flex-1 overflow-auto p-4 flex items-center justify-center">
        <div
          className={`h-full transition-all duration-300 bg-white rounded-2xl shadow-lg border border-slate-300 overflow-hidden flex flex-col ${viewportWidths[viewport]}`}
        >
          {/* Browser Address Mock Bar for Mobile / Tablet */}
          {viewport !== 'desktop' && (
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1.5 shrink-0">
              <div className="flex gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <div className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </div>
              <div className="flex-1 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-[10px] text-slate-500 text-center font-mono truncate">
                https://syncrolum.ai/preview
              </div>
            </div>
          )}

          <iframe
            ref={iframeRef}
            srcDoc={enhancedHtml}
            title="Visual Canvas Preview"
            className="w-full flex-1 border-0 bg-white"
            sandbox="allow-scripts allow-forms allow-same-origin"
          />
        </div>
      </div>
    </div>
  );
}
