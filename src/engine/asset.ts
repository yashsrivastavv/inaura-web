/** Resolves a /public path against Vite's base so the site works under any sub-path (GitHub Pages). */
export const asset = (path: string) => import.meta.env.BASE_URL + path.replace(/^\//, '');
