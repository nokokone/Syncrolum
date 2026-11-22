// GET /api/public/widget/[widgetId]/loader.js — embeddable JS loader
export const runtime = 'nodejs';

import { type NextRequest } from 'next/server';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ widgetId: string }> },
): Promise<Response> {
  const { widgetId } = await params;

  const script = `
(function() {
  const widgetId = ${JSON.stringify(widgetId)};
  const host = window.location.origin;
  
  // Create launcher button
  const container = document.createElement('div');
  container.id = 'syncrolum-chat-root';
  container.style.position = 'fixed';
  container.style.bottom = '20px';
  container.style.right = '20px';
  container.style.zIndex = '999999';
  container.style.fontFamily = 'system-ui, -apple-system, sans-serif';

  const btn = document.createElement('button');
  btn.innerHTML = '💬';
  btn.style.width = '60px';
  btn.style.height = '60px';
  btn.style.borderRadius = '50%';
  btn.style.backgroundColor = '#0d9488';
  btn.style.color = '#ffffff';
  btn.style.fontSize = '26px';
  btn.style.border = 'none';
  btn.style.boxShadow = '0 4px 14px rgba(13, 148, 136, 0.4)';
  btn.style.cursor = 'pointer';
  btn.style.transition = 'transform 0.2s';
  btn.onmouseover = () => { btn.style.transform = 'scale(1.08)'; };
  btn.onmouseout = () => { btn.style.transform = 'scale(1)'; };

  // Create Popup Window
  const popup = document.createElement('div');
  popup.style.display = 'none';
  popup.style.position = 'absolute';
  popup.style.bottom = '75px';
  popup.style.right = '0';
  popup.style.width = '360px';
  popup.style.height = '480px';
  popup.style.backgroundColor = '#ffffff';
  popup.style.borderRadius = '16px';
  popup.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)';
  popup.style.border = '1px solid #e2e8f0';
  popup.style.flexDirection = 'column';
  popup.style.overflow = 'hidden';

  popup.innerHTML = \`
    <div style="background-color: #0d9488; color: #fff; padding: 16px; display: flex; justify-content: space-between; align-items: center;">
      <div>
        <h4 style="margin: 0; font-size: 15px; font-weight: 700;">Discutez avec nous</h4>
        <p style="margin: 2px 0 0; font-size: 12px; opacity: 0.9;">Nous répondons en quelques minutes</p>
      </div>
      <button id="syncrolum-chat-close" style="background: none; border: none; color: #fff; font-size: 20px; cursor: pointer;">&times;</button>
    </div>
    <div style="flex: 1; padding: 16px; overflow-y: auto; background-color: #f8fafc;" id="syncrolum-messages-area">
      <div style="background-color: #fff; padding: 12px 14px; border-radius: 12px; font-size: 13px; color: #1e293b; border: 1px solid #e2e8f0; margin-bottom: 12px; line-height: 1.4;">
        Bonjour ! 👋 Laissez-nous un message et nous vous répondrons directement par WhatsApp ou SMS.
      </div>
    </div>
    <form id="syncrolum-chat-form" style="padding: 12px; border-top: 1px solid #e2e8f0; background-color: #fff; display: flex; flex-direction: column; gap: 8px;">
      <input type="text" id="syncrolum-input-name" placeholder="Votre nom" required style="padding: 8px 10px; font-size: 13px; border: 1px solid #cbd5e1; border-radius: 8px; outline: none;" />
      <input type="tel" id="syncrolum-input-phone" placeholder="Numéro WhatsApp (ex: +225...)" required style="padding: 8px 10px; font-size: 13px; border: 1px solid #cbd5e1; border-radius: 8px; outline: none;" />
      <div style="display: flex; gap: 6px;">
        <input type="text" id="syncrolum-input-msg" placeholder="Votre message..." required style="flex: 1; padding: 8px 10px; font-size: 13px; border: 1px solid #cbd5e1; border-radius: 8px; outline: none;" />
        <button type="submit" style="background-color: #0d9488; color: #fff; border: none; padding: 8px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer;">Envoyer</button>
      </div>
    </form>
  \`;

  container.appendChild(popup);
  container.appendChild(btn);
  document.body.appendChild(container);

  let isOpen = false;
  btn.onclick = () => {
    isOpen = !isOpen;
    popup.style.display = isOpen ? 'flex' : 'none';
  };

  const closeBtn = popup.querySelector('#syncrolum-chat-close');
  if (closeBtn) closeBtn.onclick = () => { isOpen = false; popup.style.display = 'none'; };

  const form = popup.querySelector('#syncrolum-chat-form');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const fullName = popup.querySelector('#syncrolum-input-name').value;
      const phone = popup.querySelector('#syncrolum-input-phone').value;
      const message = popup.querySelector('#syncrolum-input-msg').value;

      try {
        await fetch(host + '/api/public/widget/' + widgetId, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fullName, phone, message, channel: 'WHATSAPP' })
        });
        const area = popup.querySelector('#syncrolum-messages-area');
        area.innerHTML += '<div style="background-color: #ccfbf1; padding: 10px 12px; border-radius: 12px; font-size: 13px; color: #0f766e; margin-top: 8px; text-align: right;">' + message + '</div>';
        area.innerHTML += '<div style="background-color: #f1f5f9; padding: 8px 12px; border-radius: 8px; font-size: 12px; color: #475569; margin-top: 8px;">✅ Message envoyé avec succès !</div>';
        form.reset();
      } catch (err) {
        alert('Erreur d\\'envoi du message');
      }
    };
  }
})();
  `.trim();

  return new Response(script, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
