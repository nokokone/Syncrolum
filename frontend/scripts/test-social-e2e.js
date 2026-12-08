// Script de vérification end-to-end de la suite Social Planner et Account Switcher
const BASE_URL = 'http://localhost:3003';

async function runVerification() {
  console.log('🚀 Démarrage de la vérification End-to-End...');

  // 1. Test /api/workspaces GET
  console.log('\n1. Test GET /api/workspaces');
  const resWorkspaces = await fetch(`${BASE_URL}/api/workspaces`);
  const dataWorkspaces = await resWorkspaces.json();
  console.log(
    `Status: ${resWorkspaces.status}, Accounts count: ${dataWorkspaces.accounts?.length}`,
  );
  if (!resWorkspaces.ok || !dataWorkspaces.accounts?.length) {
    throw new Error('Échec GET /api/workspaces');
  }
  const testWorkspaceId = dataWorkspaces.accounts[0].id || 'SUB-8821';
  console.log(`Compte de test sélectionné : ${testWorkspaceId}`);

  // 2. Test /api/social/posts GET
  console.log(`\n2. Test GET /api/social/posts?workspaceId=${testWorkspaceId}`);
  const resPosts = await fetch(
    `${BASE_URL}/api/social/posts?workspaceId=${encodeURIComponent(testWorkspaceId)}`,
  );
  const dataPosts = await resPosts.json();
  console.log(
    `Status: ${resPosts.status}, Posts count: ${dataPosts.posts?.length}, Cached: ${dataPosts.cached}`,
  );
  if (!resPosts.ok) {
    throw new Error('Échec GET /api/social/posts');
  }

  // 3. Test /api/social/posts POST
  console.log('\n3. Test POST /api/social/posts');
  const newPostPayload = {
    workspaceId: testWorkspaceId,
    title: 'Post E2E Test Automatisé',
    excerpt: 'Vérification de la création de publication pour le sous-compte.',
    channels: ['FB', 'IG', 'LI'],
    timeText: '11:15',
    timezone: 'GMT+0',
    status: 'Programmé',
  };
  const resCreatePost = await fetch(`${BASE_URL}/api/social/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(newPostPayload),
  });
  const dataCreatePost = await resCreatePost.json();
  console.log(`Status: ${resCreatePost.status}, Created ID: ${dataCreatePost.post?.id}`);
  if (!resCreatePost.ok || !dataCreatePost.post?.id) {
    throw new Error('Échec POST /api/social/posts');
  }
  const createdPostId = dataCreatePost.post.id;

  // 4. Test /api/social/posts PATCH (Update / Drag & Drop simulation)
  console.log(`\n4. Test PATCH /api/social/posts (id=${createdPostId})`);
  const resPatchPost = await fetch(`${BASE_URL}/api/social/posts`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: createdPostId,
      title: 'Post E2E Test Automatisé (Mis à jour)',
      timeText: '14:30',
      dateText: 'Lundi 30 Nov. 2026',
    }),
  });
  const dataPatchPost = await resPatchPost.json();
  console.log(`Status: ${resPatchPost.status}, Updated Title: ${dataPatchPost.post?.title}`);
  if (!resPatchPost.ok || dataPatchPost.post?.timeText !== '14:30') {
    throw new Error('Échec PATCH /api/social/posts');
  }

  // 5. Test /api/social/intelligence-and-alerts GET
  console.log(`\n5. Test GET /api/social/intelligence-and-alerts?workspaceId=${testWorkspaceId}`);
  const resIntel = await fetch(
    `${BASE_URL}/api/social/intelligence-and-alerts?workspaceId=${encodeURIComponent(testWorkspaceId)}`,
  );
  const dataIntel = await resIntel.json();
  console.log(
    `Status: ${resIntel.status}, Topics count: ${dataIntel.topics?.length}, Alerts count: ${dataIntel.alerts?.length}`,
  );
  if (!resIntel.ok) {
    throw new Error('Échec GET /api/social/intelligence-and-alerts');
  }

  // 6. Test /api/social/intelligence-and-alerts POST (Add Topic)
  console.log('\n6. Test POST /api/social/intelligence-and-alerts (Add Topic)');
  const resTopic = await fetch(`${BASE_URL}/api/social/intelligence-and-alerts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      workspaceId: testWorkspaceId,
      keyword: 'Télémédecine & IA Santé',
      networks: ['FB', 'LI'],
    }),
  });
  const dataTopic = await resTopic.json();
  console.log(`Status: ${resTopic.status}, Topic Keyword: ${dataTopic.topic?.keyword}`);
  if (!resTopic.ok || !dataTopic.topic?.keyword) {
    throw new Error('Échec POST topic /api/social/intelligence-and-alerts');
  }

  // 7. Test /api/social/posts DELETE
  console.log(`\n7. Test DELETE /api/social/posts?id=${createdPostId}`);
  const resDelete = await fetch(
    `${BASE_URL}/api/social/posts?id=${encodeURIComponent(createdPostId)}`,
    {
      method: 'DELETE',
    },
  );
  const dataDelete = await resDelete.json();
  console.log(`Status: ${resDelete.status}, DeletedId: ${dataDelete.deletedId}`);
  if (!resDelete.ok) {
    throw new Error('Échec DELETE /api/social/posts');
  }

  console.log('\n🎉 TOUS LES TESTS END-TO-END ONT RÉUSSI AVEC SUCCÈS !');
}

runVerification().catch((err) => {
  console.error('❌ Erreur de test:', err);
  process.exit(1);
});
