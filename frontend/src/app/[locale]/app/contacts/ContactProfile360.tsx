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
} from 'lucide-react';
import {
  fetchContactProfile360,
  sendContactMessage,
  addContactTag,
  updateContactStage,
  type ContactProfileData,
} from '@/app/actions/contact-profile';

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
      {/* Backdrop sombre */}
      <div
        className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Panneau coulissant pleine largeur (90vw) pour le triple affichage */}
      <div className="fixed inset-y-0 right-0 w-full max-w-[95vw] xl:max-w-[1240px] bg-gray-50 shadow-2xl z-50 flex flex-col transform transition-transform duration-300">
        {/* Header Global */}
        <div className="px-6 py-4 bg-white border-b border-gray-200 flex items-center justify-between shadow-sm z-10 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-blue-600 text-white font-black flex items-center justify-center text-lg shadow-inner">
              {profile ? profile.name.substring(0, 2).toUpperCase() : '...'}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-black text-gray-900 leading-tight">
                  {profile?.name || 'Chargement...'}
                </h2>
                {profile && (
                  <select
                    value={profile.stage}
                    onChange={(e) => handleStageChange(e.target.value)}
                    className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-md px-2 py-0.5 uppercase tracking-wider cursor-pointer hover:bg-blue-100"
                  >
                    <option value="LEAD">LEAD</option>
                    <option value="LEAD_CHAUD">LEAD CHAUD</option>
                    <option value="PROSPECT">PROSPECT</option>
                    <option value="CUSTOMER">CLIENT</option>
                    <option value="CHURNED">PERDU</option>
                  </select>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                {profile?.phone} • {profile?.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handleStageChange('CUSTOMER')}
              className="px-4 py-2 bg-emerald-50 text-emerald-700 font-bold text-xs rounded-lg border border-emerald-200 hover:bg-emerald-100 transition-colors shadow-sm"
            >
              Convertir en Partenaire
            </button>
            <button
              onClick={loadData}
              title="Rafraîchir"
              className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
            >
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* État de chargement / erreur */}
        {loading && !profile ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-gray-500">
            <Loader2 size={36} className="animate-spin text-blue-600 mb-3" />
            <p className="font-semibold text-sm">Chargement de la Fiche Contact 360°...</p>
          </div>
        ) : error && !profile ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-red-600">
            <p className="font-bold text-base mb-2">Erreur</p>
            <p className="text-sm text-gray-600 mb-4">{error}</p>
            <button
              onClick={loadData}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold shadow hover:bg-blue-700"
            >
              Réessayer
            </button>
          </div>
        ) : (
          /* Grille Triple Panneau (HubSpot / GoHighLevel Standard) */
          <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
            {/* ══════════════════════════════════════════════════════════════ */}
            {/* COLONNE 1 : Identité & Segmentation (Sprint 4)                */}
            {/* ══════════════════════════════════════════════════════════════ */}
            <div className="w-full lg:w-1/4 bg-white border-r border-gray-200 overflow-y-auto p-6 flex flex-col gap-8 custom-scrollbar shrink-0">
              <section>
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">
                  Coordonnées
                </h3>
                <div className="space-y-4 text-sm font-medium text-gray-700">
                  <div className="flex items-center gap-3">
                    <Phone size={16} className="text-gray-400 shrink-0" />
                    <span className="truncate">{profile?.phone || 'Non renseigné'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail size={16} className="text-gray-400 shrink-0" />
                    <span className="truncate">{profile?.email || 'Non renseigné'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPin size={16} className="text-gray-400 shrink-0" />
                    <span className="truncate">{profile?.location || 'Non renseignée'}</span>
                  </div>
                </div>
              </section>

              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Segmentation
                  </h3>
                  <span className="text-[11px] font-bold text-gray-500">
                    {profile?.tags.length || 0} tag(s)
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {profile?.tags.map((tag) => (
                    <span
                      key={tag}
                      className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-100 text-gray-700 text-xs font-bold rounded-md border border-gray-200"
                    >
                      <Tag size={12} className="text-blue-500" /> {tag}
                    </span>
                  ))}

                  {showAddTag ? (
                    <div className="flex items-center gap-1 mt-1">
                      <input
                        type="text"
                        value={newTagInput}
                        onChange={(e) => setNewTagInput(e.target.value)}
                        placeholder="Nouveau tag..."
                        className="px-2 py-1 text-xs border border-blue-400 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 w-28"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddTag();
                          if (e.key === 'Escape') setShowAddTag(false);
                        }}
                        autoFocus
                      />
                      <button
                        onClick={handleAddTag}
                        disabled={addingTag}
                        className="px-2 py-1 bg-blue-600 text-white text-xs font-bold rounded hover:bg-blue-700"
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowAddTag(true)}
                      className="px-2.5 py-1 bg-white text-gray-500 text-xs font-bold rounded-md border border-dashed border-gray-300 hover:bg-gray-50 transition-colors"
                    >
                      + Ajouter tag
                    </button>
                  )}
                </div>
              </section>
            </div>

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* COLONNE 2 : Le Fil Omnicanal (Sprint 1)                       */}
            {/* ══════════════════════════════════════════════════════════════ */}
            <div className="w-full lg:w-2/4 flex flex-col bg-gray-50/50 border-r border-gray-200">
              <div className="px-6 py-3 border-b border-gray-200 bg-white flex justify-between items-center shadow-sm z-10 shrink-0">
                <h3 className="text-sm font-bold text-gray-800">Fil de Conversation Unifié</h3>
                <span className="text-xs text-gray-400 font-medium">
                  {profile?.communications.length || 0} interaction(s)
                </span>
              </div>

              {/* Messages & Événements Système */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                {profile?.communications.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400 text-sm">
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
                        <div className="px-4 py-1.5 bg-yellow-50 border border-yellow-200 rounded-full text-[11px] font-bold text-yellow-800 uppercase tracking-wider flex items-center gap-2 shadow-xs">
                          <CreditCard size={12} className="text-yellow-600" />
                          <span>{msg.text}</span>
                          <span className="text-yellow-500 font-medium">• {msg.date}</span>
                        </div>
                      ) : (
                        <div
                          className={`max-w-[85%] p-4 rounded-2xl shadow-sm text-sm font-medium ${
                            msg.type.includes('OUT')
                              ? 'bg-blue-600 text-white rounded-tr-sm'
                              : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                          <span
                            className={`block text-[10px] mt-2 font-bold ${
                              msg.type.includes('OUT') ? 'text-blue-200' : 'text-gray-400'
                            }`}
                          >
                            {msg.type.includes('SMS') ? '📱 SMS' : '📧 EMAIL'} • {msg.date}
                          </span>
                        </div>
                      )}
                    </div>
                  ))
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Compositeur Omnicanal */}
              <div className="p-4 bg-white border-t border-gray-200 shrink-0">
                <div className="flex items-center gap-2 mb-3">
                  <button
                    onClick={() => setActiveChannel('SMS')}
                    className={`px-3 py-1 text-xs font-bold rounded-full transition-colors ${
                      activeChannel === 'SMS'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    📱 SMS
                  </button>
                  <button
                    onClick={() => setActiveChannel('EMAIL')}
                    className={`px-3 py-1 text-xs font-bold rounded-full transition-colors ${
                      activeChannel === 'EMAIL'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}
                  >
                    📧 Email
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
                    className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-50 transition-all resize-none h-24 font-normal text-gray-800"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={sending || !messageInput.trim()}
                    className="absolute bottom-3 right-3 p-2 bg-blue-600 text-white rounded-lg shadow-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Envoyer le message"
                  >
                    {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  </button>
                </div>
              </div>
            </div>

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* COLONNE 3 : Commerce & Historique (Sprint 3)                  */}
            {/* ══════════════════════════════════════════════════════════════ */}
            <div className="w-full lg:w-1/4 bg-white overflow-y-auto p-6 flex flex-col gap-8 custom-scrollbar shrink-0">
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Paiements & Achats
                  </h3>
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[11px] font-black rounded uppercase border border-emerald-200">
                    Valeur : {profile?.totalValue || '0 XOF'}
                  </span>
                </div>

                <div className="space-y-3">
                  {profile?.orders.length === 0 ? (
                    <p className="text-xs text-gray-400 py-3 text-center border border-dashed border-gray-200 rounded-xl">
                      Aucune commande enregistrée
                    </p>
                  ) : (
                    profile?.orders.map((order) => (
                      <div
                        key={order.id}
                        className="p-4 bg-gray-50 border border-gray-200 rounded-xl relative overflow-hidden shadow-2xs"
                      >
                        <div
                          className={`absolute top-0 right-0 w-1.5 h-full ${
                            order.status === 'PAID' ? 'bg-emerald-500' : 'bg-orange-400'
                          }`}
                        />
                        <div className="flex items-center gap-2 mb-1">
                          <ShoppingBag size={14} className="text-gray-500" />
                          <p className="font-bold text-gray-900 text-sm truncate">
                            {order.product}
                          </p>
                        </div>
                        <p className="text-xs text-gray-500 font-medium mb-3">
                          {order.date} via {order.gateway}
                        </p>
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-black text-gray-900">{order.amount}</span>
                          <span
                            className={`flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-1 rounded ${
                              order.status === 'PAID'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-orange-50 text-orange-700 border border-orange-200'
                            }`}
                          >
                            <CheckCircle size={10} /> {order.status}
                          </span>
                        </div>
                      </div>
                    ))
                  )}

                  <button
                    onClick={() =>
                      alert('Passerelle manuelle : création de commande au comptoir.')
                    }
                    className="w-full py-2.5 border border-dashed border-gray-300 text-gray-500 text-xs font-bold rounded-xl hover:bg-gray-50 transition-colors"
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

