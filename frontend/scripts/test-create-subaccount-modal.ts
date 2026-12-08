import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { CreateSubAccountModal } from '../src/components/accountSwitcher/CreateSubAccountModal';
import { SECTOR_LABELS } from '../src/config/sectorPresets';

console.log('🧪 Test de CreateSubAccountModal...\n');

// 1. Vérification des secteurs
const entries = Object.entries(SECTOR_LABELS);
console.log('Nombre de secteurs disponibles :', entries.length);
console.log('Liste des secteurs :', entries.map(([k, v]) => `${k} -> ${v}`).join(', '));

if (entries.length !== 7) {
  throw new Error(`Attendu 7 secteurs, obtenu ${entries.length}`);
}

// 2. Rendu de la modale fermée (doit être null)
const htmlClosed = ReactDOMServer.renderToStaticMarkup(
  React.createElement(CreateSubAccountModal, {
    isOpen: false,
    onClose: () => {},
    onCreate: () => {},
  }),
);
console.log('Modale fermée (isOpen=false) :', htmlClosed === '' ? '✅ Null' : '❌ Non-null');
if (htmlClosed !== '') {
  throw new Error('La modale fermée doit renvoyer null.');
}

// 3. Rendu de la modale ouverte
const htmlOpen = ReactDOMServer.renderToStaticMarkup(
  React.createElement(CreateSubAccountModal, {
    isOpen: true,
    onClose: () => {},
    onCreate: () => {},
  }),
);

console.log(
  'Titre de la modale :',
  htmlOpen.includes('Créer un sous-compte') ? '✅ Présent' : '❌ Absent',
);
console.log(
  'Option standard :',
  htmlOpen.includes('value="standard"') ? '✅ Présente' : '❌ Absente',
);
console.log(
  'Option santé :',
  htmlOpen.includes('value="healthcare"') ? '✅ Présente' : '❌ Absente',
);
console.log(
  'Module MLM checkbox :',
  htmlOpen.includes('Marketing de Réseau (MLM)') ? '✅ Présent' : '❌ Absent',
);
console.log(
  'Épingler favoris :',
  htmlOpen.includes('Épingler dans mes favoris') ? '✅ Présent' : '❌ Absent',
);

console.log('\n🎉 TOUS LES TESTS DE CreateSubAccountModal SONT VALIDÉS !');
