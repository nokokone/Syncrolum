'use client';

import { useState, useEffect } from 'react';
import { Clock, Tag, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import Link from 'next/link';

interface ServiceMenuItemData {
  id: string;
  categoryName: string;
  imageUrl: string | null;
  displayOrder: number;
  calendar: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    color: string;
    totalPriceCents: number;
    currency: string;
  };
}

interface ServiceMenuData {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  organization: {
    id: string;
    name: string;
  };
  items: ServiceMenuItemData[];
}

export function ServiceMenuWidgetClient({ slug }: { slug: string }) {
  const [menu, setMenu] = useState<ServiceMenuData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('TOUS');

  useEffect(() => {
    async function loadMenu() {
      try {
        setLoading(true);
        const res = await fetch(`/api/syncrolum/service-menus/public/${slug}`);
        if (!res.ok) {
          setError('Menu de services introuvable.');
          return;
        }
        const data = await res.json();
        setMenu(data.menu);
      } catch {
        setError('Erreur lors du chargement des services.');
      } finally {
        setLoading(false);
      }
    }
    void loadMenu();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !menu) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
          <AlertCircle className="mx-auto h-12 w-12 text-rose-500" />
          <h2 className="mt-4 text-xl font-bold text-slate-900">Services non disponibles</h2>
          <p className="mt-2 text-sm text-slate-600">{error || 'Introuvable'}</p>
        </div>
      </div>
    );
  }

  // Catégories uniques
  const categories = ['TOUS', ...Array.from(new Set(menu.items.map((it) => it.categoryName)))];

  const filteredItems =
    selectedCategory === 'TOUS'
      ? menu.items
      : menu.items.filter((it) => it.categoryName === selectedCategory);

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            {menu.organization.name}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{menu.title}</h1>
          {menu.description && (
            <p className="mt-3 text-slate-600 max-w-2xl mx-auto text-sm sm:text-base">
              {menu.description}
            </p>
          )}
        </div>

        {/* Filtres de catégories */}
        {categories.length > 2 && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition shadow-sm ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Grille des services */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                    <Tag className="h-3 w-3" />
                    {item.categoryName}
                  </span>
                  {item.calendar.totalPriceCents > 0 && (
                    <span className="text-sm font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">
                      {item.calendar.totalPriceCents.toLocaleString()} {item.calendar.currency}
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-bold text-slate-900">{item.calendar.name}</h3>
                {item.calendar.description && (
                  <p className="mt-2 text-xs text-slate-600 line-clamp-2">
                    {item.calendar.description}
                  </p>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                  <Clock className="h-3.5 w-3.5" />
                  30 min
                </span>
                <Link
                  href={`/widget/bookings/${item.calendar.slug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition"
                >
                  Réserver <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
