import fs from 'node:fs';

const out = 'dist';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const p of ['index.html', 'styles.css', 'sw.js', 'src', 'data']) {
  fs.cpSync(p, `${out}/${p}`, { recursive: true });
}
