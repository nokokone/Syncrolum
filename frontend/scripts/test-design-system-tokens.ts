import { SYNCROLUM_TOKENS, BUTTON_CLASSES } from '../src/config/syncrolumDesignSystem';

console.log('🧪 Test des tokens du Design System Syncrolum...\n');

console.log('Canvas Ivory :', SYNCROLUM_TOKENS.colors.canvasIvory);
console.log('Dark Panel :', SYNCROLUM_TOKENS.colors.darkPanel);
console.log('Signature Green :', SYNCROLUM_TOKENS.colors.signatureGreen);
console.log('Button Primary Class :', BUTTON_CLASSES.primary);

if (SYNCROLUM_TOKENS.colors.canvasIvory !== '#F4F1EA') throw new Error('canvasIvory mismatch');
if (SYNCROLUM_TOKENS.colors.darkPanel !== '#0E1512') throw new Error('darkPanel mismatch');
if (SYNCROLUM_TOKENS.colors.signatureGreen !== '#1FD67A')
  throw new Error('signatureGreen mismatch');

console.log('\n🎉 TOUS LES TOKENS SONT CONFORMES ET VALIDÉS !');
