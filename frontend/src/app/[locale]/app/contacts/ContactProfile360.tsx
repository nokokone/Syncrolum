'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Phone,
  Mail,
  MapPin,
  Tag,
  ShoppingBag,
  CreditCard,
  CheckCircle,
  Send,
  Loader2,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import {
  fetchContactProfile360,
  sendContactMessage,
  addContactTag,
  updateContactStage,
  type ContactProfileData,
} from '@/app/actions/contact-profile';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';

interface ContactProfile360Props {
  isOpen: boolean;
  onClose: () => void;
  contactId: string;
  organizationId?: string;
}

export default function ContactProfile360({
  isOpen,
  onClose,
  contactId,
  organizationId = '',
}: ContactProfile360Props) {
  const [profile, setProfile] = useState<ContactProfileData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [messageInput, setMessageInput] = useState<string>('');
  const [activeChannel, setActiveChannel] = useState<'SMS' | 'EMAIL'>('SMS');
  const [sending, setSending] = useState<boolean>(false);

  const [newTagInput, setNewTagInput] = useState<string>('');
  const [showAddTag, setShowAddTag] = useState<boolean>(false);
  const [addingTag, setAddingTag] = useState<boolean>(false);

  const chatBottomRef = useRef<HTMLDivElement>(null);

  const loadData = async () => {
    if (!contactId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchContactProfile360(organizationId, contactId);
      if (res.success && res.data) {
        setProfile(res.data);
      } else {
        setError(res.error || 'Impossible de charger le profil.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && contactId) {
      loadData();
    }
  }, [isOpen, contactId, organizationId]);

  useEffect(() => {
    if (profile?.communications) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [profile?.communications]);

  const handleSendMessage = async () => {
    if (!messageInput.trim() || sending) return;
    setSending(true);
    try {
      const res = await sendContactMessage(organizationId, contactId, activeChannel, messageInput);
      if (res.success) {
        setMessageInput('');
        await loadData();
      } else {
        alert(res.error || "Erreur lors de l'envoi du message.");
      }
    } catch {
      alert("Erreur réseau lors de l'envoi.");
    } finally {
      setSending(false);
    }
  };

  const handleAddTag = async () => {
    if (!newTagInput.trim() || addingTag) return;
    setAddingTag(true);
    try {
      const res = await addContactTag(organizationId, contactId, newTagInput);
      if (res.success && res.tags) {
        setProfile((prev) => (prev ? { ...prev, tags: res.tags || prev.tags } : null));
        setNewTagInput('');
        setShowAddTag(false);
      }
    } finally {
      setAddingTag(false);
    }
  };

  const handleStageChange = async (newStage: string) => {
    if (!profile) return;
    const res = await updateContactStage(organizationId, contactId, newStage);
    if (res.success && res.stage) {
      setProfile((prev) => (prev ? { ...prev, stage: res.stage || newStage } : null));
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#0E1512]/60 backdrop-blur-xs z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Panneau coulissant pleine largeur (90vw) pour le triple affichage */}
      <div className="fixed inset-y-0 right-0 w-full max-w-[95vw] xl:max-w-[1240px] bg-[#F4F1EA] shadow-2xl z-50 flex flex-col transform transition-transform duration-300 border-s border-[#E3DDD2]">
        {/* Header Global */}
        <div className="px-6 py-4 bg-white border-b border-[#E3DDD2] flex items-center justify-between shadow-2xs z-10 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-[14px] bg-[#0E1512] text-[#1FD67A] font-mono font-bold flex items-center justify-center text-base border border-[#1F2B26]">
              {profile ? profile.name.substring(0, 2).toUpperCase() : '...'}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-[#0E1512] leading-tight tracking-tight">
                  {profile?.name || 'Chargement...'}
                </h2>
                {profile && (
                  <select
                    value={profile.stage}
                    onChange={(e) => handleStageChange(e.target.value)}
                    className="text-xs font-semibold text-[#0E1512] bg-[#FAF8F4] border border-[#E3DDD2] rounded-[8px] px-2.5 py-1 tracking-wide cursor-pointer hover:bg-white transition"
                  >
                    <option value="LEAD">LEAD</option>
                    <option value="LEAD_CHAUD">LEAD CHAUD</option>
                    <option value="PROSPECT">PROSPECT</option>
                    <option value="CUSTOMER">CLIENT</option>
                    <option value="CHURNED">PERDU</option>
                  </select>
                )}
              </div>
              <p className="text-xs text-[#6E7A74] mt-0.5 font-mono">
                {profile?.phone} • {profile?.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handleStageChange('CUSTOMER')}
              className="px-3.5 py-1.5 bg-[#1FD67A]/15 text-[#0B5D35] font-semibold text-xs rounded-[10px] border border-[#1FD67A]/40 hover:bg-[#1FD67A]/25 transition shadow-2xs"
            >
              Convertir en Partenaire
            </button>
            <button
              onClick={loadData}
              title="Rafraîchir"
              className="p-2 text-[#6E7A74] hover:text-[#0E1512] hover:bg-[#FAF8F4] rounded-[10px] transition"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-[#6E7A74] hover:text-[#0E1512] hover:bg-[#FAF8F4] rounded-[10px] transition"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* État de chargement / erreur */}
        {loading && !profile ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-[#6E7A74]">
            <Loader2 size={36} className="animate-spin text-[#0B5D35] mb-3" />
            <p className="font-semibold text-sm text-[#0E1512]">
              Chargement de la Fiche Contact 360°...
            </p>
          </div>
        ) : error && !profile ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-rose-600">
            <p className="font-bold text-base mb-2">Erreur</p>
            <p className="text-sm text-[#6E7A74] mb-4">{error}</p>
            <button onClick={loadData} className={`${BUTTON_CLASSES.primary} px-4 py-2 text-xs`}>
              Réessayer
            </button>
          </div>
        ) : (
          /* Grille Triple Panneau (Standard Syncrolum V2 Ivoire) */
          <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
            {/* ══════════════════════════════════════════════════════════════ */}
            {/* COLONNE 1 : Identité & Segmentation                           */}
            {/* ══════════════════════════════════════════════════════════════ */}
            <div className="w-full lg:w-1/4 bg-white border-r border-[#E3DDD2] overflow-y-auto p-6 flex flex-col gap-8 shrink-0">
              <section>
                <h3 className="text-xs font-bold text-[#6E7A74] uppercase tracking-wider mb-4">
                  Coordonnées
                </h3>
                <div className="space-y-4 text-xs font-medium text-[#0E1512]">
                  <div className="flex items-center gap-3">
                    <Phone size={16} className="text-[#6E7A74] shrink-0" />
                    <span className="truncate">{profile?.phone || 'Non renseigné'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail size={16} className="text-[#6E7A74] shrink-0" />
                    <span className="truncate">{profile?.email || 'Non renseigné'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPin size={16} className="text-[#6E7A74] shrink-0" />
                    <span className="truncate">{profile?.location || 'Non renseignée'}</span>
                  </div>
                </div>
              </section>

              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-[#6E7A74] uppercase tracking-wider">
                    Segmentation
                  </h3>
                  <span className="text-[11px] font-mono text-[#6E7A74]">
                    {profile?.tags.length || 0} tag(s)
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {profile?.tags.map((tag) => (
                    <span
                      key={tag}
                      className="flex items-center gap-1.5 px-2.5 py-1 bg-[#FAF8F4] text-[#0E1512] text-xs font-semibold rounded-[8px] border border-[#E3DDD2]"
                    >
                      <Tag size={12} className="text-[#0B5D35]" /> {tag}
                    </span>
                  ))}

                  {showAddTag ? (
                    <div className="flex items-center gap-1 mt-1">
                      <input
                        type="text"
                        value={newTagInput}
                        onChange={(e) => setNewTagInput(e.target.value)}
                        placeholder="Nouveau tag..."
                        className="px-2 py-1 text-xs bg-[#FAF8F4] border border-[#0E1512] rounded-[8px] text-[#0E1512] focus:outline-none w-28"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddTag();
                          if (e.key === 'Escape') setShowAddTag(false);
                        }}
                        autoFocus
                      />
                      <button
                        onClick={handleAddTag}
                        disabled={addingTag}
                        className="px-2 py-1 bg-[#0E1512] text-[#1FD67A] text-xs font-bold rounded-[8px]"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowAddTag(true)}
                      className="px-2.5 py-1 bg-white text-[#6E7A74] text-xs font-semibold rounded-[8px] border border-dashed border-[#E3DDD2] hover:bg-[#FAF8F4] hover:text-[#0E1512] transition"
                    >
                      + Ajouter tag
                    </button>
                  )}
                </div>
              </section>
            </div>

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* COLONNE 2 : Le Fil Omnicanal                                 */}
            {/* ══════════════════════════════════════════════════════════════ */}
            <div className="w-full lg:w-2/4 flex flex-col bg-[#FAF8F4] border-r border-[#E3DDD2]">
              <div className="px-6 py-3 border-b border-[#E3DDD2] bg-white flex justify-between items-center shadow-2xs z-10 shrink-0">
                <h3 className="text-sm font-bold text-[#0E1512]">Fil de Conversation Unifié</h3>
                <span className="text-xs text-[#6E7A74] font-mono">
                  {profile?.communications.length || 0} interaction(s)
                </span>
              </div>

              {/* Messages & Événements Système */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {profile?.communications.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-[#6E7A74] text-xs">
                    <p>Aucun message ou interaction enregistrée.</p>
                  </div>
                ) : (
                  profile?.communications.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.type === 'SMS_OUT' || msg.type === 'EMAIL_OUT'
                          ? 'items-end'
                          : msg.type === 'SYSTEM'
                            ? 'items-center'
                            : 'items-start'
                      }`}
                    >
                      {msg.type === 'SYSTEM' ? (
                        <div className="px-4 py-1.5 bg-white border border-[#E3DDD2] rounded-full text-[11px] font-semibold text-[#0E1512] uppercase tracking-wider flex items-center gap-2 shadow-2xs">
                          <CreditCard size={12} className="text-[#0B5D35]" />
                          <span>{msg.text}</span>
                          <span className="text-[#6E7A74] font-mono">• {msg.date}</span>
                        </div>
                      ) : (
                        <div
                          className={`max-w-[85%] p-4 rounded-[16px] shadow-2xs text-xs font-medium ${
                            msg.type.includes('OUT')
                              ? 'bg-[#0E1512] text-[#F4F1EA] rounded-tr-xs border border-[#1F2B26]'
                              : 'bg-white border border-[#E3DDD2] text-[#0E1512] rounded-tl-xs'
                          }`}
                        >
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] mt-2 font-mono ${
                              msg.type.includes('OUT') ? 'text-[#9AA6A0]' : 'text-[#6E7A74]'
                            }`}
                          >
                            {msg.type.includes('SMS') ? (
                              <>
                                <Smartphone className="h-3 w-3 inline text-[#1FD67A]" /> SMS
                              </>
                            ) : (
                              <>
                                <Mail className="h-3 w-3 inline text-[#1FD67A]" /> EMAIL
                              </>
                            )}{' '}
                            • {msg.date}
                          </span>
                        </div>
                      )}
                    </div>
                  ))
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Compositeur Omnicanal */}
              <div className="p-4 bg-white border-t border-[#E3DDD2] shrink-0">
                <div className="flex items-center gap-2 mb-3">
                  <button
                    onClick={() => setActiveChannel('SMS')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full transition ${
                      activeChannel === 'SMS'
                        ? 'bg-[#0E1512] text-[#1FD67A]'
                        : 'bg-[#FAF8F4] text-[#6E7A74] border border-[#E3DDD2] hover:bg-white hover:text-[#0E1512]'
                    }`}
                  >
                    <Smartphone className="h-3.5 w-3.5" /> SMS
                  </button>
                  <button
                    onClick={() => setActiveChannel('EMAIL')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full transition ${
                      activeChannel === 'EMAIL'
                        ? 'bg-[#0E1512] text-[#1FD67A]'
                        : 'bg-[#FAF8F4] text-[#6E7A74] border border-[#E3DDD2] hover:bg-white hover:text-[#0E1512]'
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5" /> Email
                  </button>
                </div>
                <div className="relative">
                  <textarea
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder={`Répondre par ${activeChannel} (Entrée pour envoyer)...`}
                    className="w-full ps-4 pe-12 py-3 bg-[#FAF8F4] border border-[#E3DDD2] rounded-[12px] text-xs focus:bg-white focus:border-[#0E1512] focus:outline-none transition resize-none h-24 text-[#0E1512]"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={sending || !messageInput.trim()}
                    className={`${BUTTON_CLASSES.primary} absolute bottom-3 end-3 p-2 rounded-[8px]`}
                    title="Envoyer le message"
                  >
                    {sending ? (
                      <Loader2 size={16} className="animate-spin text-[#0E1512]" />
                    ) : (
                      <Send size={16} />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* COLONNE 3 : Commerce & Historique                            */}
            {/* ══════════════════════════════════════════════════════════════ */}
            <div className="w-full lg:w-1/4 bg-white overflow-y-auto p-6 flex flex-col gap-8 shrink-0">
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-[#6E7A74] uppercase tracking-wider">
                    Paiements &amp; Achats
                  </h3>
                  <span className="px-2 py-0.5 bg-[#1FD67A]/15 text-[#0B5D35] text-[11px] font-mono font-bold rounded-[6px] border border-[#1FD67A]/30">
                    {profile?.totalValue || '0 XOF'}
                  </span>
                </div>

                <div className="space-y-3">
                  {profile?.orders.length === 0 ? (
                    <p className="text-xs text-[#6E7A74] py-3 text-center border border-dashed border-[#E3DDD2] rounded-[12px]">
                      Aucune commande enregistrée
                    </p>
                  ) : (
                    profile?.orders.map((order) => (
                      <div
                        key={order.id}
                        className="p-4 bg-[#FAF8F4] border border-[#E3DDD2] rounded-[12px] relative overflow-hidden shadow-2xs"
                      >
                        <div
                          className={`absolute top-0 right-0 w-1.5 h-full ${
                            order.status === 'PAID' ? 'bg-[#1FD67A]' : 'bg-amber-400'
                          }`}
                        />
                        <div className="flex items-center gap-2 mb-1">
                          <ShoppingBag size={14} className="text-[#6E7A74]" />
                          <p className="font-bold text-[#0E1512] text-xs truncate">
                            {order.product}
                          </p>
                        </div>
                        <p className="text-[11px] text-[#6E7A74] font-mono mb-3">
                          {order.date} via {order.gateway}
                        </p>
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-[#0E1512] font-mono">{order.amount}</span>
                          <span
                            className={`flex items-center gap-1 text-[10px] font-semibold uppercase px-2 py-0.5 rounded-[6px] ${
                              order.status === 'PAID'
                                ? 'bg-[#1FD67A]/15 text-[#0B5D35] border border-[#1FD67A]/30'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            <CheckCircle size={10} /> {order.status}
                          </span>
                        </div>
                      </div>
                    ))
                  )}

                  <button
                    onClick={() => alert('Passerelle manuelle : création de commande au comptoir.')}
                    className="w-full py-2.5 border border-dashed border-[#E3DDD2] text-[#6E7A74] text-xs font-semibold rounded-[12px] hover:bg-[#FAF8F4] hover:text-[#0E1512] transition"
                  >
                    + Forcer une transaction manuelle
                  </button>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
