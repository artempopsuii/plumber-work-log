import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const file of ['index.html', 'styles.css', 'data.css', 'currency.css', 'entries.css', 'theme.css', 'motion.css', 'i18n.js', 'currency.js', 'tabname.js', 'theme.js', 'entries.js', 'screens.js', 'app.js', 'backup.js', 'motion.js', 'manifest.webmanifest', 'sw.js']) {
  cpSync(join(root, file), join(out, file));
}
cpSync(join(root, 'icons'), join(out, 'icons'), { recursive: true });

console.log('Built public app files in dist/');
