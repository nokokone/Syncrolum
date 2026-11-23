'use client';

import { useState, useRef } from 'react';
import {
  X,
  Upload,
  Download,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  FileSpreadsheet,
  Check,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';

interface PipelineItem {
  id: string;
  name: string;
  stages: Array<{ id: string; name: string; color: string }>;
}

interface ImportCsvWizardModalProps {
  open: boolean;
  onClose: () => void;
  pipelines: PipelineItem[];
  defaultPipelineId?: string;
  onImportComplete: () => void;
}

const FIELD_OPTIONS = [
  { value: 'name', label: "Nom de l'opportunité (Obligatoire)" },
  { value: 'stageName', label: 'Étape du Pipeline' },
  { value: 'value', label: 'Montant / Valeur' },
  { value: 'currency', label: 'Devise' },
  { value: 'status', label: 'Statut (OPEN, WON, LOST, ABANDONED)' },
  { value: 'contactFirstName', label: 'Prénom du Contact' },
  { value: 'contactLastName', label: 'Nom du Contact' },
  { value: 'contactEmail', label: 'Email du Contact' },
  { value: 'contactPhone', label: 'Téléphone du Contact' },
  { value: 'businessName', label: "Nom de l'entreprise" },
  { value: 'source', label: 'Source' },
  { value: 'tags', label: 'Tags' },
  { value: 'expectedCloseAt', label: 'Date de clôture estimée' },
  { value: 'notes', label: 'Notes' },
  { value: 'lostReason', label: 'Raison de perte' },
  { value: 'ignore', label: '— Ignorer cette colonne —' },
];

export function ImportCsvWizardModal({
  open,
  onClose,
  pipelines,
  defaultPipelineId,
  onImportComplete,
}: ImportCsvWizardModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1 : Options
  const [pipelineId, setPipelineId] = useState(defaultPipelineId || pipelines[0]?.id || '');
  const [defaultStageId, setDefaultStageId] = useState('');
  const [mode, setMode] = useState<'CREATE_AND_UPDATE' | 'CREATE' | 'UPDATE'>('CREATE_AND_UPDATE');
  const [addTagsInput, setAddTagsInput] = useState('');

  // Step 2 : Fichier
  const [fileName, setFileName] = useState('');
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<string[][]>([]);
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Step 3 : Mapping
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});

  // Step 4 : Exécution
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    totalRows: number;
    successRows: number;
    errorRows: number;
    warningRows: number;
    jobId: string;
  } | null>(null);

  const activePipeline = pipelines.find((p) => p.id === pipelineId);
  const stages = activePipeline?.stages || [];

  if (!open) return null;

  // Simple CSV parser supporting quotes and comma or semicolon
  const parseCsvText = (text: string) => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      setFileError(
        'Le fichier CSV doit contenir au moins une ligne d’en-tête et une ligne de données.',
      );
      return;
    }

    const firstLine = lines[0] ?? '';
    const delimiter = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';

    const parseLine = (line: string): string[] => {
      const result: string[] = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === delimiter && !inQuotes) {
          result.push(cur.trim());
          cur = '';
        } else {
          cur += char;
        }
      }
      result.push(cur.trim());
      return result;
    };

    const headers = parseLine(firstLine).map((h) => h.replace(/^["']|["']$/g, '').trim());
    const rows = lines.slice(1).map(parseLine);

    setCsvHeaders(headers);
    setParsedRows(rows);
    setFileError('');

    // Auto-detect mapping
    const newMapping: Record<string, string> = {};
    headers.forEach((h) => {
      const lower = h.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (
        lower.includes('name') &&
        !lower.includes('contact') &&
        !lower.includes('first') &&
        !lower.includes('last')
      ) {
        newMapping[h] = 'name';
      } else if (lower.includes('stage') || lower.includes('etape')) {
        newMapping[h] = 'stageName';
      } else if (lower.includes('value') || lower.includes('valeur') || lower.includes('montant')) {
        newMapping[h] = 'value';
      } else if (lower.includes('currency') || lower.includes('devise')) {
        newMapping[h] = 'currency';
      } else if (lower.includes('status') || lower.includes('statut')) {
        newMapping[h] = 'status';
      } else if (lower.includes('firstname') || lower.includes('prenom')) {
        newMapping[h] = 'contactFirstName';
      } else if (lower.includes('lastname') || lower.includes('nom')) {
        newMapping[h] = 'contactLastName';
      } else if (lower.includes('email')) {
        newMapping[h] = 'contactEmail';
      } else if (lower.includes('phone') || lower.includes('tel')) {
        newMapping[h] = 'contactPhone';
      } else if (
        lower.includes('business') ||
        lower.includes('company') ||
        lower.includes('entreprise')
      ) {
        newMapping[h] = 'businessName';
      } else if (lower.includes('source')) {
        newMapping[h] = 'source';
      } else if (lower.includes('tag')) {
        newMapping[h] = 'tags';
      } else if (lower.includes('close') || lower.includes('date')) {
        newMapping[h] = 'expectedCloseAt';
      } else if (lower.includes('note')) {
        newMapping[h] = 'notes';
      } else if (lower.includes('reason') || lower.includes('raison')) {
        newMapping[h] = 'lostReason';
      } else {
        newMapping[h] = 'ignore';
      }
    });

    setColumnMapping(newMapping);
    setStep(3);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) parseCsvText(content);
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = async () => {
    setIsImporting(true);
    try {
      // Build rows using mapping
      const mappedPayloadRows = parsedRows.map((rawRow) => {
        const rowObj: Record<string, string> = {};
        csvHeaders.forEach((header, idx) => {
          const fieldKey = columnMapping[header];
          if (fieldKey && fieldKey !== 'ignore') {
            rowObj[fieldKey] = rawRow[idx] || '';
          }
        });
        return rowObj;
      });

      const addTags = addTagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await api.post<{
        ok: boolean;
        jobId: string;
        stats: {
          totalRows: number;
          successRows: number;
          errorRows: number;
          warningRows: number;
        };
      }>('/api/syncrolum/opportunities/import', {
        pipelineId,
        defaultStageId: defaultStageId || stages[0]?.id,
        mode,
        addTags,
        rows: mappedPayloadRows,
      });

      if (res && res.stats) {
        setImportResult({
          ...res.stats,
          jobId: res.jobId,
        });
        onImportComplete();
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Erreur pendant l'importation");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header avec Stepper */}
        <div className="border-b border-slate-100 px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Assistant d'Importation CSV d'Opportunités
              </h3>
              <p className="text-xs text-slate-500">
                Importez ou mettez à jour vos opportunités avec détection intelligente des colonnes
              </p>
            </div>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Stepper Tabs */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { num: 1, label: '1. Paramètres' },
              { num: 2, label: '2. Téléverser' },
              { num: 3, label: '3. Mapping' },
              { num: 4, label: '4. Exécution' },
            ].map((s) => (
              <div
                key={s.num}
                className={`flex items-center justify-center py-2 text-xs font-semibold rounded-xl border transition-all ${
                  step === s.num
                    ? 'border-teal-500 bg-teal-50 text-teal-800 ring-2 ring-teal-500/20'
                    : step > s.num
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                {step > s.num ? <Check className="h-3.5 w-3.5 mr-1 text-emerald-600" /> : null}
                {s.label}
              </div>
            ))}
          </div>
        </div>

        {/* Content per Step */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* STEP 1 : PARAMÈTRES */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/70 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-teal-950">
                      Modèle CSV Officiel Syncrolum
                    </h4>
                    <p className="text-xs text-teal-700">
                      Téléchargez un fichier d'exemple pré-rempli avec les bons en-têtes
                    </p>
                  </div>
                </div>
                <a
                  href="/api/syncrolum/opportunities/import/sample"
                  download="syncrolum_opportunities_sample.csv"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  <span>Télécharger le modèle</span>
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Pipeline de destination *
                  </label>
                  <select
                    value={pipelineId}
                    onChange={(e) => setPipelineId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                  >
                    {pipelines.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Étape de repli par défaut *
                  </label>
                  <select
                    value={defaultStageId || stages[0]?.id || ''}
                    onChange={(e) => setDefaultStageId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none"
                  >
                    {stages.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mode d'importation
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'CREATE_AND_UPDATE',
                      title: 'Créer & Mettre à jour',
                      desc: 'Recherche les correspondances et crée les nouvelles (Recommandé)',
                    },
                    {
                      id: 'CREATE',
                      title: 'Créer uniquement',
                      desc: 'Crée chaque ligne sans vérifier les doublons',
                    },
                    {
                      id: 'UPDATE',
                      title: 'Mettre à jour uniquement',
                      desc: 'Ne met à jour que les opportunités existantes',
                    },
                  ].map((m) => (
                    <div
                      key={m.id}
                      onClick={() => setMode(m.id as 'CREATE_AND_UPDATE' | 'CREATE' | 'UPDATE')}
                      className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                        mode === m.id
                          ? 'border-teal-500 bg-teal-50/60 ring-2 ring-teal-500/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <span className="block text-xs font-bold text-slate-900">{m.title}</span>
                      <span className="text-[11px] text-slate-500 mt-0.5 block">{m.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tags à ajouter automatiquement (séparés par des virgules)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Import_Nov_2026, Campagne_Facebook"
                  value={addTagsInput}
                  onChange={(e) => setAddTagsInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* STEP 2 : TÉLÉVERSER */}
          {step === 2 && (
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-teal-300 bg-teal-50/40 p-12 text-center hover:bg-teal-50/80 transition-colors"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 mb-3">
                  <Upload className="h-7 w-7" />
                </div>
                <h4 className="text-base font-bold text-slate-800">
                  Déposez votre fichier CSV ici ou cliquez pour parcourir
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Format .csv supporté jusqu'à 30 Mo (séparateurs virgule ou point-virgule)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {fileError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  {fileError}
                </div>
              )}
            </div>
          )}

          {/* STEP 3 : MAPPING */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between bg-slate-50 rounded-xl p-3 border border-slate-200">
                <span className="text-xs font-semibold text-slate-700">
                  Fichier : <span className="font-bold text-teal-800">{fileName}</span> (
                  {parsedRows.length} lignes détectées)
                </span>
                <span className="text-xs text-slate-500">
                  Vérifiez la correspondance des colonnes ci-dessous
                </span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Colonne CSV</th>
                      <th className="py-2.5 px-3">Aperçu (Ligne 1)</th>
                      <th className="py-2.5 px-3">Champ Syncrolum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {csvHeaders.map((header, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{header}</td>
                        <td className="py-2.5 px-3 text-slate-500 truncate max-w-xs">
                          {parsedRows[0]?.[idx] || '—'}
                        </td>
                        <td className="py-2 px-3">
                          <select
                            value={columnMapping[header] || 'ignore'}
                            onChange={(e) =>
                              setColumnMapping({ ...columnMapping, [header]: e.target.value })
                            }
                            className={`rounded-lg border px-2.5 py-1 text-xs font-medium focus:outline-none ${
                              columnMapping[header] && columnMapping[header] !== 'ignore'
                                ? 'border-teal-500 bg-teal-50 text-teal-900'
                                : 'border-slate-300 text-slate-600 bg-white'
                            }`}
                          >
                            {FIELD_OPTIONS.map((f) => (
                              <option key={f.value} value={f.value}>
                                {f.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 4 : EXÉCUTION & RÉSULTAT */}
          {step === 4 && (
            <div className="space-y-5">
              {!importResult ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                    <h4 className="text-sm font-bold text-slate-800 mb-2">
                      Résumé avant importation
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500 block">Lignes à traiter</span>
                        <span className="font-bold text-slate-900">{parsedRows.length}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Pipeline cible</span>
                        <span className="font-bold text-slate-900">{activePipeline?.name}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Mode</span>
                        <span className="font-bold text-teal-700">{mode}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Colonnes mappées</span>
                        <span className="font-bold text-slate-900">
                          {Object.values(columnMapping).filter((v) => v !== 'ignore').length}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-center py-6">
                    <button
                      type="button"
                      disabled={isImporting}
                      onClick={handleExecuteImport}
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-teal-700 transition-all disabled:opacity-50"
                    >
                      {isImporting && <Loader2 className="h-5 w-5 animate-spin" />}
                      <span>
                        {isImporting ? 'Importation en cours...' : "Lancer l'importation"}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-center py-4">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h4 className="text-lg font-bold text-slate-900">
                    Importation terminée avec succès !
                  </h4>

                  <div className="grid grid-cols-3 gap-3 max-w-md mx-auto text-center">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                      <span className="text-xl font-bold text-emerald-700">
                        {importResult.successRows}
                      </span>
                      <span className="block text-[11px] font-semibold text-emerald-800">
                        Succès
                      </span>
                    </div>
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                      <span className="text-xl font-bold text-amber-700">
                        {importResult.warningRows}
                      </span>
                      <span className="block text-[11px] font-semibold text-amber-800">
                        Avertissements
                      </span>
                    </div>
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                      <span className="text-xl font-bold text-rose-700">
                        {importResult.errorRows}
                      </span>
                      <span className="block text-[11px] font-semibold text-rose-800">Erreurs</span>
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-xl bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition-colors"
                    >
                      Fermer et afficher les opportunités
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4 bg-slate-50/50">
          {step > 1 && !importResult ? (
            <button
              type="button"
              onClick={() => setStep((step - 1) as 1 | 2 | 3 | 4)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Précédent</span>
            </button>
          ) : (
            <div />
          )}

          {step < 4 && (
            <button
              type="button"
              onClick={() => {
                if (step === 1) setStep(2);
                else if (step === 2 && parsedRows.length > 0) setStep(3);
                else if (step === 3) {
                  // Verify that 'name' is mapped
                  if (!Object.values(columnMapping).includes('name')) {
                    alert("Veuillez mapper au moins une colonne au 'Nom de l'opportunité'.");
                    return;
                  }
                  setStep(4);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-700"
            >
              <span>Suivant</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
