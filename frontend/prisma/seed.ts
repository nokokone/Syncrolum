import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function main() {
  console.log('🚀 Démarrage du Seeding Alpha Privé...');

  // Les 5 Bêta-Testeurs Fondateurs
  // Leurs mots de passe provisoires devront être changés à la première connexion
  const alphaLeaders = [
    {
      name: 'Yeo Mamadou',
      email: 'yeo.m@syncrolum.app',
      orgName: 'Réseau Dynace - Équipe Yeo',
      tempPassword: 'AlphaVision2026!#',
    },
    {
      name: 'Awa',
      email: 'awa@syncrolum.app',
      orgName: 'Awa Success Team',
      tempPassword: 'AlphaVision2026!#',
    },
    {
      name: 'Diarrasouba Fousséni',
      email: 'fousseni.d@syncrolum.app',
      orgName: 'Synergie Fousséni',
      tempPassword: 'AlphaVision2026!#',
    },
    {
      name: 'Abdoulaye',
      email: 'abdoulaye@syncrolum.app',
      orgName: 'Abdoulaye MLM Network',
      tempPassword: 'AlphaVision2026!#',
    },
    {
      name: 'Diarrasouba Djakaridja',
      email: 'djakaridja.d@syncrolum.app',
      orgName: 'Djakaridja Action',
      tempPassword: 'AlphaVision2026!#',
    },
  ];

  for (const leader of alphaLeaders) {
    // 1. Hachage sécurisé du mot de passe provisoire (coût 12)
    const hashedPassword = await bcrypt.hash(leader.tempPassword, 12);
    const slug = slugify(leader.orgName);
    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    // 2. Création ou mise à jour atomique et idempotente de l'Utilisateur
    const user = await prisma.user.upsert({
      where: { email: leader.email },
      update: {
        name: leader.name,
        passwordHash: hashedPassword,
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
      create: {
        email: leader.email,
        name: leader.name,
        passwordHash: hashedPassword,
        role: 'USER',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });

    // 3. Création ou mise à jour de l'Organisation (Sous-compte INFINITY)
    const organization = await prisma.organization.upsert({
      where: { slug },
      update: {
        name: leader.orgName,
        ownerId: user.id,
        plan: 'INFINITY',
        billingStatus: 'ACTIVE',
        trialEndsAt: thirtyDaysFromNow,
      },
      create: {
        name: leader.orgName,
        slug,
        ownerId: user.id,
        kind: 'PRIMARY',
        plan: 'INFINITY',
        billingStatus: 'ACTIVE',
        trialEndsAt: thirtyDaysFromNow,
      },
    });

    // 4. Attribution des droits OWNER sur ce sous-compte
    await prisma.organizationMember.upsert({
      where: { id: `member_${user.id}_${organization.id}` },
      update: { role: 'OWNER' },
      create: {
        id: `member_${user.id}_${organization.id}`,
        organizationId: organization.id,
        userId: user.id,
        role: 'OWNER',
      },
    });

    // 5. Création de la Smart List par défaut pour le nouvel utilisateur
    const existingSmartList = await prisma.smartList.findFirst({
      where: {
        organizationId: organization.id,
        name: 'Tous les Leads Chauds',
      },
    });

    if (!existingSmartList) {
      await prisma.smartList.create({
        data: {
          organizationId: organization.id,
          name: 'Tous les Leads Chauds',
          rulesJson: {
            baseGroup: {
              logicalOperator: 'AND',
              rules: [
                { field: 'contact.stage', operator: 'EQUALS', value: 'LEAD_CHAUD' },
              ],
            },
          },
        },
      });
    }

    console.log(`✅ Sous-compte créé : ${organization.name} | Owner : ${leader.email}`);
  }

  console.log('🎉 Seeding Alpha terminé avec succès !');
}

// Execution guard
if (process.argv[1]?.endsWith('seed.ts')) {
  main()
    .catch((e) => {
      console.error('❌ Erreur fatale lors du seeding :', e);
      process.exit(1);
    })
    .finally(async () => {
      // Libération du pool de connexions Neon
      await prisma.$disconnect();
    });
}

