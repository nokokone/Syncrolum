'use client';

import { useState, useEffect } from 'react';
import {
  Award,
  Plus,
  Search,
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  Trash2,
  Edit2,
  Layers,
  Sparkles,
  ShieldCheck,
  FileCheck,
  Type,
  Image,
  Palette,
  Loader2,
  Download,
  Share2,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface CredentialTemplateItem {
  id: string;
  type: 'CERTIFICATE' | 'BADGE';
  title: string;
  description: string | null;
  courseId: string | null;
  canvasJson: any;
  bgImageUrl: string | null;
  badgeIconUrl: string | null;
  course?: { id: string; title: string } | null | undefined;
  _count?: { issued: number } | undefined;
}

export interface IssuedCredentialItem {
  id: string;
  recipientName: string;
  courseTitle: string | null;
  verificationCode: string;
  issuedAt: string;
  template: { id: string; title: string; type: string };
  member?: { id: string; fullName: string | null; email: string } | null | undefined;
}

interface CredentialsViewProps {
  initialTemplates: CredentialTemplateItem[];
  initialIssued: IssuedCredentialItem[];
  availableCourses: Array<{ id: string; title: string }>;
}

export function CredentialsView({
  initialTemplates,
  initialIssued,
  availableCourses: _availableCourses,
}: CredentialsViewProps) {
  const [templates, setTemplates] = useState<CredentialTemplateItem[]>(initialTemplates);
  const [issuedList, setIssuedList] = useState<IssuedCredentialItem[]>(initialIssued);
  const [activeSubTab, setActiveSubTab] = useState<'templates' | 'issued' | 'badges'>('templates');
  const [search, setSearch] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Éditeur visuel de certificat
  const [editingTemplate, setEditingTemplate] = useState<CredentialTemplateItem | null>(null);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateSaved, setTemplateSaved] = useState(false);

  // Modale Délivrer un certificat
  const [issueModal, setIssueModal] = useState(false);
  const [issueTemplateId, setIssueTemplateId] = useState('');
  const [issueRecipientName, setIssueRecipientName] = useState('');
  const [issueEmail, setIssueEmail] = useState('');
  const [issuing, setIssuing] = useState(false);
  const [newlyIssuedCode, setNewlyIssuedCode] = useState<string | null>(null);
  const [seedingDefaults, setSeedingDefaults] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  async function handleSeedDefaults() {
    setSeedingDefaults(true);
    try {
      await api('/api/syncrolum/memberships/credentials/templates', {
        method: 'POST',
        body: JSON.stringify({ seedDefaults: true }),
      });
      await reloadTemplates();
    } catch (err) {
      console.error(err);
    } finally {
      setSeedingDefaults(false);
    }
  }

  function handleOpenCreateBadge() {
    setEditingTemplate({
      id: `new-${Date.now()}`,
      type: 'BADGE',
      title: 'Badge d’Honneur & Excellence',
      description: 'Distingue les meilleurs apprenants et closers de la promotion.',
      courseId: null,
      bgImageUrl: null,
      badgeIconUrl: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=200',
      canvasJson: {
        title: 'BADGE D’EXCELLENCE',
        subtitle: 'Décerné pour accomplissement remarquable à',
        recipientPlaceholder: '{{contact.name}}',
        reason: 'Participation exemplaire et validation des objectifs du programme',
        coursePlaceholder: '{{membership.productTitle}}',
        instructorPlaceholder: '{{membership.instructorName}}',
        dateText: 'Attribué le {{date.issued}}',
        primaryColor: '#0d9488',
        borderColor: '#0f766e',
      },
    });
  }

  async function reloadTemplates() {
    try {
      const res = await api<{ templates: CredentialTemplateItem[] }>(
        '/api/syncrolum/memberships/credentials/templates',
      );
      setTemplates(res.templates || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function reloadIssued() {
    try {
      const res = await api<{ issued: IssuedCredentialItem[] }>(
        '/api/syncrolum/memberships/credentials/issued',
      );
      setIssuedList(res.issued || []);
    } catch (err) {
      console.error(err);
    }
  }

  function handleOpenCreateTemplate() {
    setEditingTemplate({
      id: `new-${Date.now()}`,
      type: 'CERTIFICATE',
      title: 'Certificat de Réussite Professionnelle',
      description: 'Atteste de la validation complète du cursus.',
      courseId: null,
      bgImageUrl: null,
      badgeIconUrl: null,
      canvasJson: {
        title: 'CERTIFICAT D’EXCELLENCE',
        subtitle: 'Décerné avec toutes les félicitations à',
        recipientPlaceholder: '{{contact.name}}',
        reason: 'Pour avoir complété avec succès et brio l’ensemble des modules du programme',
        coursePlaceholder: '{{membership.productTitle}}',
        instructorPlaceholder: '{{membership.instructorName}}',
        dateText: 'Délivré le {{date.issued}}',
        primaryColor: '#0d9488',
        borderColor: '#0f766e',
      },
    });
  }

  async function handleSaveTemplate() {
    if (!editingTemplate || !editingTemplate.title.trim()) return;
    setSavingTemplate(true);
    setTemplateSaved(false);
    try {
      if (editingTemplate.id.startsWith('new-')) {
        await api('/api/syncrolum/memberships/credentials/templates', {
          method: 'POST',
          body: JSON.stringify({
            title: editingTemplate.title,
            type: editingTemplate.type,
            description: editingTemplate.description,
            courseId: editingTemplate.courseId || undefined,
            canvasJson: editingTemplate.canvasJson,
          }),
        });
      } else {
        await api(`/api/syncrolum/memberships/credentials/templates/${editingTemplate.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title: editingTemplate.title,
            description: editingTemplate.description,
            courseId: editingTemplate.courseId,
            canvasJson: editingTemplate.canvasJson,
          }),
        });
      }
      setTemplateSaved(true);
      await reloadTemplates();
      setTimeout(() => {
        setTemplateSaved(false);
        setEditingTemplate(null);
      }, 1500);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingTemplate(false);
    }
  }

  async function handleIssueCredential(e: React.FormEvent) {
    e.preventDefault();
    if (!issueTemplateId || !issueRecipientName.trim()) return;
    setIssuing(true);
    try {
      const res = await api<{ success: boolean; issued: IssuedCredentialItem }>(
        '/api/syncrolum/memberships/credentials/issued',
        {
          method: 'POST',
          body: JSON.stringify({
            templateId: issueTemplateId,
            recipientName: issueRecipientName.trim(),
            email: issueEmail.trim() || undefined,
          }),
        },
      );
      if (res.issued) {
        setNewlyIssuedCode(res.issued.verificationCode);
        await reloadIssued();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIssuing(false);
    }
  }

  function handleCopyVerifyLink(code: string) {
    const url = origin ? `${origin}/verify/${code}` : `/verify/${code}`;
    navigator.clipboard.writeText(url);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  }

  // ÉDITEUR VISUEL DE CERTIFICAT
  if (editingTemplate) {
    const canvas = editingTemplate.canvasJson || {};

    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 border border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setEditingTemplate(null)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              ← Annuler
            </button>
            <h3 className="text-base font-bold text-slate-900">
              Éditeur Visuel de Certificat & Diplôme
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSaveTemplate}
              disabled={savingTemplate}
              className="px-4 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition flex items-center gap-1.5 shadow-sm"
            >
              {savingTemplate ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              {savingTemplate ? 'Enregistrement...' : 'Enregistrer le Modèle'}
            </button>
          </div>
        </div>

        {templateSaved && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Modèle de certificat enregistré avec succès !
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Panneau de configuration des variables & textes (Gauche) */}
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm space-y-4">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5 text-teal-600" />
              Champs & Variables Dynamiques
            </h4>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nom du modèle</label>
              <input
                type="text"
                value={editingTemplate.title}
                onChange={(e) => setEditingTemplate({ ...editingTemplate, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Grand Titre du Certificat
              </label>
              <input
                type="text"
                value={canvas.title || ''}
                onChange={(e) =>
                  setEditingTemplate({
                    ...editingTemplate,
                    canvasJson: { ...canvas, title: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500 font-bold text-teal-800"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Texte d’introduction
              </label>
              <input
                type="text"
                value={canvas.subtitle || ''}
                onChange={(e) =>
                  setEditingTemplate({
                    ...editingTemplate,
                    canvasJson: { ...canvas, subtitle: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Texte de justification
              </label>
              <textarea
                rows={2}
                value={canvas.reason || ''}
                onChange={(e) =>
                  setEditingTemplate({
                    ...editingTemplate,
                    canvasJson: { ...canvas, reason: e.target.value },
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
              />
            </div>

            <div className="pt-2 border-t border-slate-100">
              <div className="text-[11px] font-semibold text-slate-700 mb-2">
                Variables supportées :
              </div>
              <div className="flex flex-wrap gap-1 text-[10px] font-mono text-teal-700">
                <span className="bg-teal-50 px-2 py-0.5 rounded">{'{{contact.name}}'}</span>
                <span className="bg-teal-50 px-2 py-0.5 rounded">
                  {'{{membership.productTitle}}'}
                </span>
                <span className="bg-teal-50 px-2 py-0.5 rounded">
                  {'{{membership.instructorName}}'}
                </span>
                <span className="bg-teal-50 px-2 py-0.5 rounded">{'{{date.issued}}'}</span>
              </div>
            </div>
          </div>

          {/* CANEVAS INTERACTIF DE CERTIFICAT (Centre / Droite) */}
          <div className="lg:col-span-2 bg-slate-100 p-6 rounded-xl border border-slate-200 flex items-center justify-center">
            <div className="w-full max-w-2xl bg-white border-8 border-teal-700 rounded-xl p-10 shadow-xl text-center space-y-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-teal-50 rounded-bl-full pointer-events-none -mr-4 -mt-4 opacity-70"></div>
              <div className="w-12 h-12 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center mx-auto shadow-sm">
                <Award className="w-6 h-6" />
              </div>

              <div>
                <h2 className="text-2xl font-black text-teal-800 tracking-wider uppercase font-serif">
                  {canvas.title || 'CERTIFICAT D’EXCELLENCE'}
                </h2>
                <p className="text-xs text-slate-500 uppercase tracking-widest mt-1">
                  {canvas.subtitle || 'Décerné avec toutes les félicitations à'}
                </p>
              </div>

              <div className="py-2 border-b-2 border-teal-600/30 max-w-md mx-auto">
                <div className="text-2xl font-bold text-slate-900 font-serif italic">
                  Jean-Marc Koffi
                </div>
              </div>

              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                {canvas.reason ||
                  'Pour avoir complété avec succès et brio l’ensemble des modules du programme'}
              </p>

              <div className="text-sm font-bold text-teal-700 uppercase tracking-wider">
                Formation Plan 48h Démarrage MLM
              </div>

              <div className="pt-6 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs text-slate-500 max-w-md mx-auto">
                <div className="text-left">
                  <div className="font-serif italic font-bold text-slate-800 text-sm">
                    Directeur Académie
                  </div>
                  <div className="text-[10px] text-slate-400">Signature Certifiée</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-slate-800 text-xs">22/11/2026</div>
                  <div className="text-[10px] text-teal-600 font-semibold">SYNC-CERT-VALIDATED</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const certTemplates = (Array.isArray(templates) ? templates : []).filter(
    (t) => t.type !== 'BADGE',
  );
  const badgeTemplates = (Array.isArray(templates) ? templates : []).filter(
    (t) => t.type === 'BADGE',
  );
  const certIssued = (Array.isArray(issuedList) ? issuedList : []).filter(
    (i) => i.template?.type !== 'BADGE',
  );
  const badgeIssued = (Array.isArray(issuedList) ? issuedList : []).filter(
    (i) => i.template?.type === 'BADGE',
  );

  return (
    <div className="space-y-6">
      {/* Barre supérieure : Sous-onglets & Boutons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('templates')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              activeSubTab === 'templates'
                ? 'bg-teal-50 text-teal-700'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            Modèles de Certificats ({certTemplates.length})
          </button>
          <button
            onClick={() => setActiveSubTab('issued')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              activeSubTab === 'issued'
                ? 'bg-teal-50 text-teal-700'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            Certificats Émis ({certIssued.length})
          </button>
          <button
            onClick={() => setActiveSubTab('badges')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
              activeSubTab === 'badges'
                ? 'bg-teal-50 text-teal-700'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            Badges d'Honneur ({badgeTemplates.length + badgeIssued.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {templates.length === 0 && (
            <button
              onClick={handleSeedDefaults}
              disabled={seedingDefaults}
              className="px-3 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition flex items-center gap-1.5"
            >
              {seedingDefaults ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              )}
              Modèles Clés en Main
            </button>
          )}
          <button
            onClick={() => setIssueModal(true)}
            className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-200 transition flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Délivrer un Certificat
          </button>
          <button
            onClick={handleOpenCreateTemplate}
            className="px-3.5 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Créer un Modèle
          </button>
        </div>
      </div>

      {/* VUE 1 : MODÈLES DE CERTIFICATS */}
      {activeSubTab === 'templates' && (
        <>
          {certTemplates.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-teal-200 rounded-2xl p-8 text-center space-y-4 max-w-xl mx-auto my-6">
              <div className="w-14 h-14 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                <Award className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  Aucun modèle de certificat configuré
                </h3>
                <p className="text-xs text-slate-500">
                  Installez en un clic nos 3 modèles officiels conformes à la charte Syncrolum
                  (Teal, Or & Blanc) ou créez votre canevas sur-mesure.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  onClick={handleSeedDefaults}
                  disabled={seedingDefaults}
                  className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 transition flex items-center gap-2 shadow-sm"
                >
                  {seedingDefaults ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  Installer les 3 Modèles Officiels Clés en Main
                </button>
                <button
                  onClick={handleOpenCreateTemplate}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Créer un Modèle Personnalisé
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {certTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-500 hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center mb-3">
                      <Award className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{tpl.title}</h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {tpl.description || 'Modèle de certificat'}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>{tpl._count?.issued || 0} émis</span>
                    <button
                      onClick={() => setEditingTemplate(tpl)}
                      className="text-teal-600 font-semibold hover:underline flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" /> Modifier le canevas
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* VUE 2 : CERTIFICATS ÉMIS */}
      {activeSubTab === 'issued' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900">
              Registre Officiel des Certificats Délivrés
            </h4>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                placeholder="Rechercher par nom ou code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {certIssued.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 italic">
                Aucun certificat n’a encore été délivré. Utilisez le bouton « Délivrer un Certificat
                ».
              </div>
            ) : (
              certIssued
                .filter(
                  (i) =>
                    i.recipientName.toLowerCase().includes(search.toLowerCase()) ||
                    i.verificationCode.toLowerCase().includes(search.toLowerCase()),
                )
                .map((cert) => (
                  <div
                    key={cert.id}
                    className="p-4 flex items-center justify-between hover:bg-slate-50 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                        ✓
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">{cert.recipientName}</div>
                        <div className="text-slate-500">
                          {cert.courseTitle || cert.template.title}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-slate-600 bg-slate-100 px-2 py-1 rounded text-[11px]">
                        {cert.verificationCode}
                      </span>
                      <button
                        onClick={() => handleCopyVerifyLink(cert.verificationCode)}
                        className="px-2.5 py-1 text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 flex items-center gap-1"
                        title="Copier le lien public de vérification"
                      >
                        {copiedCode === cert.verificationCode ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {copiedCode === cert.verificationCode ? 'Copié !' : 'Lien'}
                      </button>
                      <a
                        href={`/verify/${cert.verificationCode}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 text-teal-600 hover:text-teal-700"
                        title="Ouvrir la page de vérification"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* VUE 3 : BADGES D'HONNEUR */}
      {activeSubTab === 'badges' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Badges d'Honneur & Mérite</h4>
              <p className="text-xs text-slate-500">
                Récompenses numériques décernées aux apprenants et leaders
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleOpenCreateBadge}
                className="px-3.5 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                Créer un Badge
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {badgeTemplates.length === 0 ? (
              <div className="col-span-full bg-white border border-dashed border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
                Aucun modèle de badge configuré.
                <div className="mt-3">
                  <button
                    onClick={handleSeedDefaults}
                    disabled={seedingDefaults}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Charger les Modèles avec Badge d'Excellence
                  </button>
                </div>
              </div>
            ) : (
              badgeTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-500 hover:shadow-md transition flex flex-col justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm font-bold text-lg">
                      🏅
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{tpl.title}</h4>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {tpl.description || 'Badge d’honneur'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>{tpl._count?.issued || 0} décernés</span>
                    <button
                      onClick={() => setEditingTemplate(tpl)}
                      className="text-teal-600 font-semibold hover:underline flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" /> Modifier le badge
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Registre des Badges Décernés */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-900">Registre des Badges Décernés</h4>
              <span className="text-xs text-slate-500">{badgeIssued.length} badge(s)</span>
            </div>
            <div className="divide-y divide-slate-100">
              {badgeIssued.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 italic">
                  Aucun badge n’a encore été attribué. Utilisez « Délivrer un Certificat » en
                  sélectionnant un modèle de badge.
                </div>
              ) : (
                badgeIssued.map((badge) => (
                  <div
                    key={badge.id}
                    className="p-4 flex items-center justify-between hover:bg-slate-50 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                        🏅
                      </div>
                      <div>
                        <div className="font-bold text-slate-900">{badge.recipientName}</div>
                        <div className="text-slate-500">
                          {badge.courseTitle || badge.template.title}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-slate-600 bg-slate-100 px-2 py-1 rounded text-[11px]">
                        {badge.verificationCode}
                      </span>
                      <button
                        onClick={() => handleCopyVerifyLink(badge.verificationCode)}
                        className="px-2.5 py-1 text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 flex items-center gap-1"
                      >
                        {copiedCode === badge.verificationCode ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {copiedCode === badge.verificationCode ? 'Copié !' : 'Lien'}
                      </button>
                      <a
                        href={`/verify/${badge.verificationCode}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 text-teal-600 hover:text-teal-700"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODALE DÉLIVRER UN CERTIFICAT */}
      {issueModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                Délivrer un Certificat Officiel
              </h4>
              <button
                onClick={() => {
                  setIssueModal(false);
                  setNewlyIssuedCode(null);
                }}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>

            {newlyIssuedCode ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg space-y-3 text-xs">
                <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Certificat émis avec succès !
                </div>
                <div className="text-emerald-800">
                  Code de vérification :{' '}
                  <span className="font-mono font-bold">{newlyIssuedCode}</span>
                </div>
                <button
                  onClick={() => handleCopyVerifyLink(newlyIssuedCode)}
                  className="w-full py-1.5 bg-emerald-600 text-white rounded font-medium hover:bg-emerald-700 transition"
                >
                  Copier le lien public de vérification
                </button>
              </div>
            ) : (
              <form onSubmit={handleIssueCredential} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Modèle de certificat
                  </label>
                  <select
                    required
                    value={issueTemplateId}
                    onChange={(e) => setIssueTemplateId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none bg-white"
                  >
                    <option value="">Sélectionner un modèle...</option>
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nom du récipiendaire
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Jean Dupont"
                    value={issueRecipientName}
                    onChange={(e) => setIssueRecipientName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email (Optionnel)
                  </label>
                  <input
                    type="email"
                    placeholder="jean.dupont@domaine.com"
                    value={issueEmail}
                    onChange={(e) => setIssueEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={issuing}
                  className="w-full py-2 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 transition flex items-center justify-center gap-2"
                >
                  {issuing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  Émettre et Signer le Certificat
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
