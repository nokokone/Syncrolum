/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { prisma } from '@/lib/server/prisma';
import {
  OFFICIAL_AI_STUDIO_TEMPLATES,
  type OfficialTemplateDefinition,
} from './official-templates-seed';
import { compileLayoutTreeToHtml } from '@/lib/syncrolum/ai-studio/engine/generator';
import { healAndSanitizeBundle } from '@/lib/syncrolum/ai-studio/engine/code-healing';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export interface ListTemplatesParams {
  organizationId: string;
  category?: string | null;
  search?: string | null;
  scope?: 'ALL' | 'OFFICIAL' | 'TEAM';
}

export async function listTemplates(params: ListTemplatesParams) {
  const { organizationId, category, search, scope = 'ALL' } = params;

  // 1. Modèles Officiels Système
  const officialList = OFFICIAL_AI_STUDIO_TEMPLATES.map((t) => ({
    id: t.id,
    name: t.name,
    title: t.title || t.name,
    slug: t.slug,
    category: t.category,
    projectType: t.projectType,
    description: t.description,
    niche: t.niche,
    tags: t.tags,
    designDna: t.designDna,
    pagesCount: t.pages.length,
    pages: t.pages.map((p) => ({ title: p.title, slug: p.slug, isHomePage: p.isHomePage })),
    isOfficial: true,
    isTeamTemplate: false,
    usageCount: 0,
  }));

  // 2. Modèles de l'Organisation (privés)
  let teamTemplatesFromDb: any[] = [];
  try {
    teamTemplatesFromDb = await prisma.aIStudioTemplate.findMany({
      where: {
        organizationId,
        isOfficial: false,
      },
      orderBy: { createdAt: 'desc' },
    });
  } catch {
    teamTemplatesFromDb = [];
  }

  const teamList = teamTemplatesFromDb.map((t) => {
    const pages = Array.isArray(t.pagesJson) ? t.pagesJson : [];
    return {
      id: t.id,
      name: t.name || t.title,
      title: t.title,
      slug: t.slug,
      category: t.category,
      projectType: t.type || 'WEBSITE',
      description: t.description,
      niche: 'Modèle interne d’équipe',
      tags: ['Équipe', t.category],
      designDna: t.designDna,
      pagesCount: pages.length,
      pages: pages.map((p: any) => ({
        title: p.title || 'Page',
        slug: p.slug || 'page',
        isHomePage: Boolean(p.isHomePage),
      })),
      isOfficial: false,
      isTeamTemplate: true,
      usageCount: t.usageCount,
    };
  });

  let merged = [];
  if (scope === 'OFFICIAL') {
    merged = officialList;
  } else if (scope === 'TEAM') {
    merged = teamList;
  } else {
    merged = [...teamList, ...officialList];
  }

  // Filtrage par catégorie
  if (category && category !== 'ALL') {
    merged = merged.filter((t) => t.category.toUpperCase() === category.toUpperCase());
  }

  // Filtrage par recherche textuelle
  if (search) {
    const q = search.toLowerCase();
    merged = merged.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.niche.toLowerCase().includes(q) ||
        t.tags.some((tag: string) => tag.toLowerCase().includes(q)),
    );
  }

  const categories = ['ALL', 'BUSINESS', 'MARKETING', 'ECOMMERCE', 'FORMATION', 'MLM', 'WEB_APP'];

  return {
    templates: merged,
    totalCount: merged.length,
    officialCount: officialList.length,
    teamCount: teamList.length,
    categories,
  };
}

