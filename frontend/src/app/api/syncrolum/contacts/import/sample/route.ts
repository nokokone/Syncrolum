// GET /api/syncrolum/contacts/import/sample — download sample CSV template
export const runtime = 'nodejs';

import { NextResponse, type NextRequest } from 'next/server';
import { requireUserAndOrg } from '../../../_helpers';

export async function GET(req: NextRequest): Promise<Response> {
  const auth = await requireUserAndOrg(req, { needCsrf: false });
  if (auth instanceof NextResponse) return auth;

  const csvContent = [
    'Phone,Email,First Name,Last Name,Business Name,Source,Additional Emails,Additional Phones,Notes,Tags',
    '+2250701020304,marie.kouassi@example.com,Marie,Kouassi,Kouassi Consulting,Site Web,marie.perso@gmail.com,+2250102030405,Prospect qualifié intéressée par le pack Pro,VIP,Lead',
    '+2250505060708,jean.dupont@example.com,Jean,Dupont,Dupont SARL,Recommandation,,,Client régulier pour le coaching d équipe,Client,Partenaire',
    '+2250101020304,awa.traore@example.com,Awa,Traoré,Ivoire Tech,LinkedIn,contact@ivoiretech.ci,,Demande de devis pour 10 utilisateurs,Chaud,PME',
  ].join('\r\n');

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="syncrolum_contacts_sample.csv"',
    },
  });
}
