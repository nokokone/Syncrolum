'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Download,
  Users,
  Target,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';

type ImportMode = 'CREATE' | 'CREATE_AND_UPDATE' | 'UPDATE';
type TargetEntity = 'CONTACTS' | 'OPPORTUNITIES';

const CRM_FIELDS = [
  { key: 'email', label: 'Email principal' },
  { key: 'phone', label: 'Téléphone principal' },
  { key: 'firstName', label: 'Prénom' },
  { key: 'lastName', label: 'Nom' },
  { key: 'company', label: 'Entreprise' },
  { key: 'jobTitle', label: 'Poste / Fonction' },
  { key: 'stage', label: 'Étape CRM (LEAD, PROSPECT, CUSTOMER)' },
  { key: 'contactType', label: 'Type de contact (LEAD, CUSTOMER, PARTNER_MLM)' },
  { key: 'source', label: 'Source' },
  { key: 'notes', label: 'Notes internes' },
  { key: 'tags', label: 'Tags (séparés par des virgules)' },
  { key: 'additionalEmails', label: 'Emails secondaires' },
  { key: 'additionalPhones', label: 'Téléphones secondaires' },
  { key: 'ignore', label: '— Ignorer cette colonne —' },
];

export function ImportWizardClient() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [entity, setEntity] = useState<TargetEntity>('CONTACTS');
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<ImportMode>('CREATE_AND_UPDATE');
  const [skipEmptyGlobal, setSkipEmptyGlobal] = useState<boolean>(true);

  // Parsed CSV in memory
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [mappings, setMappings] = useState<Record<string, string>>({});

  // Submission state
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    total: number;
    created: number;
    updated: number;
    skipped: number;
    jobId?: string | undefined;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Parse CSV text into array of arrays
  const handleFileSelect = (selectedFile: File) => {
    if (!selectedFile) return;
    if (selectedFile.size > 30 * 1024 * 1024) {
      setError('Le fichier dépasse la taille maximale autorisée de 30 Mo.');
      return;
    }
    setError(null);
    setFile(selectedFile);

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = (e.target?.result as string) || '';
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setError(
          'Le fichier CSV doit comporter au moins une ligne d’en-tête et une ligne de données.',
        );
        return;
      }

      // Basic comma/semicolon splitter with quotes support
      const parseLine = (line: string): string[] => {
        const delimiter = line.includes(';') ? ';' : ',';
        const regex = new RegExp(`(?:${delimiter}|^)(?:"([^"]*)"|([^"${delimiter}]*))`, 'g');
        const matches: string[] = [];
        let match;
        while ((match = regex.exec(line)) !== null) {
          matches.push((match[1] ?? match[2] ?? '').trim());
        }
        return matches;
      };

      const parsedHeaders = parseLine(lines[0]!);
      const parsedRows = lines.slice(1, 15).map(parseLine);

      setHeaders(parsedHeaders);
      setRawRows(parsedRows);

      // Auto-map headers
      const initialMap: Record<string, string> = {};
      parsedHeaders.forEach((h) => {
        const lower = h.toLowerCase().trim();
        if (lower.includes('email') && !lower.includes('secondaire') && !lower.includes('add')) {
          initialMap[h] = 'email';
        } else if (
          lower.includes('phone') ||
          lower.includes('téléphone') ||
          lower.includes('tel')
        ) {
          initialMap[h] = 'phone';
        } else if (lower.includes('first') || lower.includes('prénom')) {
          initialMap[h] = 'firstName';
        } else if (lower.includes('last') || lower.includes('nom')) {
          initialMap[h] = 'lastName';
        } else if (
          lower.includes('company') ||
          lower.includes('entreprise') ||
          lower.includes('business')
        ) {
          initialMap[h] = 'company';
        } else if (lower.includes('job') || lower.includes('poste') || lower.includes('titre')) {
          initialMap[h] = 'jobTitle';
        } else if (lower.includes('tag')) {
          initialMap[h] = 'tags';
        } else if (lower.includes('source')) {
          initialMap[h] = 'source';
        } else if (lower.includes('note')) {
          initialMap[h] = 'notes';
        } else {
          initialMap[h] = 'ignore';
        }
      });
      setMappings(initialMap);
    };
    reader.readAsText(selectedFile, 'UTF-8');
  };

  const handleLaunchImport = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);

    try {
      // Read entire CSV into structured JSON rows
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      const fileHeaders = lines[0]!
        .split(lines[0]!.includes(';') ? ';' : ',')
        .map((h) => h.replace(/^"|"$/g, '').trim());

      const parsedDataRows = lines.slice(1).map((line) => {
        const delimiter = line.includes(';') ? ';' : ',';
        const cols = line.split(delimiter).map((c) => c.replace(/^"|"$/g, '').trim());
        const rowObj: Record<string, unknown> = {};

        fileHeaders.forEach((h, index) => {
          const targetKey = mappings[h];
          if (!targetKey || targetKey === 'ignore') return;
          const val = cols[index] ?? '';

          if (targetKey === 'tags') {
            rowObj.tags = val
              ? val
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean)
              : [];
          } else if (targetKey === 'additionalEmails') {
            rowObj.additionalEmails = val
              ? val
                  .split(',')
                  .map((e) => e.trim().toLowerCase())
                  .filter(Boolean)
              : [];
          } else if (targetKey === 'additionalPhones') {
            rowObj.additionalPhones = val
              ? val
                  .split(',')
                  .map((p) => ({ label: 'OTHER', number: p.trim() }))
                  .filter(Boolean)
              : [];
          } else {
            rowObj[targetKey] = val || null;
          }
        });

        return rowObj;
      });

      const res = await api<{
        ok: boolean;
        summary: { total: number; created: number; updated: number; skipped: number };
        jobId?: string;
      }>('/api/syncrolum/contacts/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rows: parsedDataRows,
          mode,
          skipEmptyValues: skipEmptyGlobal,
        }),
      });

      if (res && res.summary) {
        setResult({
          total: res.summary.total,
          created: res.summary.created,
          updated: res.summary.updated,
          skipped: res.summary.skipped,
          jobId: res.jobId,
        });
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Échec de l'import");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Top Header */}
      <div className="bg-white border-b border-slate-200 px-8 py-5 flex items-center justify-between shadow-sm">
        <div className="flex items-center space-x-4">
          <Link
            href="/app/contacts"
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
            title="Retour aux contacts"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-6 h-6 text-teal-600" />
              Assistant d'importation CSV
            </h1>
            <p className="text-sm text-slate-500">
              Importez et enrichissez vos contacts en quelques étapes simples
            </p>
          </div>
        </div>

        <a
          href="/api/syncrolum/contacts/import/sample"
          download="syncrolum_contacts_sample.csv"
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition shadow-sm"
        >
          <Download className="w-4 h-4" />
          Télécharger un fichier d'exemple
        </a>
      </div>

      {/* Stepper Navigation */}
      <div className="max-w-4xl mx-auto mt-8 px-4">
        <div className="flex items-center justify-between mb-8 relative">
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-200 -z-0" />
          {[
            { n: 1, label: '1. Démarrer' },
            { n: 2, label: '2. Téléverser' },
            { n: 3, label: '3. Mapper' },
            { n: 4, label: '4. Vérifier' },
          ].map((s) => (
            <div
              key={s.n}
              className={`relative z-10 flex flex-col items-center bg-slate-50 px-3 cursor-pointer ${
                step >= s.n ? 'text-teal-700 font-semibold' : 'text-slate-400'
              }`}
              onClick={() => {
                if (s.n < step) setStep(s.n as 1 | 2 | 3 | 4);
              }}
            >
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition ${
                  step === s.n
                    ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                    : step > s.n
                      ? 'bg-emerald-500 text-white border-emerald-500'
                      : 'bg-white text-slate-400 border-slate-300'
                }`}
              >
                {step > s.n ? '✓' : s.n}
              </div>
              <span className="text-xs mt-1.5">{s.label}</span>
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: DÉMARRER */}
        {step === 1 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Que souhaitez-vous importer ?</h2>
            <p className="text-sm text-slate-500 mb-6">
              Sélectionnez l'objet cible pour lequel vous importez des données dans Syncrolum.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                onClick={() => setEntity('CONTACTS')}
                className={`p-6 rounded-xl border-2 cursor-pointer transition flex items-start gap-4 ${
                  entity === 'CONTACTS'
                    ? 'border-teal-600 bg-teal-50/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div
                  className={`p-3 rounded-lg ${
                    entity === 'CONTACTS' ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 text-base">Contacts & Prospects</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Importez des particuliers, clients, partenaires MLM ou prospects avec leurs
                    numéros, emails et tags.
                  </p>
                </div>
              </div>

              <div
                onClick={() => setEntity('OPPORTUNITIES')}
                className={`p-6 rounded-xl border-2 cursor-pointer transition flex items-start gap-4 ${
                  entity === 'OPPORTUNITIES'
                    ? 'border-teal-600 bg-teal-50/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div
                  className={`p-3 rounded-lg ${
                    entity === 'OPPORTUNITIES'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Target className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 text-base">
                    Opportunités (Pipelines)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Associez directement des opportunités et des montants en pipeline à vos contacts
                    importés.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-medium shadow-sm transition"
              >
                Continuer vers le téléversement
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: TÉLÉVERSER */}
        {step === 2 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Téléverser votre fichier CSV</h2>
            <p className="text-sm text-slate-500 mb-6">
              Fichiers CSV acceptés jusqu'à 30 Mo. Encodage UTF-8 recommandé.
            </p>

            {/* Dropzone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition ${
                file
                  ? 'border-teal-600 bg-teal-50/30'
                  : 'border-slate-300 hover:border-teal-500 bg-slate-50/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileSelect(f);
                }}
              />
              <div className="flex flex-col items-center justify-center">
                <div className="p-4 bg-teal-100 text-teal-700 rounded-full mb-3">
                  <Upload className="w-8 h-8" />
                </div>
                {file ? (
                  <div>
                    <p className="text-base font-semibold text-slate-900">{file.name}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {(file.size / (1024 * 1024)).toFixed(2)} Mo — {headers.length} colonnes
                      détectées
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                        setHeaders([]);
                        setRawRows([]);
                      }}
                      className="mt-3 text-xs text-red-600 hover:underline"
                    >
                      Changer de fichier
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-base font-medium text-slate-700">
                      Glissez-déposez votre fichier CSV ici ou{' '}
                      <span className="text-teal-600 font-semibold underline">
                        parcourez vos fichiers
                      </span>
                    </p>
                    <p className="text-xs text-slate-400 mt-2">
                      Maximum 30 Mo • Format .csv standard
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Mode d'import */}
            <div className="mt-8 border-t border-slate-100 pt-6">
              <h3 className="font-semibold text-slate-900 text-sm mb-3">Mode d'importation</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    m: 'CREATE_AND_UPDATE',
                    title: 'Créer et mettre à jour',
                    desc: 'Met à jour les contacts existants et crée les nouveaux.',
                  },
                  {
                    m: 'CREATE',
                    title: 'Créer uniquement',
                    desc: 'Crée uniquement les nouveaux contacts, ignore les doublons.',
                  },
                  {
                    m: 'UPDATE',
                    title: 'Mettre à jour uniquement',
                    desc: 'Met à jour uniquement les contacts existants trouvés.',
                  },
                ].map((item) => (
                  <label
                    key={item.m}
                    className={`p-4 border rounded-xl cursor-pointer transition flex flex-col justify-between ${
                      mode === item.m
                        ? 'border-teal-600 bg-teal-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <input
                        type="radio"
                        name="mode"
                        checked={mode === item.m}
                        onChange={() => setMode(item.m as ImportMode)}
                        className="text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-xs font-bold text-slate-900">{item.title}</span>
                    </div>
                    <p className="text-xs text-slate-500 pl-5">{item.desc}</p>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-8 flex justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-sm font-medium transition"
              >
                Retour
              </button>
              <button
                type="button"
                disabled={!file || headers.length === 0}
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl text-sm font-medium shadow-sm transition"
              >
                Passer au mapping des colonnes
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: MAPPER */}
        {step === 3 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Associer les colonnes (Mapping)
                </h2>
                <p className="text-sm text-slate-500">
                  Associez chaque colonne de votre fichier CSV à un champ correspondant dans
                  Syncrolum.
                </p>
              </div>

              {/* Option Ne pas écraser */}
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 bg-slate-50 px-3 py-2 border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipEmptyGlobal}
                  onChange={(e) => setSkipEmptyGlobal(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500"
                />
                Ne pas remplacer par une valeur vide si le contact existe déjà
              </label>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl mt-4">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 text-xs">
                  <tr>
                    <th className="py-3 px-4">Colonne CSV</th>
                    <th className="py-3 px-4">Aperçu (3 premières valeurs)</th>
                    <th className="py-3 px-4">Champ cible Syncrolum</th>
                    <th className="py-3 px-4 text-center">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {headers.map((h, i) => {
                    const sampleValues = rawRows
                      .slice(0, 3)
                      .map((r) => r[i])
                      .filter(Boolean)
                      .join(' • ');
                    const currentTarget = mappings[h] || 'ignore';
                    const isMapped = currentTarget !== 'ignore';

                    return (
                      <tr key={h} className="hover:bg-slate-50/60 transition">
                        <td className="py-3 px-4 font-medium text-slate-900">{h}</td>
                        <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">
                          {sampleValues || <span className="italic text-slate-400">Vide</span>}
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={currentTarget}
                            onChange={(e) => {
                              setMappings({ ...mappings, [h]: e.target.value });
                            }}
                            className="w-full border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                          >
                            {CRM_FIELDS.map((f) => (
                              <option key={f.key} value={f.key}>
                                {f.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-center">
                          {isMapped ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              ✓ Mappé
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs text-slate-400 bg-slate-100">
                              Ignoré
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-8 flex justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-sm font-medium transition"
              >
                Retour
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-medium shadow-sm transition"
              >
                Passer à la vérification
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: VÉRIFIER & LANCER */}
        {step === 4 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            {!result ? (
              <>
                <h2 className="text-lg font-bold text-slate-900 mb-2">
                  Vérifier et lancer l'importation
                </h2>
                <p className="text-sm text-slate-500 mb-6">
                  Vérifiez le récapitulatif de votre importation avant de démarrer le traitement.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                    <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                      Fichier
                    </p>
                    <p className="text-base font-bold text-slate-900 mt-1 truncate">{file?.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {((file?.size ?? 0) / 1024).toFixed(0)} Ko
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                    <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                      Mode d'import
                    </p>
                    <p className="text-base font-bold text-teal-700 mt-1">
                      {mode === 'CREATE_AND_UPDATE'
                        ? 'Créer & Mettre à jour'
                        : mode === 'CREATE'
                          ? 'Créer uniquement'
                          : 'Mettre à jour uniquement'}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {skipEmptyGlobal ? 'Sans écraser avec vide' : 'Écrasement standard'}
                    </p>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                    <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                      Colonnes mappées
                    </p>
                    <p className="text-base font-bold text-emerald-600 mt-1">
                      {Object.values(mappings).filter((v) => v !== 'ignore').length} /{' '}
                      {headers.length}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">colonnes actives</p>
                  </div>
                </div>

                <div className="flex justify-between items-center border-t border-slate-100 pt-6">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setStep(3)}
                    className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-sm font-medium transition"
                  >
                    Retour au mapping
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleLaunchImport}
                    className="inline-flex items-center gap-2 px-7 py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl text-sm font-semibold shadow-md transition"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Importation en cours...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-5 h-5" />
                        Démarrer l'importation maintenant
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">
                  Importation terminée avec succès !
                </h2>
                <p className="text-sm text-slate-500 mb-8">
                  Vos contacts ont été traités et intégrés avec succès à votre CRM Syncrolum.
                </p>

                <div className="max-w-md mx-auto grid grid-cols-3 gap-4 mb-8">
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <p className="text-2xl font-extrabold text-emerald-700">{result.created}</p>
                    <p className="text-xs text-emerald-800 font-medium mt-1">Créés</p>
                  </div>
                  <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl">
                    <p className="text-2xl font-extrabold text-teal-700">{result.updated}</p>
                    <p className="text-xs text-teal-800 font-medium mt-1">Mis à jour</p>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                    <p className="text-2xl font-extrabold text-slate-600">{result.skipped}</p>
                    <p className="text-xs text-slate-500 font-medium mt-1">Ignorés / Échecs</p>
                  </div>
                </div>

                <div className="flex justify-center gap-4">
                  <Link
                    href="/app/contacts"
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
                  >
                    Voir mes contacts
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setFile(null);
                      setResult(null);
                    }}
                    className="px-5 py-2.5 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl text-sm font-medium transition"
                  >
                    Importer un autre fichier
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