export async function instantiateTemplate(params: {
  templateId: string;
  organizationId: string;
  userId: string;
  projectName?: string;
}) {
  const { templateId, organizationId, userId, projectName } = params;

  // 1. Chercher dans les modèles officiels
  const official = OFFICIAL_AI_STUDIO_TEMPLATES.find((t) => t.id === templateId);

  let templatePages: any[] = [];
  let templateFiles: any[] = [];
  let templateDna: any = null;
  let templateType = 'WEBSITE';
  let templateName = '';
  let templateDescription = '';
  let dbTemplateId: string | null = null;

  if (official) {
    templateName = official.name;
    templateDescription = official.description;
    templateType = official.projectType;
    templateDna = official.designDna;
    templatePages = official.pages;
  } else {
    // 2. Chercher dans la base de données
    const dbTemplate = await prisma.aIStudioTemplate.findUnique({
      where: { id: templateId },
    });

    if (!dbTemplate) {
      throw new Error('Modèle introuvable.');
    }

    if (!dbTemplate.isOfficial && dbTemplate.organizationId !== organizationId) {
      throw new Error('Accès non autorisé à ce modèle.');
    }

    dbTemplateId = dbTemplate.id;
    templateName = dbTemplate.name || dbTemplate.title;
    templateDescription = dbTemplate.description;
    templateType = dbTemplate.type;
    templateDna = dbTemplate.designDna;
    templatePages = Array.isArray(dbTemplate.pagesJson) ? dbTemplate.pagesJson : [];
    templateFiles = Array.isArray(dbTemplate.filesJson) ? dbTemplate.filesJson : [];
  }

  const finalName = projectName || `${templateName} (${new Date().toLocaleDateString('fr-FR')})`;
  const baseSlug = slugify(finalName);
  let finalSlug = baseSlug;
  let counter = 1;
  while (
    await prisma.aIStudioProject.findUnique({
      where: {
        organizationId_slug: {
          organizationId,
          slug: finalSlug,
        },
      },
    })
  ) {
    finalSlug = `${baseSlug}-${counter++}`;
  }

  // 3. Transaction de clonage profond
  const project = await prisma.$transaction(async (tx) => {
    const proj = await tx.aIStudioProject.create({
      data: {
        organizationId,
        userId,
        createdByUserId: userId,
        name: finalName,
        slug: finalSlug,
        type: templateType,
        projectType: templateType,
        status: 'READY',
        description: templateDescription,
        designDna: templateDna,
        designDnaJson: templateDna,
      },
    });

    // Création de la conversation initiale
    await tx.aIStudioConversation.create({
      data: {
        projectId: proj.id,
        title: `Projet généré depuis le modèle : ${templateName}`,
        messages: {
          create: [
            {
              role: 'ASSISTANT',
              content: `Bonjour ! Votre projet a été initialisé avec succès à partir du modèle officiel **${templateName}**. Vous pouvez maintenant personnaliser les textes, couleurs, blocs et formulaires directement depuis le Visual Builder ou le Chat IA.`,
              actionType: 'GENERATE_LAYOUT',
              actionPayload: { pagesCount: templatePages.length },
            },
          ],
        },
      },
    });

    // Création des pages
    for (let i = 0; i < templatePages.length; i++) {
      const p = templatePages[i];
      const pageSlug = p.slug || (i === 0 ? 'accueil' : `page-${i + 1}`);
      const isHome = Boolean(p.isHomePage ?? i === 0);
      const layoutTree = p.layoutTree || { version: '1.0', nodes: [] };

      await tx.aIStudioPage.create({
        data: {
          projectId: proj.id,
          organizationId,
          title: p.title || `Page ${i + 1}`,
          slug: pageSlug,
          path: isHome ? '/' : `/${pageSlug}`,
          isHomePage: isHome,
          order: i,
          seoTitle: p.seoTitle || p.title,
          seoDescription: p.seoDescription || '',
          layoutTreeJson: layoutTree,
        },
      });

      // Si le modèle n'avait pas de fichiers pré-compilés, compiler la page HTML
      if (templateFiles.length === 0) {
        const compiled = compileLayoutTreeToHtml(layoutTree, templateDna);
        const healed = healAndSanitizeBundle(compiled.html, compiled.css, compiled.js);
        const finalHtml = healed.html;
        const fileName = isHome ? 'index.html' : `${pageSlug}.html`;

        await tx.aIStudioFile.create({
          data: {
            projectId: proj.id,
            organizationId,
            path: fileName,
            filePath: fileName,
            language: 'html',
            fileType: 'html',
            content: finalHtml,
            sizeBytes: Buffer.byteLength(finalHtml, 'utf-8'),
          },
        });
      }
    }

    // Si le modèle contenait des fichiers personnalisés (ex: CSS/JS/images)
    for (const f of templateFiles) {
      await tx.aIStudioFile.create({
        data: {
          projectId: proj.id,
          organizationId,
          path: f.path,
          filePath: f.path,
          language: f.language || 'html',
          fileType: f.fileType || 'html',
          content: f.content,
          sizeBytes: Buffer.byteLength(f.content, 'utf-8'),
        },
      });
    }

    // Incrémenter le compteur d'utilisation en base si modèle DB
    if (dbTemplateId) {
      await tx.aIStudioTemplate.update({
        where: { id: dbTemplateId },
        data: { usageCount: { increment: 1 } },
      });
    }

    return proj;
  });

  return {
    success: true,
    projectId: project.id,
    slug: project.slug,
    name: project.name,
    pagesCount: templatePages.length,
  };
}

