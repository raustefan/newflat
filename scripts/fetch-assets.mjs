// Downloads CC0 assets from Poly Haven into public/. Run: npm run assets
import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname } from 'node:path';

const API = 'https://api.polyhaven.com/files/';
const TEX = { laminate_floor_02: '2k', grey_tiles: '1k', red_brick: '1k', wood_floor_deck: '1k', rough_linen: '1k', white_plaster_rough_01: '1k', concrete_floor_02: '1k' };
const MODELS = ['modern_arm_chair_01', 'dining_chair_02', 'potted_plant_02', 'potted_plant_01', 'pachira_aquatica_01', 'modern_ceiling_lamp_01', 'ceramic_vase_01', 'ceramic_vase_03', 'modern_coffee_table_01'];
const HDRI = ['german_town_street', '2k'];

const exists = (p) => access(p).then(() => true, () => false);
async function get(url, out) {
  if (await exists(out)) return;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, Buffer.from(await r.arrayBuffer()));
  console.log('✓', out);
}
const files = async (id) => (await fetch(API + id)).json();

const jobs = [];
for (const [id, res] of Object.entries(TEX)) {
  jobs.push(files(id).then((f) => Promise.all(
    [['Diffuse', 'diff'], ['nor_gl', 'nor'], ['Rough', 'rough']].map(([k, n]) => f[k] && get(f[k][res].jpg.url, `public/textures/${id}/${n}.jpg`)),
  )));
}
for (const id of MODELS) {
  jobs.push(files(id).then((f) => {
    const g = f.gltf['1k'].gltf;
    return Promise.all([
      get(g.url, `public/models/${id}/${id}.gltf`),
      ...Object.entries(g.include).map(([p, v]) => get(v.url, `public/models/${id}/${p}`)),
    ]);
  }));
}
jobs.push(files(HDRI[0]).then((f) => get(f.hdri[HDRI[1]].hdr.url, `public/hdri/sky.hdr`)));
await Promise.all(jobs);
