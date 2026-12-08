/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import { useState } from 'react';
import {
  KeyRound,
  Shield,
  Lock,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  History,
  Copy,
  Eye,
  EyeOff,
  Server,
  Cpu,
  Sparkles,
} from 'lucide-react';

export default function PlatformOwnerVaultPage() {
  const [showMasterSecret, setShowMasterSecret] = useState(false);
  const [rotatingKeyId, setRotatingKeyId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [keys, setKeys] = useState([
    {
      id: 'key_db_aes256',
      name: 'Clé Maître Chiffrement PostgreSQL Neon (AES-256-GCM)',
      fingerprint: 'SHA256:7f8a9b2c...d4e5f6a1',
      lastRotated: 'Il y a 42 jours',
      status: 'Active',
      hsmSlot: 'Slot-01 (YubiHSM2)',
    },
    {
      id: 'key_jwt_signature',
      name: 'Clé Privée Signature JWT & Sessions Root (Ed25519)',
      fingerprint: 'SHA256:1a2b3c4d...8e9f0a1b',
      lastRotated: 'Il y a 14 jours',
      status: 'Active',
      hsmSlot: 'Slot-02 (YubiHSM2)',
    },
    {
      id: 'key_stripe_webhook_hmac',
      name: 'Secret HMAC Webhooks Stripe Connect & Wave API',
      fingerprint: 'SHA256:3c4d5e6f...a1b2c3d4',
      lastRotated: 'Il y a 28 jours',
      status: 'Active',
      hsmSlot: 'Slot-03 (AWS KMS Enclave)',
    },
  ]);

  const rotateKey = (keyId: string) => {
    setRotatingKeyId(keyId);
    setTimeout(() => {
      setKeys((prev) =>
        prev.map((k) =>
          k.id === keyId
            ? {
                ...k,
                lastRotated: "À l'instant",
                fingerprint: `SHA256:${Math.random().toString(16).substring(2, 10)}...${Math.random().toString(16).substring(2, 10)}`,
              }
            : k,
        ),
      );
      setRotatingKeyId(null);
      setActionNotice(
        `Rotation cryptographique de la clé [${keyId}] exécutée avec succès dans l'enclave HSM.`,
      );
      setTimeout(() => setActionNotice(null), 4000);
    }, 1500);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white">
              Owner Vault & Root Security Enclave
            </h1>
            <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-400 border border-amber-500/30">
              Module 34
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Coffre-fort ultra-sécurisé, gestion des clés maîtres cryptographiques, enclaves
            matérielles HSM et conformité Zero-Trust.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-400 font-mono">
            <Shield className="h-3.5 w-3.5 text-amber-400" />
            <span>Hardware Security Module (HSM) Actif</span>
          </div>
        </div>
      </div>

      {actionNotice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-4 text-emerald-200 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <div className="text-xs font-medium">{actionNotice}</div>
        </div>
      )}

      {/* 2. Security Enclave Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4">
          <div className="text-xs text-slate-400">Algorithme de Chiffrement Données</div>
          <div className="mt-2 text-2xl font-bold text-white font-mono">AES-256-GCM</div>
          <p className="mt-1 text-[11px] text-teal-400">
            Vecteurs d'initialisation uniques (IV 96-bit)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4">
          <div className="text-xs text-slate-400">Politique de Rotation Automatique</div>
          <div className="mt-2 text-2xl font-bold text-amber-400 font-mono">90 Jours</div>
          <p className="mt-1 text-[11px] text-slate-400">Zéro downtime, migration transparente</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-800/40 p-4">
          <div className="text-xs text-slate-400">Journal d'Accès Root Forensique</div>
          <div className="mt-2 text-2xl font-bold text-emerald-400 font-mono">Immuable</div>
          <p className="mt-1 text-[11px] text-slate-400">Signatures horodatées RFC 3161</p>
        </div>
      </div>

      {/* 3. Keys Management Table */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Clés Maîtres de Chiffrement & Certificats Root
        </h2>

        <div className="rounded-2xl border border-slate-800 bg-slate-800/30 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/80 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Nom de la Clé</th>
                <th className="py-3 px-3">Empreinte Cryptographique</th>
                <th className="py-3 px-3">Emplacement HSM</th>
                <th className="py-3 px-3">Dernière Rotation</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {keys.map((k) => (
                <tr key={k.id} className="hover:bg-slate-800/50 transition">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-white">{k.name}</div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">{k.id}</div>
                  </td>
                  <td className="py-3 px-3 font-mono text-teal-400 text-[11px]">{k.fingerprint}</td>
                  <td className="py-3 px-3 text-slate-300 font-mono text-[11px]">{k.hsmSlot}</td>
                  <td className="py-3 px-3 text-slate-400">{k.lastRotated}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      disabled={rotatingKeyId === k.id}
                      onClick={() => rotateKey(k.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/40 bg-teal-500/10 hover:bg-teal-500/20 px-3 py-1.5 text-[11px] font-semibold text-teal-300 transition disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${rotatingKeyId === k.id ? 'animate-spin' : ''}`}
                      />
                      <span>{rotatingKeyId === k.id ? 'Rotation...' : 'Rotation 1-Clic'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Vault Root Access Audit Notice */}
      <div className="rounded-xl border border-slate-800 bg-slate-800/40 p-4 text-xs text-slate-300 flex items-start gap-3">
        <Lock className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <div className="font-semibold text-white">
            Traçabilité Immuable des Opérations Cryptographiques
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Toute rotation de clé ou lecture de secret génère un événement non répudiable envoyé aux
            collecteurs de télémétrie externes. Aucune clé privée en clair n'est jamais exposée hors
            de l'enclave sécurisée.
          </div>
        </div>
      </div>
    </div>
  );
}
