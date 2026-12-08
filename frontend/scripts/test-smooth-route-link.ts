import { readFileSync } from 'fs';
import { resolve } from 'path';

export async function runSmoothRouteLinkSuite() {
  console.log('Testing SmoothRouteLink and Spinners deactivation...');

  // 1. Verify files exist
  const uiSmooth = resolve(__dirname, '../src/components/ui/SmoothRouteLink.tsx');
  const brandSmooth = resolve(__dirname, '../src/components/brand/SmoothRouteLink.tsx');
  const uiSkeletons = resolve(__dirname, '../src/components/ui/IvorySkeletons.tsx');
  const globalsCss = resolve(__dirname, '../src/app/globals.css');
  const brandIndex = resolve(__dirname, '../src/components/brand/index.ts');

  const uiContent = readFileSync(uiSmooth, 'utf8');
  const brandContent = readFileSync(brandSmooth, 'utf8');
  const skelContent = readFileSync(uiSkeletons, 'utf8');
  const cssContent = readFileSync(globalsCss, 'utf8');
  const indexContent = readFileSync(brandIndex, 'utf8');

  if (!uiContent.includes('export function SmoothRouteLink')) {
    throw new Error('SmoothRouteLink not exported from src/components/ui/SmoothRouteLink.tsx');
  }

  if (!uiContent.includes('useTransition')) {
    throw new Error('useTransition missing from SmoothRouteLink.tsx');
  }

  if (!uiContent.includes('router.push(href)')) {
    throw new Error('router.push missing from SmoothRouteLink.tsx');
  }

  if (!uiContent.includes('data-navigating')) {
    throw new Error('data-navigating attribute missing from SmoothRouteLink.tsx');
  }

  if (!brandContent.includes('SmoothRouteLink')) {
    throw new Error(
      'SmoothRouteLink not re-exported from src/components/brand/SmoothRouteLink.tsx',
    );
  }

  if (!skelContent.includes('SkeletonBlock')) {
    throw new Error('SkeletonBlock missing from src/components/ui/IvorySkeletons.tsx');
  }

  if (!indexContent.includes('SmoothRouteLink')) {
    throw new Error('SmoothRouteLink not exported from src/components/brand/index.ts');
  }

  if (
    !cssContent.includes('.animate-spin') ||
    !cssContent.includes('animation: none !important;')
  ) {
    throw new Error('animate-spin deactivation rule missing from src/app/globals.css');
  }

  console.log('✅ SmoothRouteLink & Spinners deactivation verified successfully');
  return true;
}

if (require.main === module) {
  runSmoothRouteLinkSuite()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
