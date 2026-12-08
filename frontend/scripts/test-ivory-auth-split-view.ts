import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { IntlProvider } from 'use-intl';
import { IvoryAuthSplitView } from '../src/components/auth/IvoryAuthSplitView';
import { AuthSplitScreen } from '../src/components/auth/AuthSplitScreen';

function runTests() {
  console.log('🧪 Test: IvoryAuthSplitView & AuthSplitScreen SSR Rendering...');

  // Test 1: IvoryAuthSplitView Mode Login
  const loginHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(IvoryAuthSplitView, {
      mode: 'login',
      onSwitchMode: () => {},
    }),
  );

  if (!loginHtml.includes('Bon retour parmi nous.')) {
    throw new Error('❌ Test failed: Login title missing.');
  }
  if (!loginHtml.includes('#0E1512')) {
    throw new Error('❌ Test failed: Dark panel color token missing.');
  }
  if (!loginHtml.includes('#1FD67A')) {
    throw new Error('❌ Test failed: Signature green token missing.');
  }
  if (!loginHtml.includes('Se connecter')) {
    throw new Error('❌ Test failed: Login button text missing.');
  }

  console.log('  ✓ IvoryAuthSplitView Mode Login rendered successfully with proper tokens.');

  // Test 2: IvoryAuthSplitView Mode Register
  const registerHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(IvoryAuthSplitView, {
      mode: 'register',
      onSwitchMode: () => {},
    }),
  );

  if (!registerHtml.includes('Créez votre espace de travail.')) {
    throw new Error('❌ Test failed: Register title missing.');
  }
  if (!registerHtml.includes('Nom complet')) {
    throw new Error('❌ Test failed: Full name input missing in register mode.');
  }
  if (!registerHtml.includes('Organisation / Entreprise')) {
    throw new Error('❌ Test failed: Company input missing in register mode.');
  }
  if (!registerHtml.includes('Créer mon compte')) {
    throw new Error('❌ Test failed: Register button text missing.');
  }

  console.log('  ✓ IvoryAuthSplitView Mode Register rendered successfully with proper inputs.');

  // Test 3: AuthSplitScreen Mode Signup (wrapped in IntlProvider for useLocale)
  const authSignupHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(
      IntlProvider,
      { locale: 'fr', messages: {} },
      React.createElement(AuthSplitScreen, {
        initialMode: 'signup',
      }),
    ),
  );

  if (!authSignupHtml.includes('Créez votre espace de travail')) {
    throw new Error('❌ Test failed: AuthSplitScreen signup title missing.');
  }
  if (!authSignupHtml.includes('#F4F1EA')) {
    throw new Error('❌ Test failed: AuthSplitScreen ivory canvas missing.');
  }
  if (!authSignupHtml.includes('#0E1512')) {
    throw new Error('❌ Test failed: AuthSplitScreen dark panel token missing.');
  }
  if (!authSignupHtml.includes('#1FD67A')) {
    throw new Error('❌ Test failed: AuthSplitScreen signature green token missing.');
  }

  console.log(
    '  ✓ AuthSplitScreen Mode Signup rendered successfully with Ivory Design System tokens.',
  );

  // Test 4: AuthSplitScreen Mode Login
  const authLoginHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(
      IntlProvider,
      { locale: 'fr', messages: {} },
      React.createElement(AuthSplitScreen, {
        initialMode: 'login',
      }),
    ),
  );

  if (!authLoginHtml.includes('Bon retour parmi nous')) {
    throw new Error('❌ Test failed: AuthSplitScreen login title missing.');
  }
  if (!authLoginHtml.includes('Se connecter')) {
    throw new Error('❌ Test failed: AuthSplitScreen login button missing.');
  }

  console.log('  ✓ AuthSplitScreen Mode Login rendered successfully.');
  console.log('✅ ALL Auth tests passed!');
}

runTests();
