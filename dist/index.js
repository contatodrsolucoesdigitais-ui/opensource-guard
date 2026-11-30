#!/usr/bin/env node
import { appendFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { scanProject, toMarkdown } from './scanner.js';
function arg(name) { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; }
function has(name) { return process.argv.includes(name); }
const root = resolve(arg('--path') ?? process.env.GITHUB_WORKSPACE ?? process.cwd());
if (has('--help') || has('-h')) {
    console.log('OpenSource Guard — explainable project health checks');
    console.log('Usage: opensource-guard [--path DIR] [--format markdown|json] [--output FILE] [--fail-under N]');
    process.exit(0);
}
try {
    const result = scanProject(root);
    const format = arg('--format') ?? 'markdown';
    const output = format === 'json' ? JSON.stringify(result, null, 2) + '\n' : toMarkdown(result);
    const outputFile = arg('--output');
    if (outputFile)
        writeFileSync(resolve(outputFile), output);
    else
        console.log(output);
    if (process.env.GITHUB_STEP_SUMMARY)
        appendFileSync(process.env.GITHUB_STEP_SUMMARY, toMarkdown(result));
    const failUnder = Number(arg('--fail-under') ?? process.env.INPUT_FAIL_UNDER ?? 0);
    if (failUnder > 0 && result.score < failUnder)
        process.exitCode = 1;
}
catch (error) {
    console.error(`OpenSource Guard error: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
}
//# sourceMappingURL=index.js.map