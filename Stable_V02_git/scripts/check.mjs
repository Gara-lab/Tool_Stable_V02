import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(js|jsx|css|html)$/.test(name)) files.push(path);
  }
}
walk('src');
files.push('index.html');

const problems = [];
const text = new Map(files.map((file) => [file, readFileSync(file, 'utf8')]));

for (const [file, body] of text) {
  body.split('\n').forEach((line, n) => {
    if (/(^|[^:])\/\/|\/\*|<!--/.test(line)) problems.push(`comment: ${file}:${n + 1}`);
    if (/dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML|eval\(|new Function|document\.write/.test(line)) {
      problems.push(`dangerous api: ${file}:${n + 1}`);
    }
    const storageRe = file.endsWith('design.js') ? /sessionStorage|indexedDB|document\.cookie|caches\./ : /localStorage|sessionStorage|indexedDB|document\.cookie|caches\./;
    if (storageRe.test(line)) {
      problems.push(`storage: ${file}:${n + 1}`);
    }
    if (file.includes('engine') && /Date\.now|new Date\(\)|from ['"](\.\.\/(state|screens)|react)/.test(line)) {
      problems.push(`engine impurity: ${file}:${n + 1}`);
    }
  });
}

const exported = [];
for (const [file, body] of text) {
  for (const match of body.matchAll(/export (?:default )?(?:function|const|class) (\w+)/g)) {
    exported.push([file, match[1]]);
  }
}
for (const [file, name] of exported) {
  const used = [...text].some(
    ([other, body]) => other !== file && body.split(/\W+/).includes(name),
  );
  if (!used) problems.push(`unused export: ${file} ${name}`);
}

if (problems.length) {
  console.log(problems.join('\n'));
  process.exit(1);
}
console.log('check ok');