export async function saveProjectAsTemplate(params: {
  projectId: string;
  organizationId: string;
  userId: string;
  title: string;
  description?: string | undefined;
  category?: string | undefined;
}) {
  const { projectId, organizationId, title, description, category = 'BUSINESS' } = params;

  // 1. Récupérer le projet avec ses pages et fichiers
  const project = await prisma.aIStudioProject.findUnique({
    where: { id: projectId },
    include: {
      pages: { orderBy: { order: 'asc' } },
      files: true,
    },
  });

  if (!project || project.organizationId !== organizationId) {
    throw new Error('Projet introuvable ou accès non autorisé.');
  }

  // 2. Construire un slug unique pour le modèle
  const baseSlug = slugify(title);
  let templateSlug = `team-${baseSlug}`;
  let counter = 1;
  while (await prisma.aIStudioTemplate.findUnique({ where: { slug: templateSlug } })) {
    templateSlug = `team-${baseSlug}-${counter++}`;
  }

  // 3. Préparer le snapshot des pages et fichiers
  const pagesSnapshot = project.pages.map((p) => ({
    title: p.title,
    slug: p.slug,
    isHomePage: p.isHomePage,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    layoutTree: p.layoutTreeJson,
  }));

  const filesSnapshot = project.files.map((f) => ({
    path: f.path,
    content: f.content,
    fileType: f.fileType,
    language: f.language,
  }));

  // 4. Créer le modèle d'équipe dans la base de données
  const template = await prisma.aIStudioTemplate.create({
    data: {
      organizationId,
      title,
      name: title,
      slug: templateSlug,
      category: category.toUpperCase(),
      type: project.type || 'WEBSITE',
      description:
        description ||
        project.description ||
        `Modèle d'équipe créé depuis le projet ${project.name}`,
      designDna: (project.designDnaJson || project.designDna || {}) as any,
      pagesJson: pagesSnapshot as any,
      filesJson: filesSnapshot as any,
      isOfficial: false,
      isFeatured: false,
    },
  });

  return {
    success: true,
    template: {
      id: template.id,
      name: template.name || template.title,
      slug: template.slug,
      category: template.category,
    },
  };
}

export async function deleteCustomTemplate(params: { templateId: string; organizationId: string }) {
  const { templateId, organizationId } = params;

  const template = await prisma.aIStudioTemplate.findUnique({
    where: { id: templateId },
  });

  if (!template) {
    throw new Error('Modèle introuvable.');
  }

  if (template.isOfficial) {
    throw new Error(
      'Action interdite : les modèles officiels système ne peuvent pas être supprimés.',
    );
  }

  if (template.organizationId !== organizationId) {
    throw new Error('Action non autorisée sur ce modèle.');
  }

  await prisma.aIStudioTemplate.delete({
    where: { id: templateId },
  });

  return { success: true };
}
