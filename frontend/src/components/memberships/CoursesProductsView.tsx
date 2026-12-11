'use client';

import { useState } from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Video,
  FileText,
  HelpCircle,
  Music,
  CheckCircle2,
  Trash2,
  Edit2,
  Users,
  Eye,
  ArrowLeft,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface CourseProductItem {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnailUrl: string | null;
  bannerUrl: string | null;
  themeLayout: 'CLASSIC' | 'NEW_YORK' | 'NEUE' | 'NEO_CLASSIC';
  instructorName: string | null;
  instructorBio: string | null;
  instructorAvatar: string | null;
  published: boolean;
  communityGroupId: string | null;
  communityGroup?: { id: string; name: string; slug: string } | null;
  categories?: CourseCategoryItem[];
  offers?: Array<{ offer: { id: string; title: string; price: number; currency: string } }>;
  _count?: {
    lessons: number;
    progresses: number;
  };
}

export interface CourseCategoryItem {
  id: string;
  title: string;
  description?: string | null;
  order: number;
  parentId?: string | null;
  lessons: CourseLessonItem[];
  subCategories?: CourseCategoryItem[];
}

export interface CourseLessonItem {
  id: string;
  title: string;
  slug: string;
  order: number;
  contentType: 'VIDEO' | 'AUDIO' | 'ARTICLE' | 'ASSESSMENT';
  videoUrl?: string | null;
  audioUrl?: string | null;
  thumbnailUrl?: string | null;
  bodyHtml?: string | null;
  published: boolean;
  assessmentJson?: Record<string, unknown> | null;
}

interface CoursesProductsViewProps {
  initialProducts: CourseProductItem[];
  portalSlug: string;
  communities: Array<{ id: string; name: string }>;
  credentialTemplates: Array<{ id: string; title: string }>;
}

