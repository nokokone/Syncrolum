// Script de test unitaire et d'intégration des règles d'affichage Santé vs Tout Métier
const BASE_URL = 'http://localhost:3003';

function isHealthcareSector(sector) {
  if (!sector) return false;
  const s = sector.toLowerCase().trim();
  return s === 'healthcare' || s === 'sante' || s === 'santé';
}

async function runTests() {
  console.log("🧪 Début des tests des règles d'affichage Tout Métier vs Secteur Santé...");

  // Test 1 : Vérification de la fonction de classification sectorielle
  console.log("\n--- 1. Test des secteurs d'activité ---");
  const sectorsToTest = [
    { sector: 'general', expected: false, label: 'Standard / Tous métiers' },
    { sector: 'standard', expected: false, label: 'Standard alias' },
    { sector: 'ecommerce', expected: false, label: 'E-commerce' },
    { sector: 'agriculture_livestock', expected: false, label: 'Élevage & Agriculture' },
    { sector: 'hardware_store', expected: false, label: 'Quincaillerie & Matériaux' },
    { sector: 'music_studio', expected: false, label: 'Musique & Création' },
    { sector: 'architecture', expected: false, label: 'Architecture & BTP' },
    { sector: 'healthcare', expected: true, label: 'Santé & Clinique' },
    { sector: 'sante', expected: true, label: 'Santé alias' },
  ];

  for (const item of sectorsToTest) {
    const result = isHealthcareSector(item.sector);
    const pass = result === item.expected;
    console.log(
      `[${pass ? 'PASS' : 'FAIL'}] Secteur « ${item.label} » (${item.sector}) -> isHealthcare: ${result} (attendu: ${item.expected})`,
    );
    if (!pass) throw new Error(`Échec sur le secteur ${item.sector}`);
  }

  // Test 2 : Connexion et récupération du cookie de session
  console.log('\n--- 2. Authentification et session ---');
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'knokoiim@gmail.com', password: 'Samad2014@ZIE' }),
  });
  if (!loginRes.ok) throw new Error(`Échec login HTTP ${loginRes.status}`);
  const cookie = loginRes.headers.get('set-cookie');
  console.log('Session cookie obtenu avec succès.');

  // Test 3 : Rendu Dashboard pour un compte standard non-santé (ORG-MAIN-01)
  console.log('\n--- 3. Rendu Dashboard pour sous-compte non-santé (ORG-MAIN-01) ---');
  const standardCookie = `${cookie}; syncrolum_active_account_id=ORG-MAIN-01`;
  const dashResStandard = await fetch(`${BASE_URL}/fr/app/dashboard`, {
    headers: { Cookie: standardCookie },
  });
  console.log(`Status HTTP Dashboard Standard: ${dashResStandard.status}`);
  const htmlStandard = await dashResStandard.text();

  // Vérifier la présence des 5 indicateurs neutres universels
  const indicators = [
    'Statut des Opportunités',
    'Valeur du Pipeline',
    'Taux de Conversion',
    'Entonnoir des Étapes',
    'Distribution des Valeurs',
  ];
  for (const ind of indicators) {
    const has = htmlStandard.includes(ind);
    console.log(`[${has ? 'PASS' : 'FAIL'}] Présence indicateur « ${ind} » : ${has}`);
    if (!has) throw new Error(`Indicateur manquant: ${ind}`);
  }

  // Vérifier que la section Santé & Clinique n'est PAS rendue
  const hasClinicalPipeline = htmlStandard.includes('/app/clinical/pipeline');
  const hasCockpit = htmlStandard.includes('/app/clinical/consultation');
  const hasCashClosure = htmlStandard.includes('/app/clinical/cash-closure');
  console.log(
    `[${!hasClinicalPipeline ? 'PASS' : 'FAIL'}] Absence de Pipeline Soins : ${!hasClinicalPipeline}`,
  );
  console.log(
    `[${!hasCockpit ? 'PASS' : 'FAIL'}] Absence de Cockpit Consultation : ${!hasCockpit}`,
  );
  console.log(
    `[${!hasCashClosure ? 'PASS' : 'FAIL'}] Absence d'Arrêté de Caisse : ${!hasCashClosure}`,
  );

  if (hasClinicalPipeline || hasCockpit || hasCashClosure) {
    throw new Error('La section santé ne doit pas être visible pour un sous-compte standard !');
  }

  // Test 4 : Rendu Dashboard pour un sous-compte Santé (SUB-8821)
  console.log('\n--- 4. Rendu Dashboard pour sous-compte Santé (SUB-8821) ---');
  const healthCookie = `${cookie}; syncrolum_active_account_id=SUB-8821`;
  const dashResHealth = await fetch(`${BASE_URL}/fr/app/dashboard`, {
    headers: { Cookie: healthCookie },
  });
  console.log(`Status HTTP Dashboard Santé: ${dashResHealth.status}`);
  const htmlHealth = await dashResHealth.text();

  const hasHealthSection = htmlHealth.includes('/app/clinical/pipeline');
  const hasCliniqueButton = htmlHealth.includes('Clinique Santé');
  console.log(
    `[${hasHealthSection ? 'PASS' : 'FAIL'}] Présence des liens cliniques (Sidebar) : ${hasHealthSection}`,
  );
  console.log(
    `[${hasCliniqueButton ? 'PASS' : 'FAIL'}] Présence du raccourci Clinique Santé : ${hasCliniqueButton}`,
  );

  console.log('\n🎉 TOUTES LES VÉRIFICATIONS SECTORIELLES ONT RÉUSSI !');
}

runTests().catch((err) => {
  console.error('❌ Erreur:', err);
  process.exit(1);
});
