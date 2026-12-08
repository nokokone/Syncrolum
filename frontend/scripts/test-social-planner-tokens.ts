import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { SocialPlannerHub } from '../src/components/social/SocialPlannerHub';
import SocialAndSequencesPage from '../src/components/socialAndSequences/SocialAndSequencesPage';

function runTests() {
  console.log('🧪 Test: SocialPlannerHub & SocialAndSequencesPage SSR Rendering & Tokens...');

  // Test 1: SocialPlannerHub
  const plannerHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(SocialPlannerHub, {}),
  );

  if (!plannerHtml.includes('#0E1512')) {
    throw new Error('❌ Test failed: SocialPlannerHub dark panel / active token missing.');
  }
  if (!plannerHtml.includes('#1FD67A')) {
    throw new Error('❌ Test failed: SocialPlannerHub signature green token missing.');
  }
  if (!plannerHtml.includes('#E3DDD2')) {
    throw new Error('❌ Test failed: SocialPlannerHub ivory border token missing.');
  }

  console.log('  ✓ SocialPlannerHub rendered with proper tokens.');

  // Test 2: SocialAndSequencesPage
  const pageHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(SocialAndSequencesPage, {}),
  );

  if (!pageHtml.includes('#F4F1EA')) {
    throw new Error('❌ Test failed: SocialAndSequencesPage ivory canvas missing.');
  }
  if (!pageHtml.includes('#0E1512')) {
    throw new Error('❌ Test failed: SocialAndSequencesPage dark header missing.');
  }
  if (!pageHtml.includes('#1FD67A')) {
    throw new Error('❌ Test failed: SocialAndSequencesPage signature green missing.');
  }

  console.log('  ✓ SocialAndSequencesPage rendered with proper tokens.');
  console.log('✅ ALL Social Planner & Marketing tests passed!');
}

runTests();