export function CoursesProductsView({
  initialProducts,
  portalSlug,
  communities,
  credentialTemplates,
}: CoursesProductsViewProps) {
  const [products, setProducts] = useState<CourseProductItem[]>(
    Array.isArray(initialProducts) ? initialProducts : [],
  );
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<CourseProductItem | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'plan' | 'details' | 'customize' | 'offers' | 'comments' | 'credentials' | 'community'
  >('plan');

  // Modale Création
  const [createModal, setCreateModal] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [createBlueprint, setCreateBlueprint] = useState<
    'blank' | 'sprint' | 'marathon' | 'membership' | 'kajabi'
  >('blank');
  const [creating, setCreating] = useState(false);

  // Modale Ajout de Module / Catégorie
  const [categoryModal, setCategoryModal] = useState(false);
  const [categoryTitle, setCategoryTitle] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  // Modale / Édition de Leçon
  const [editingLesson, setEditingLesson] = useState<CourseLessonItem | null>(null);
  const [lessonCategoryId, setLessonCategoryId] = useState<string | null>(null);
  const [savingLesson, setSavingLesson] = useState(false);

  // Sauvegarde des détails du cours
  const [savingCourseDetails, setSavingCourseDetails] = useState(false);
  const [detailSuccess, setDetailSuccess] = useState(false);

  // Commentaires
  const [comments, setComments] = useState<
    Array<{
      id: string;
      body: string;
      status: string;
      createdAt: string;
      member?: { fullName?: string | null; email?: string } | null;
      lesson?: { id: string; title: string } | null;
    }>
  >([]);

  const productList = Array.isArray(products) ? products : [];
  const filteredProducts = productList.filter(
    (p) =>
      p &&
      ((p.title || '').toLowerCase().includes(search.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(search.toLowerCase()))),
  );

  async function reloadProducts() {
    try {
      const res = await api<{ products: CourseProductItem[] }>(
        '/api/syncrolum/memberships/products',
      );
      setProducts(res.products || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleOpenProduct(productId: string) {
    setLoadingDetail(true);
    try {
      const res = await api<{ product: CourseProductItem; comments?: any[] }>(
        `/api/syncrolum/memberships/products/${productId}`,
      );
      if (res.product) {
        setSelectedProduct(res.product);
        setComments(res.comments || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!createTitle.trim()) return;
    setCreating(true);
    try {
      const res = await api<{ success: boolean; product: CourseProductItem }>(
        '/api/syncrolum/memberships/products',
        {
          method: 'POST',
          body: JSON.stringify({
            title: createTitle.trim(),
            description: createDesc.trim() || undefined,
            blueprint: createBlueprint,
          }),
        },
      );
      if (res.product) {
        await reloadProducts();
        setCreateModal(false);
        setCreateTitle('');
        setCreateDesc('');
        handleOpenProduct(res.product.id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreating(false);
    }
  }

  async function handleSaveCourseDetails() {
    if (!selectedProduct) return;
    setSavingCourseDetails(true);
    setDetailSuccess(false);
    try {
      const res = await api<{ success: boolean; product: CourseProductItem }>(
        `/api/syncrolum/memberships/products/${selectedProduct.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            title: selectedProduct.title,
            slug: selectedProduct.slug,
            description: selectedProduct.description,
            themeLayout: selectedProduct.themeLayout,
            instructorName: selectedProduct.instructorName,
            instructorBio: selectedProduct.instructorBio,
            thumbnailUrl: selectedProduct.thumbnailUrl,
            bannerUrl: selectedProduct.bannerUrl,
            published: selectedProduct.published,
            communityGroupId: selectedProduct.communityGroupId,
          }),
        },
      );
      if (res.product) {
        setSelectedProduct({ ...selectedProduct, ...res.product });
        setDetailSuccess(true);
        setTimeout(() => setDetailSuccess(false), 2500);
        reloadProducts();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCourseDetails(false);
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct || !categoryTitle.trim()) return;
    setAddingCategory(true);
    try {
      await api(`/api/syncrolum/memberships/products/${selectedProduct.id}/categories`, {
        method: 'POST',
        body: JSON.stringify({
          title: categoryTitle.trim(),
          order: selectedProduct.categories?.length || 0,
        }),
      });
      setCategoryModal(false);
      setCategoryTitle('');
      handleOpenProduct(selectedProduct.id);
    } catch (err) {
      console.error(err);
    } finally {
      setAddingCategory(false);
    }
  }

  async function handleSaveLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct || !editingLesson) return;
    setSavingLesson(true);
    try {
      if (editingLesson.id.startsWith('new-')) {
        // Nouvelle leçon
        await api(`/api/syncrolum/memberships/products/${selectedProduct.id}/lessons`, {
          method: 'POST',
          body: JSON.stringify({
            categoryId: lessonCategoryId,
            title: editingLesson.title,
            contentType: editingLesson.contentType,
            videoUrl: editingLesson.videoUrl,
            audioUrl: editingLesson.audioUrl,
            thumbnailUrl: editingLesson.thumbnailUrl,
            bodyHtml: editingLesson.bodyHtml,
          }),
        });
      } else {
        // Mise à jour de leçon
        await api(
          `/api/syncrolum/memberships/products/${selectedProduct.id}/lessons/${editingLesson.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              title: editingLesson.title,
              contentType: editingLesson.contentType,
              videoUrl: editingLesson.videoUrl,
              audioUrl: editingLesson.audioUrl,
              thumbnailUrl: editingLesson.thumbnailUrl,
              bodyHtml: editingLesson.bodyHtml,
              published: editingLesson.published,
            }),
          },
        );
      }
      setEditingLesson(null);
      handleOpenProduct(selectedProduct.id);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingLesson(false);
    }
  }

  async function handleDeleteLesson(lessonId: string) {
    if (!selectedProduct || !confirm('Confirmer la suppression de cette leçon ?')) return;
    try {
      await api(`/api/syncrolum/memberships/products/${selectedProduct.id}/lessons/${lessonId}`, {
        method: 'DELETE',
      });
      handleOpenProduct(selectedProduct.id);
    } catch (err) {
      console.error(err);
    }
  }

  // VUE FICHE COURS SÉLECTIONNÉ (7 ONGLETS)
  if (selectedProduct) {
    const coursePublicUrl = `/portal/${portalSlug}/courses/${selectedProduct.slug || selectedProduct.id}`;
    return (
      <div className="space-y-6">
        {/* Header Fiche Cours */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 border border-slate-200 rounded-xl shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedProduct(null)}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
              title="Retour à la liste"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">{selectedProduct.title}</h3>
                <span
                  className={`text-xs px-2 py-0.5 rounded font-medium ${
                    selectedProduct.published
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {selectedProduct.published ? 'Publié' : 'Brouillon'}
                </span>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Thème : {selectedProduct.themeLayout} • Formateur :{' '}
                {selectedProduct.instructorName || 'Non assigné'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                setSelectedProduct({ ...selectedProduct, published: !selectedProduct.published })
              }
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                selectedProduct.published
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {selectedProduct.published ? 'Passer en Brouillon' : 'Publier le cours'}
            </button>
            <a
              href={coursePublicUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100 transition"
            >
              <Eye className="w-3.5 h-3.5" />
              Aperçu Apprenant
            </a>
            <button
              onClick={handleSaveCourseDetails}
              disabled={savingCourseDetails}
              className="px-3.5 py-1.5 bg-teal-600 text-white text-xs font-medium rounded-lg hover:bg-teal-700 transition flex items-center gap-1.5 shadow-sm"
            >
              {savingCourseDetails ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              {savingCourseDetails ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>
          </div>
        </div>

        {detailSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Modifications enregistrées avec succès !
          </div>
        )}

        {/* 7 Sous-Onglets */}
        <div className="flex items-center gap-1 border-b border-slate-200 pb-1 text-xs font-medium text-slate-600 overflow-x-auto">
          {[
            { id: 'plan', label: '1. Plan & Modules' },
            { id: 'details', label: '2. Détails & Formateur' },
            { id: 'customize', label: '3. Personnaliser (Thèmes)' },
            { id: 'offers', label: '4. Offres' },
            { id: 'comments', label: '5. Commentaires' },
            { id: 'credentials', label: '6. Certificats' },
            { id: 'community', label: '7. Communauté' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() =>
                setActiveTab(
                  tab.id as
                    | 'plan'
                    | 'details'
                    | 'customize'
                    | 'offers'
                    | 'comments'
                    | 'credentials'
                    | 'community',
                )
              }
              className={`px-3 py-2 rounded-t-lg transition whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-b-2 border-teal-600 text-teal-700 font-semibold bg-teal-50/50'
                  : 'hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ONGLET 1 : PLAN DU COURS */}
        {activeTab === 'plan' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Arborescence du Programme</h4>
                <p className="text-xs text-slate-500">
                  Organisez vos modules, sous-catégories et leçons.
                </p>
              </div>
              <button
                onClick={() => setCategoryModal(true)}
                className="px-3 py-1.5 bg-teal-600 text-white text-xs font-medium rounded-lg hover:bg-teal-700 transition flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Ajouter un Module
              </button>
            </div>

            <div className="space-y-4">
              {(selectedProduct.categories || []).map((cat, idx) => (
                <div
                  key={cat.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm"
                >
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-sm font-bold text-slate-900">{cat.title}</span>
                      <span className="text-xs text-slate-400">({cat.lessons.length} leçons)</span>
                    </div>
                    <button
                      onClick={() => {
                        setLessonCategoryId(cat.id);
                        setEditingLesson({
                          id: `new-${Date.now()}`,
                          title: '',
                          slug: '',
                          order: cat.lessons.length,
                          contentType: 'VIDEO',
                          published: true,
                        });
                      }}
                      className="px-2.5 py-1 text-xs font-medium text-teal-700 bg-white border border-teal-200 rounded hover:bg-teal-50 transition flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />+ Ajouter une leçon
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {cat.lessons.length === 0 ? (
                      <div className="p-4 text-xs text-slate-400 text-center italic">
                        Ce module ne contient pas encore de leçon. Cliquez sur « + Ajouter une leçon
                        ».
                      </div>
                    ) : (
                      cat.lessons.map((lesson, lIdx) => (
                        <div
                          key={lesson.id}
                          className="px-4 py-3 flex items-center justify-between hover:bg-slate-50"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-slate-400 font-mono w-4">
                              {lIdx + 1}.
                            </span>
                            <div className="w-7 h-7 rounded bg-teal-50 text-teal-600 flex items-center justify-center">
                              {lesson.contentType === 'VIDEO' && <Video className="w-3.5 h-3.5" />}
                              {lesson.contentType === 'AUDIO' && <Music className="w-3.5 h-3.5" />}
                              {lesson.contentType === 'ARTICLE' && (
                                <FileText className="w-3.5 h-3.5" />
                              )}
                              {lesson.contentType === 'ASSESSMENT' && (
                                <HelpCircle className="w-3.5 h-3.5" />
                              )}
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-slate-800">
                                {lesson.title}
                              </div>
                              <div className="text-[11px] text-slate-400 capitalize">
                                {lesson.contentType.toLowerCase()}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setLessonCategoryId(cat.id);
                                setEditingLesson(lesson);
                              }}
                              className="p-1.5 text-slate-500 hover:text-teal-600 hover:bg-teal-50 rounded transition"
                              title="Modifier la leçon"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteLesson(lesson.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                              title="Supprimer la leçon"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ONGLET 2 : DÉTAILS DU COURS */}
        {activeTab === 'details' && (
          <div className="bg-white p-6 border border-slate-200 rounded-xl shadow-sm space-y-4 max-w-2xl">
            <h4 className="text-sm font-semibold text-slate-900">
              Informations Générales & Formateur
            </h4>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Titre de la formation
              </label>
              <input
                type="text"
                value={selectedProduct.title}
                onChange={(e) => setSelectedProduct({ ...selectedProduct, title: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Slug URL</label>
              <input
                type="text"
                value={selectedProduct.slug}
                onChange={(e) => setSelectedProduct({ ...selectedProduct, slug: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={selectedProduct.description || ''}
                onChange={(e) =>
                  setSelectedProduct({ ...selectedProduct, description: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nom du formateur
                </label>
                <input
                  type="text"
                  value={selectedProduct.instructorName || ''}
                  onChange={(e) =>
                    setSelectedProduct({ ...selectedProduct, instructorName: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Miniature (1280×720)
                </label>
                <input
                  type="text"
                  placeholder="https://..."
                  value={selectedProduct.thumbnailUrl || ''}
                  onChange={(e) =>
                    setSelectedProduct({ ...selectedProduct, thumbnailUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* ONGLET 3 : PERSONNALISER (4 THÈMES) */}
        {activeTab === 'customize' && (
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Sélectionnez le Thème Visuel de l'Espace Apprenant
              </h4>
              <p className="text-xs text-slate-500">
                Chaque thème offre une mise en page adaptée à votre pédagogie.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                {
                  id: 'CLASSIC',
                  name: 'Classic',
                  desc: 'Barre latérale gauche, vidéo centrale, barre de progression au sommet.',
                },
                {
                  id: 'NEW_YORK',
                  name: 'New York',
                  desc: 'Style magazine épuré, typographie soignée et focus lecture & vidéo.',
                },
                {
                  id: 'NEUE',
                  name: 'Neue',
                  desc: 'Interface moderne en cartes modulaires et navigation dynamique.',
                },
                {
                  id: 'NEO_CLASSIC',
                  name: 'Neo Classic',
                  desc: 'Hybride immersif optimisé pour masterclasses et longues sessions.',
                },
              ].map((theme) => (
                <div
                  key={theme.id}
                  onClick={() =>
                    setSelectedProduct({
                      ...selectedProduct,
                      themeLayout: theme.id as 'CLASSIC' | 'NEW_YORK' | 'NEUE' | 'NEO_CLASSIC',
                    })
                  }
                  className={`p-4 rounded-xl border-2 cursor-pointer transition ${
                    selectedProduct.themeLayout === theme.id
                      ? 'border-teal-600 bg-teal-50/40 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-slate-900">{theme.name}</span>
                    {selectedProduct.themeLayout === theme.id && (
                      <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{theme.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ONGLET 4 : OFFRES ASSOCIÉES */}
        {activeTab === 'offers' && (
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm space-y-4">
            <h4 className="text-sm font-semibold text-slate-900">
              Offres donnant accès à ce cours
            </h4>
            <p className="text-xs text-slate-500">
              Associez ce cours à une offre payante (XOF, Stripe) ou gratuite dans l'onglet Offres.
            </p>
            {selectedProduct.offers && selectedProduct.offers.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {selectedProduct.offers.map((item) => (
                  <div
                    key={item.offer.id}
                    className="py-2.5 flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-slate-800">{item.offer.title}</span>
                    <span className="font-mono text-teal-700 font-bold">
                      {item.offer.price} {item.offer.currency}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-400 italic">
                Aucune offre n’est encore liée à cette formation.
              </div>
            )}
          </div>
        )}

        {/* ONGLET 5 : MODÉRATION DES COMMENTAIRES */}
        {activeTab === 'comments' && (
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm space-y-4">
            <h4 className="text-sm font-semibold text-slate-900">
              Modération des Commentaires Apprenants ({comments.length})
            </h4>
            {comments.length === 0 ? (
              <div className="text-xs text-slate-400 italic text-center py-6">
                Aucun commentaire d'élève pour le moment.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 space-y-3">
                {comments.map((c) => (
                  <div key={c.id} className="pt-3 flex items-start justify-between text-xs">
                    <div>
                      <div className="font-semibold text-slate-800">
                        {c.member?.fullName || c.member?.email}
                      </div>
                      <div className="text-slate-600 mt-1">{c.body}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Leçon : {c.lesson?.title}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-medium">
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ONGLET 6 : CERTIFICATS */}
        {activeTab === 'credentials' && (
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm space-y-4">
            <h4 className="text-sm font-semibold text-slate-900">
              Délivrance Automatique de Certificat
            </h4>
            <p className="text-xs text-slate-500">
              Attribuez un certificat de réussite officiel aux élèves dès qu'ils terminent 100% des
              leçons de ce cours.
            </p>
            <div className="max-w-md">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Modèle de certificat associé
              </label>
              <select className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none bg-white">
                <option value="">Aucun certificat automatique</option>
                {credentialTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* ONGLET 7 : COMMUNAUTÉ */}
        {activeTab === 'community' && (
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm space-y-4">
            <h4 className="text-sm font-semibold text-slate-900">Groupe Communautaire Rattaché</h4>
            <p className="text-xs text-slate-500">
              Les apprenants inscrits à cette formation rejoignent automatiquement ce groupe
              d'échange.
            </p>
            <div className="max-w-md">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Sélectionner un groupe
              </label>
              <select
                value={selectedProduct.communityGroupId || ''}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    communityGroupId: e.target.value || null,
                  })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none bg-white"
              >
                <option value="">Aucun groupe rattaché</option>
                {communities.map((grp) => (
                  <option key={grp.id} value={grp.id}>
                    {grp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* MODALE ÉDITEUR DE LEÇON */}
        {editingLesson && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-xl w-full p-6 space-y-4 border border-slate-200 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Video className="w-4 h-4 text-teal-600" />
                  Éditeur de Leçon
                </h4>
                <button
                  onClick={() => setEditingLesson(null)}
                  className="text-slate-400 hover:text-slate-600 text-sm"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveLesson} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Titre de la leçon
                  </label>
                  <input
                    type="text"
                    required
                    value={editingLesson.title}
                    onChange={(e) => setEditingLesson({ ...editingLesson, title: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Format</label>
                    <select
                      value={editingLesson.contentType}
                      onChange={(e) =>
                        setEditingLesson({
                          ...editingLesson,
                          contentType: e.target.value as
                            | 'VIDEO'
                            | 'AUDIO'
                            | 'ARTICLE'
                            | 'ASSESSMENT',
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none bg-white"
                    >
                      <option value="VIDEO">Vidéo</option>
                      <option value="AUDIO">Audio</option>
                      <option value="ARTICLE">Article / Texte</option>
                      <option value="ASSESSMENT">Évaluation / Quiz</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Miniature 1280×720 (URL)
                    </label>
                    <input
                      type="text"
                      placeholder="https://..."
                      value={editingLesson.thumbnailUrl || ''}
                      onChange={(e) =>
                        setEditingLesson({ ...editingLesson, thumbnailUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                </div>

                {editingLesson.contentType === 'VIDEO' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      URL Vidéo (Vimeo, YouTube, MP4)
                    </label>
                    <input
                      type="text"
                      placeholder="https://vimeo.com/... ou https://..."
                      value={editingLesson.videoUrl || ''}
                      onChange={(e) =>
                        setEditingLesson({ ...editingLesson, videoUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                )}

                {editingLesson.contentType === 'AUDIO' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      URL Audio (MP3, Podcast)
                    </label>
                    <input
                      type="text"
                      placeholder="https://..."
                      value={editingLesson.audioUrl || ''}
                      onChange={(e) =>
                        setEditingLesson({ ...editingLesson, audioUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Contenu / Description (HTML ou Texte)
                  </label>
                  <textarea
                    rows={4}
                    value={editingLesson.bodyHtml || ''}
                    onChange={(e) =>
                      setEditingLesson({ ...editingLesson, bodyHtml: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500 font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingLesson}
                  className="w-full py-2 bg-teal-600 text-white rounded-lg text-xs font-medium hover:bg-teal-700 transition flex items-center justify-center gap-2"
                >
                  {savingLesson ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Enregistrer la leçon
                </button>
              </form>
            </div>
          </div>
        )}

        {/* MODALE AJOUT DE MODULE */}
        {categoryModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4 border border-slate-200">
              <div className="flex items-center justify-between">
                <h4 className="text-base font-semibold text-slate-900">Ajouter un Module</h4>
                <button
                  onClick={() => setCategoryModal(false)}
                  className="text-slate-400 hover:text-slate-600 text-sm"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleAddCategory} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Titre du module
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Module 1 : Les Fondations"
                    value={categoryTitle}
                    onChange={(e) => setCategoryTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={addingCategory}
                  className="w-full py-2 bg-teal-600 text-white rounded-lg text-xs font-medium hover:bg-teal-700 transition flex items-center justify-center gap-2"
                >
                  {addingCategory ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  Créer le module
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // VUE LISTE DES COURS
  return (
    <div className="space-y-6">
      {/* Barre supérieure : Recherche + Bouton Créer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Rechercher une formation..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500 bg-white shadow-sm"
          />
        </div>

        <button
          onClick={() => setCreateModal(true)}
          className="px-4 py-2 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition flex items-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Nouveau Cours
        </button>
      </div>

      {/* Grille des Formations */}
      {filteredProducts.length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-200 rounded-xl space-y-3">
          <BookOpen className="w-10 h-10 text-teal-600 mx-auto opacity-70" />
          <h4 className="text-sm font-bold text-slate-900">Aucune formation créée</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Créez votre première formation en partant de zéro, depuis un blueprint ou en important
            un cours Kajabi.
          </p>
          <button
            onClick={() => setCreateModal(true)}
            className="px-4 py-2 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition inline-flex items-center gap-2"
          >
            <Plus className="w-3.5 h-3.5" />
            Créer un cours maintenant
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {filteredProducts.map((course) => (
            <div
              key={course.id}
              onClick={() => handleOpenProduct(course.id)}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-teal-500 hover:shadow-md transition cursor-pointer flex flex-col group"
            >
              {/* Miniature */}
              <div className="h-40 bg-slate-100 relative overflow-hidden flex items-center justify-center">
                {course.thumbnailUrl ? (
                  <img
                    src={course.thumbnailUrl}
                    alt={course.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                ) : (
                  <div className="flex flex-col items-center text-slate-400">
                    <BookOpen className="w-8 h-8 text-teal-600/50 mb-1" />
                    <span className="text-[11px]">1280×720</span>
                  </div>
                )}
                <span
                  className={`absolute top-2.5 right-2.5 text-[11px] px-2 py-0.5 rounded font-semibold ${
                    course.published
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900/60 text-white backdrop-blur-sm'
                  }`}
                >
                  {course.published ? 'Publié' : 'Brouillon'}
                </span>
              </div>

              {/* Contenu */}
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition line-clamp-1">
                    {course.title}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {course.description || 'Formation en ligne structurée avec progression.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1 font-medium">
                    <Video className="w-3.5 h-3.5 text-teal-600" />
                    {course._count?.lessons || 0} leçons
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    {course._count?.progresses || 0} apprenants
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODALE CRÉATION COURS (3 VOIES) */}
      {createModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-600" />
                Créer une Nouvelle Formation
              </h4>
              <button
                onClick={() => setCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Titre de la formation
                </label>
                <input
                  type="text"
                  required
                  placeholder="ex: Plan 48h Démarrage MLM Rapide"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description courte
                </label>
                <textarea
                  rows={2}
                  placeholder="Objectif de la formation et résultats attendus..."
                  value={createDesc}
                  onChange={(e) => setCreateDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Choisir un modèle de départ
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    {
                      id: 'blank',
                      label: 'À partir de zéro',
                      desc: '1 module et 1 leçon de bienvenue',
                    },
                    {
                      id: 'sprint',
                      label: 'Sprint Course (48h)',
                      desc: '1 module intensif de passage à l’action',
                    },
                    {
                      id: 'marathon',
                      label: 'Marathon Course',
                      desc: '4 modules complets de la fondation au scaling',
                    },
                    {
                      id: 'membership',
                      label: 'Membership / Abonnement',
                      desc: 'Orientation et masterclasses mensuelles',
                    },
                  ].map((bp) => (
                    <div
                      key={bp.id}
                      onClick={() =>
                        setCreateBlueprint(
                          bp.id as 'blank' | 'sprint' | 'marathon' | 'membership' | 'kajabi',
                        )
                      }
                      className={`p-2.5 rounded-lg border cursor-pointer transition ${
                        createBlueprint === bp.id
                          ? 'border-teal-600 bg-teal-50 font-semibold text-teal-900'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div>{bp.label}</div>
                      <div className="text-[10px] text-slate-500 font-normal mt-0.5">{bp.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full py-2.5 bg-teal-600 text-white rounded-lg text-xs font-semibold hover:bg-teal-700 transition flex items-center justify-center gap-2"
              >
                {creating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                Créer et Ouvrir le Programme
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
