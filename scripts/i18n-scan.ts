/**
 * 코드에 직접 박힌 한국어 문자열(주석 제외)을 찾습니다. 영어판 번역 작업용.
 *
 *   bun scripts/i18n-scan.ts            # 폴더별 남은 개수
 *   bun scripts/i18n-scan.ts --files    # 파일별 개수
 *   bun scripts/i18n-scan.ts src/engine # 해당 경로의 문자열을 줄 번호와 함께 출력
 *
 * 사전 파일(src/i18n/ko.ts)과 테스트 파일은 세지 않습니다.
 */
import ts from 'typescript';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HANGUL = /[가-힣]/;
const ROOT = fileURLToPath(new URL('..', import.meta.url));

export interface KoreanHit {
  file: string;
  line: number;
  text: string;
}

export function scanSource(file: string, source: string): KoreanHit[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const hits: KoreanHit[] = [];
  const add = (node: ts.Node, text: string) => {
    if (!HANGUL.test(text)) return;
    hits.push({ file, line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1, text: text.replace(/\s+/g, ' ').trim().slice(0, 70) });
  };
  const visit = (n: ts.Node) => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isJsxText(n)) add(n, n.text);
    else if (ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) add(n, n.text);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return hits;
}

export function listSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listSourceFiles(p));
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && !p.includes('/src/i18n/')) out.push(p);
  }
  return out;
}

export function scanAll(roots: string[]): KoreanHit[] {
  const hits: KoreanHit[] = [];
  for (const root of roots) {
    const abs = join(ROOT, root);
    const files = statSync(abs).isDirectory() ? listSourceFiles(abs) : [abs];
    for (const f of files) hits.push(...scanSource(relative(ROOT, f), readFileSync(f, 'utf8')));
  }
  return hits;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const perFile = args.includes('--files');
  const paths = args.filter((a) => !a.startsWith('--'));
  const hits = scanAll(paths.length ? paths : ['src', 'app']);
  if (paths.length) {
    for (const h of hits) console.log(`${h.file}:${h.line}  ${h.text}`);
  } else {
    const count = new Map<string, number>();
    for (const h of hits) {
      const key = perFile ? h.file : h.file.split('/').slice(0, 3).join('/');
      count.set(key, (count.get(key) ?? 0) + 1);
    }
    for (const [k, v] of [...count].sort((a, b) => b[1] - a[1])) console.log(String(v).padStart(6), k);
  }
  console.log(`\n합계 ${hits.length}개`);
}
