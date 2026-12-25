// The larger files are stored gzipped and opened by the browser itself, so they are small on any web server.
export const asset = path => import.meta.env.BASE_URL + path.slice(1); // on GitHub Pages the game lives in a folder, not at the root
export const unpack = async url => { const r = await fetch(asset(url)); if (!r.ok) throw new Error(url + ' ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))); };
