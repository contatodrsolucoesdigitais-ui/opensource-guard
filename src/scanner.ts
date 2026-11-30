import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export type Finding = { id: string; level: 'pass' | 'warn' | 'fail'; title: string; detail: string; recommendation: string };
export type ScanResult = { project: string; path: string; score: number; grade: string; manifests: string[]; findings: Finding[]; generatedAt: string };

const files = (root: string) => new Set(readdirSync(root, { withFileTypes: true }).filter(e => e.isFile()).map(e => e.name));
const has = (root: string, name: string) => existsSync(join(root, name));
const read = (root: string, name: string) => { try { return readFileSync(join(root, name), 'utf8'); } catch { return ''; } };

export function scanProject(root: string): ScanResult {
  const abs = root || process.cwd();
  if (!existsSync(abs) || !statSync(abs).isDirectory()) throw new Error(`Directory not found: ${abs}`);
  const top = files(abs);
  const findings: Finding[] = [];
  const manifests: string[] = [];
  const add = (id: string, level: Finding['level'], title: string, detail: string, recommendation: string) => findings.push({ id, level, title, detail, recommendation });

  for (const manifest of ['package.json', 'pyproject.toml', 'Cargo.toml', 'Gemfile', 'go.mod']) if (top.has(manifest)) manifests.push(manifest);
  if (manifests.length) add('manifest', 'pass', 'Project manifest detected', `Detected: ${manifests.join(', ')}`, 'Keep dependency metadata current and documented.');
  else add('manifest', 'warn', 'No recognized project manifest', 'No package or module manifest was found at the repository root.', 'Add the manifest used by your package manager.');

  const docs = [
    ['license', 'LICENSE', 'License file', 'Add a clear SPDX-compatible license so users know how they may reuse the project.'],
    ['readme', 'README.md', 'README documentation', 'Explain installation, usage, scope, and support expectations in README.md.'],
    ['contributing', 'CONTRIBUTING.md', 'Contribution guide', 'Add a short guide covering setup, tests, pull requests, and code style.'],
    ['security', 'SECURITY.md', 'Security policy', 'Publish supported versions and a private vulnerability-reporting process.']
  ] as const;
  for (const [id, file, title, recommendation] of docs) add(id, has(abs, file) ? 'pass' : 'warn', title, has(abs, file) ? `${file} is present.` : `${file} is missing.`, recommendation);

  const workflowDir = join(abs, '.github', 'workflows');
  const hasWorkflow = existsSync(workflowDir) && readdirSync(workflowDir).some(name => name.endsWith('.yml') || name.endsWith('.yaml'));
  add('ci', hasWorkflow ? 'pass' : 'warn', 'Continuous integration', hasWorkflow ? 'A GitHub Actions workflow was found.' : 'No GitHub Actions workflow was found.', 'Run build and tests automatically on pull requests.');

  const testDirs = ['test', 'tests', '__tests__', 'spec'];
  const hasTests = testDirs.some(dir => existsSync(join(abs, dir)));
  add('tests', hasTests ? 'pass' : 'warn', 'Automated tests', hasTests ? 'A conventional test directory was found.' : 'No conventional test directory was found.', 'Add tests for public behavior and regression cases.');

  if (top.has('package.json')) {
    try {
      const pkg = JSON.parse(read(abs, 'package.json')) as Record<string, unknown>;
      const scripts = (pkg.scripts ?? {}) as Record<string, unknown>;
      add('npm-scripts', scripts.test ? 'pass' : 'warn', 'Test script', scripts.test ? 'package.json defines npm test.' : 'package.json does not define a test script.', 'Provide a deterministic npm test command.');
      add('description', typeof pkg.description === 'string' && pkg.description.trim() ? 'pass' : 'warn', 'Package description', typeof pkg.description === 'string' && pkg.description.trim() ? 'A package description is present.' : 'The package description is empty or missing.', 'Describe the problem the package solves in one sentence.');
    } catch { add('package-json', 'fail', 'Valid package metadata', 'package.json could not be parsed as JSON.', 'Fix package.json syntax before publishing.'); }
  }
  if (top.has('SECURITY.md')) {
    const security = read(abs, 'SECURITY.md').toLowerCase();
    add('security-contact', security.includes('report') || security.includes('contact') ? 'pass' : 'warn', 'Security reporting instructions', security.includes('report') || security.includes('contact') ? 'SECURITY.md includes reporting guidance.' : 'SECURITY.md does not clearly explain how to report a vulnerability.', 'Add a private contact or supported security advisory process.');
  }
  if (top.has('README.md')) {
    const readme = read(abs, 'README.md');
    add('readme-install', /install|getting started|quick start/i.test(readme) ? 'pass' : 'warn', 'Installation instructions', /install|getting started|quick start/i.test(readme) ? 'README includes onboarding language.' : 'README lacks recognizable installation or quick-start instructions.', 'Add a copy-paste installation and first-use example.');
  }

  const weights = { pass: 10, warn: 5, fail: 0 };
  const score = Math.round(findings.reduce((sum, f) => sum + weights[f.level], 0) / Math.max(findings.length, 1) * 10);
  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 65 ? 'C' : score >= 50 ? 'D' : 'F';
  return { project: abs.split('/').pop() || abs, path: relative(process.cwd(), abs) || '.', score, grade, manifests, findings, generatedAt: new Date().toISOString() };
}

export function toMarkdown(result: ScanResult): string {
  const rows = result.findings.map(f => `| ${f.level === 'pass' ? 'PASS' : f.level.toUpperCase()} | ${f.title} | ${f.detail} | ${f.recommendation} |`).join('\n');
  return `# OpenSource Guard report\n\n**Project:** \`${result.project}\`  \n**Score:** **${result.score}/100 (${result.grade})**  \n**Generated:** ${result.generatedAt}\n\nOpenSource Guard is an explainable heuristic report. It is not a security audit.\n\n| Status | Check | Result | Recommendation |\n|---|---|---|---|\n${rows}\n`;
}
