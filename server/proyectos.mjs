// Los proyectos de Josep: cada zona del edificio es un proyecto de «01 Proyectos», con su código y su nombre de la leyenda.
// Un proyecto vive en su carpeta de 01 Proyectos o, si es un repo de GitHub, en su clon «GitHub\<código> <repo>»
// (en 01 Proyectos solo queda un acceso directo). Lo que no está en 01 Proyectos no es un proyecto.
// Si la carpeta de proyectos no existe (otro ordenador, las pruebas), todo sigue como en el RSC City original.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const HOME = process.env.RSC_CITY_USER_HOME || os.homedir();
export const PROJECTS_DIR = process.env.RSC_CITY_PROJECTS_DIR || path.join(HOME, 'Desktop', '01 Proyectos');
const GITHUB_DIR = process.env.RSC_CITY_GITHUB_DIR || path.join(HOME, 'GitHub');
const LEGEND = process.env.RSC_CITY_LEGEND || path.join(PROJECTS_DIR, '0-00 LEYENDA.md');
// nombres viejos de carpetas que no se deducen solos: proyectos.json, junto a este archivo o en RSC_CITY_ALIASES
const ALIASES = process.env.RSC_CITY_ALIASES || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'proyectos.json');
// lo que no cae en ningún proyecto va a esta zona (se ve solo si tiene agentes)
export const OTHERS = { code: '', name: 'Sin proyecto', path: path.join(HOME, 'Desktop') };

const CODE = /^(\d-\d\d)\s+(.+)$/;
const WIN = process.platform === 'win32';
const key = (p) => { const n = path.normalize(String(p || '')).replace(/[\\/]+$/, ''); return WIN ? n.toLowerCase() : n; };
const inside = (p, root) => { const a = key(p), b = key(root); return a === b || a.startsWith(b + path.sep); };
// para comparar nombres: sin tildes, sin mayúsculas, sin signos, sin el número de delante («42 », «06 », «4-02 »)
export const plain = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^\d+(-\d+)?\s+/, '').replace(/[^a-z0-9]/g, '');

const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
const list = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };

// «| 5-01 | PARTITURAS (ia) | PC (Drive) |» → 5-01: «PARTITURAS (ia)». Las notas entre paréntesis con espacios
// («(web + panel de proyectos, dos repos)») se quitan; los paréntesis que son parte del nombre («(ia)») se quedan.
function legend() {
  const out = new Map();
  let text = '';
  try { text = fs.readFileSync(LEGEND, 'utf8'); } catch { return out; }
  for (const line of text.split('\n')) {
    const m = /^\|\s*(\d-\d\d)\s*\|\s*(.+?)\s*\|/.exec(line);
    if (!m || m[1] === '0-00') continue;
    out.set(m[1], m[2].replace(/\s*\([^)]*[\s;][^)]*\)/g, '').trim());
  }
  return out;
}

function aliases() {
  try { const j = JSON.parse(fs.readFileSync(ALIASES, 'utf8')); return j.nombres || {}; } catch { return {}; }
}

const TTL = 30_000;
let cache = { at: 0, projects: [] };

// [{ code, name, path, roots, names }]: path es donde vive el código (el clon de GitHub si lo hay); roots, todas sus carpetas
export function projects() {
  if (Date.now() - cache.at < TTL) return cache.projects;
  const names = legend(), byCode = new Map();
  const add = (code, dir, isMain) => {
    const p = byCode.get(code) || { code, name: names.get(code) || '', path: '', roots: [], names: new Set() };
    p.roots.push(dir); p.names.add(plain(path.basename(dir)));
    if (isMain || !p.path) p.path = dir;
    byCode.set(code, p);
  };
  if (isDir(PROJECTS_DIR)) {
    for (const e of list(PROJECTS_DIR)) {
      const m = CODE.exec(e.name);
      if (!m || m[1] === '0-00') continue;
      if (e.isDirectory()) add(m[1], path.join(PROJECTS_DIR, e.name), false);
      else if (/\.lnk$/i.test(e.name)) { const p = byCode.get(m[1]) || { code: m[1], name: names.get(m[1]) || '', path: '', roots: [], names: new Set() }; p.names.add(plain(e.name.replace(/\.lnk$/i, ''))); byCode.set(m[1], p); }
    }
    // los clones: «GitHub\4-02 escritor-erotico»; solo los proyectos que están en 01 Proyectos
    for (const e of list(GITHUB_DIR)) {
      const m = CODE.exec(e.name);
      if (m && e.isDirectory() && byCode.has(m[1])) add(m[1], path.join(GITHUB_DIR, e.name), true);
    }
  }
  for (const [code, name] of names) if (byCode.has(code)) byCode.get(code).names.add(plain(name));
  const out = [...byCode.values()].filter((p) => p.path).map((p) => ({ ...p, name: p.name || path.basename(p.path).replace(CODE, '$2') }));
  out.sort((a, b) => a.code.localeCompare(b.code));
  cache = { at: Date.now(), projects: out };
  return out;
}
// con otra carpeta de registros (las pruebas) y sin carpeta de proyectos dicha, se comporta como el original
const SANDBOX = !!process.env.RSC_CITY_CLAUDE_DIR && !process.env.RSC_CITY_PROJECTS_DIR;
export const enabled = () => !SANDBOX && projects().length > 0;
export const label = (p) => (p.code ? `${p.code} ${p.name}` : p.name);

// las carpetas donde vivían antes los proyectos: una carpeta vieja colgaba de una de ellas («Desktop\Reunión con Alcalde»)
const PLACES = () => [path.join(HOME, 'Desktop'), PROJECTS_DIR, GITHUB_DIR, HOME].map(key);

const found = new Map();
// la carpeta de una sesión → su proyecto, o null
export function projectOf(cwd) {
  if (!cwd || !enabled()) return null;
  const k = key(cwd);
  if (found.has(k) && Date.now() - found.get(k).at < TTL) return found.get(k).p;
  const all = projects();
  // 1. dentro de una de sus carpetas (o de un clon de otro número que es el mismo proyecto: «GitHub\42 escritor-erotico»)
  let p = all.find((x) => x.roots.some((r) => inside(cwd, r))) || null;
  // 2. una carpeta vieja: su nombre (o uno de proyectos.json) dice de quién es
  if (!p) {
    const al = aliases(), places = PLACES();
    for (let d = path.normalize(cwd); d !== path.dirname(d); d = path.dirname(d)) {
      if (!places.includes(key(path.dirname(d)))) continue;
      const base = path.basename(d), code = al[base];
      if (!plain(base) && code === undefined) continue;
      p = (code && all.find((x) => x.code === code)) || all.find((x) => x.names.has(plain(base))) || null;
      if (p || code === '') break; // "": lo que no es de ningún proyecto, dicho a mano
    }
  }
  found.set(k, { at: Date.now(), p });
  return p;
}
