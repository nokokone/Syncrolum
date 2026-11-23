import { describe, it, expect } from 'vitest';
import {
  validateFilePath,
  validateFileContent,
  normalizeFilePath,
  detectLanguageFromPath,
  detectFileTypeFromPath,
  isProtectedProjectFile,
  ALLOWED_EXTENSIONS,
} from '../file-validator';
import { diagnoseCode } from '../code-diagnostics';
import { formatCode, computeCodeDiff } from '../code-sync';

describe('AI Studio Code Editor — File Validator', () => {
  it('normalise correctement les chemins de fichiers', () => {
    expect(normalizeFilePath('/styles//main.css')).toBe('styles/main.css');
    expect(normalizeFilePath('scripts\\app.js')).toBe('scripts/app.js');
    expect(normalizeFilePath('  index.html  ')).toBe('index.html');
  });

  it('valide les extensions autorisées', () => {
    const validPaths = [
      'index.html',
      'styles/main.css',
      'scripts/app.js',
      'components/Card.tsx',
      'data/config.json',
      'assets/logo.svg',
      'README.md',
    ];

    for (const p of validPaths) {
      const res = validateFilePath(p);
      expect(res.valid).toBe(true);
      expect(res.normalizedPath).toBe(normalizeFilePath(p));
    }
  });

  it('rejette formellement les tentatives de path traversal et chemins dangereux', () => {
    const dangerousPaths = [
      '../secret.txt',
      'styles/../../etc/passwd',
      './../root.key',
      '/var/log/app.log',
      'C:\\Windows\\System32\\cmd.exe',
      'test.exe',
      'script.php',
      'backend.py',
      'bash.sh',
      'name<with>invalid*chars.html',
    ];

    for (const p of dangerousPaths) {
      const res = validateFilePath(p);
      expect(res.valid).toBe(false);
      expect(res.error).toBeDefined();
    }
  });

  it('détecte correctement le langage et le type court', () => {
    expect(detectLanguageFromPath('styles/theme.css')).toBe('css');
    expect(detectLanguageFromPath('index.html')).toBe('html');
    expect(detectLanguageFromPath('scripts/main.js')).toBe('javascript');
    expect(detectLanguageFromPath('components/Header.tsx')).toBe('typescript');
    expect(detectLanguageFromPath('settings.json')).toBe('json');

    expect(detectFileTypeFromPath('scripts/main.js')).toBe('js');
    expect(detectFileTypeFromPath('components/Header.tsx')).toBe('ts');
  });

  it('vérifie la taille maximale de fichier autorisée', () => {
    const smallContent = 'console.log("hello world");';
    const smallRes = validateFileContent(smallContent);
    expect(smallRes.valid).toBe(true);

    // Contenu dépassant 2 Mo
    const bigContent = 'x'.repeat(2 * 1024 * 1024 + 10);
    const bigRes = validateFileContent(bigContent);
    expect(bigRes.valid).toBe(false);
    expect(bigRes.error).toContain('dépasse la limite autorisée');
  });

  it('protège le fichier principal index.html contre la suppression', () => {
    expect(isProtectedProjectFile('index.html')).toBe(true);
    expect(isProtectedProjectFile('/index.html')).toBe(true);
    expect(isProtectedProjectFile('INDEX.HTML')).toBe(true);
    expect(isProtectedProjectFile('styles/index.html')).toBe(false);
    expect(isProtectedProjectFile('about.html')).toBe(false);
  });
});

describe('AI Studio Code Editor — Code Diagnostics', () => {
  it('détecte les erreurs de syntaxe JSON avec ligne et colonne', () => {
    const badJson = '{\n  "name": "Syncrolum",\n  "status": \n}';
    const diags = diagnoseCode({ path: 'config.json', content: badJson });

    expect(diags.length).toBeGreaterThan(0);
    const err = diags[0];
    expect(err?.severity).toBe('error');
    expect(err?.ruleId).toBe('json-syntax-error');
    expect(err?.line).toBeDefined();
  });

  it('détecte les balises <script> et <style> non fermées dans le HTML', () => {
    const htmlWithUnclosedScript = `
      <!DOCTYPE html>
      <html>
      <head>
        <script>
          console.log("hello");
      </head>
      <body></body>
      </html>
    `;

    const diags = diagnoseCode({ path: 'index.html', content: htmlWithUnclosedScript });
    expect(diags.some((d) => d.ruleId === 'html-unclosed-script')).toBe(true);
  });

  it('détecte les références de fichiers locaux manquantes', () => {
    const htmlWithMissingRef = `
      <!DOCTYPE html>
      <html>
      <head>
        <link rel="stylesheet" href="styles/missing.css">
        <script src="scripts/notfound.js"></script>
      </head>
      <body>
        <a href="https://google.com">Externe OK</a>
        <a href="#section">Ancre OK</a>
      </body>
      </html>
    `;

    const existingFiles = [{ path: 'index.html' }, { path: 'styles/existing.css' }];
    const diags = diagnoseCode({ path: 'index.html', content: htmlWithMissingRef }, existingFiles);

    const missingAssets = diags.filter((d) => d.ruleId === 'missing-local-asset');
    expect(missingAssets.length).toBe(2);
    expect(missingAssets[0]?.message).toContain('styles/missing.css');
    expect(missingAssets[1]?.message).toContain('scripts/notfound.js');
  });

  it('détecte les accolades non équilibrées en CSS', () => {
    const badCss = `
      body {
        margin: 0;
      
      .hero {
        color: #0d9488;
      }
    `;

    const diags = diagnoseCode({ path: 'styles/main.css', content: badCss });
    expect(diags.some((d) => d.ruleId === 'css-unclosed-brace')).toBe(true);
  });
});

describe('AI Studio Code Editor — Code Sync & Formatter', () => {
  it('formate correctement le JSON', () => {
    const unformatted = '{"a":1,"b":[1,2,3]}';
    const formatted = formatCode(unformatted, 'json');
    expect(formatted).toBe('{\n  "a": 1,\n  "b": [\n    1,\n    2,\n    3\n  ]\n}');
  });

  it('calcule un diff unifié propre entre deux versions de code', () => {
    const oldCode = 'line 1\nline 2\nline 3';
    const newCode = 'line 1\nline 2 modified\nline 3\nline 4 added';

    const diff = computeCodeDiff(oldCode, newCode);
    expect(diff.length).toBeGreaterThan(0);

    const added = diff.filter((d) => d.type === 'added');
    const removed = diff.filter((d) => d.type === 'removed');
    const unchanged = diff.filter((d) => d.type === 'unchanged');

    expect(unchanged.some((d) => d.content === 'line 1')).toBe(true);
    expect(removed.some((d) => d.content === 'line 2')).toBe(true);
    expect(added.some((d) => d.content === 'line 2 modified')).toBe(true);
    expect(added.some((d) => d.content === 'line 4 added')).toBe(true);
  });
});
