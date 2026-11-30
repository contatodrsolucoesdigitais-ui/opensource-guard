export type Finding = {
    id: string;
    level: 'pass' | 'warn' | 'fail';
    title: string;
    detail: string;
    recommendation: string;
};
export type ScanResult = {
    project: string;
    path: string;
    score: number;
    grade: string;
    manifests: string[];
    findings: Finding[];
    generatedAt: string;
};
export declare function scanProject(root: string): ScanResult;
export declare function toMarkdown(result: ScanResult): string;
