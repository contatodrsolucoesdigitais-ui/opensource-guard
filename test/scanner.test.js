import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scanProject, toMarkdown } from '../dist/scanner.js';

test('scores a documented project and produces markdown', () => {
  const root = mkdtempSync(join(tmpdir(), 'opensource-guard-'));
  writeFileSync(join(root, 'README.md'), '# Demo\n\nInstallation and quick start.\n');
  writeFileSync(join(root, 'LICENSE'), '# MIT\n');
  writeFileSync(join(root, 'CONTRIBUTING.md'), '# Contributing\n');
  writeFileSync(join(root, 'SECURITY.md'), '# Security\n\nReport vulnerabilities by contacting the maintainers.\n');
  mkdirSync(join(root, 'test')); writeFileSync(join(root, 'package.json'), '{"name":"demo","description":"demo","scripts":{"test":"node --test"}}');
  mkdirSync(join(root, '.github', 'workflows'), { recursive: true }); writeFileSync(join(root, '.github', 'workflows', 'ci.yml'), 'name: CI');
  const result = scanProject(root);
  assert.equal(result.score, 100);
  assert.equal(result.grade, 'A');
  assert.match(toMarkdown(result), /100\/100/);
});

test('reports missing project hygiene files', () => {
  const root = mkdtempSync(join(tmpdir(), 'opensource-guard-'));
  writeFileSync(join(root, 'package.json'), '{"name":"demo"}');
  const result = scanProject(root);
  assert.ok(result.findings.some(f => f.id === 'security' && f.level === 'warn'));
  assert.ok(result.findings.some(f => f.id === 'npm-scripts' && f.level === 'warn'));
});
