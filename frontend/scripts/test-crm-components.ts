import React from 'react';
import ReactDOMServer from 'react-dom/server';

// Intercept require to bypass server-only module in pure Node test
const Module = require('module');
const originalRequire = Module.prototype.require;
Module.prototype.require = function (id: string, ...args: any[]) {
  if (id.includes('contact-profile') || id === '@/app/actions/contact-profile') {
    return {
      fetchContactProfile360: async () => ({ success: true, data: null }),
      sendContactMessage: async () => ({ success: true }),
      addContactTag: async () => ({ success: true }),
      updateContactStage: async () => ({ success: true }),
    };
  }
  return originalRequire.apply(this, [id, ...args]);
};

// Now import ContactProfile360
const {
  default: ContactProfile360,
} = require('../src/app/[locale]/app/contacts/ContactProfile360');

function runTests() {
  console.log('🧪 Test: ContactProfile360 SSR Rendering & Tokens...');

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(ContactProfile360, {
      isOpen: true,
      onClose: () => {},
      contactId: 'mock-1',
      organizationId: 'org-test',
    }),
  );

  if (!html.includes('#F4F1EA')) {
    throw new Error('❌ Test failed: ContactProfile360 ivory canvas background missing.');
  }
  if (!html.includes('#0E1512')) {
    throw new Error('❌ Test failed: ContactProfile360 dark panel token missing.');
  }
  if (!html.includes('#1FD67A')) {
    throw new Error('❌ Test failed: ContactProfile360 signature green token missing.');
  }

  console.log(
    '  ✓ ContactProfile360 rendered with proper design tokens (#F4F1EA, #0E1512, #1FD67A).',
  );
  console.log('✅ ALL CRM components tests passed!');
}

runTests();
