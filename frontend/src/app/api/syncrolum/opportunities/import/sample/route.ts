// GET /api/syncrolum/opportunities/import/sample — download sample CSV for opportunities import
export const runtime = 'nodejs';

import { NextResponse } from 'next/server';

export async function GET(): Promise<Response> {
  const headers = [
    'Opportunity Name',
    'Pipeline',
    'Stage',
    'Value',
    'Currency',
    'Status',
    'Lost Reason',
    'Contact First Name',
    'Contact Last Name',
    'Contact Email',
    'Contact Phone',
    'Business Name',
    'Source',
    'Tags',
    'Expected Close Date',
    'Notes',
  ].join(',');

  const rows = [
    [
      '"Pack Distributeur Gold"',
      '"Ventes Directes"',
      '"RDV Planifié"',
      '350000',
      'XOF',
      'OPEN',
      '""',
      '"Kouamé"',
      '"Konan"',
      '"kouame.konan@gmail.com"',
      '"+2250708091011"',
      '"Ivoire Distribution SARL"',
      '"Recommandation"',
      '"MLM,Leader,Abidjan"',
      '2026-12-15',
      '"Très intéressé par la formation équipe"',
    ].join(','),
    [
      '"Abonnement Annuel Pro"',
      '"Ventes Directes"',
      '"Gagné"',
      '600000',
      'XOF',
      'WON',
      '""',
      '"Aminata"',
      '"Diallo"',
      '"aminata.diallo@pro.sn"',
      '"+221771234567"',
      '"Dakar Solution Tech"',
      '"Campagne Facebook"',
      '"Paiement_Annuel,Partenaire"',
      '2026-11-20',
      '"Signature du contrat validée"',
    ].join(','),
  ].join('\n');

  const csvContent = `${headers}\n${rows}\n`;

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="syncrolum_opportunities_sample.csv"',
    },
  });
}
