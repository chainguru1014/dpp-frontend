// The product and the company last chosen on any page (client 2026-11-30):
// a page that asks for one starts with it already chosen, so moving from
// Products to Generate Code, Product Journey or Sustainability (or from
// Companies to Employees, Work Records or Workflows) keeps the choice.
// Kept for the browser tab's session.
const KEY_PRODUCT = 'yometel.lastProductId';
const KEY_COMPANY = 'yometel.lastCompanyId';

const read = (k) => {
  try { return window.sessionStorage.getItem(k) || ''; } catch (e) { return ''; }
};
const write = (k, v) => {
  try {
    if (v) window.sessionStorage.setItem(k, String(v));
    else window.sessionStorage.removeItem(k);
  } catch (e) { /* storage off */ }
};

export const rememberProduct = (id) => write(KEY_PRODUCT, id);
export const rememberedProductId = () => read(KEY_PRODUCT);
export const rememberCompany = (id) => write(KEY_COMPANY, id);
export const rememberedCompanyId = () => read(KEY_COMPANY);

// The remembered product from a list (null when it is not in the list).
export const rememberedProductIn = (products = []) => {
  const id = read(KEY_PRODUCT);
  return (id && products.find((p) => String(p?._id) === id)) || null;
};

// ----- Each page's own choice (client 2026-12-04) -----
// Every page that asks for a product or a company remembers how it was left:
// the product / company chosen there, or '' when it was left on the chooser.
// Coming back shows the page as it was left; a page never visited starts on
// its chooser. Kept in the browser (localStorage), one entry per page.
const pageKey = (kind, page) => `yometel.page.${kind}.${page}`;
const readPage = (kind, page) => {
  try { return window.localStorage.getItem(pageKey(kind, page)); } catch (e) { return null; }
};
const writePage = (kind, page, id) => {
  try { window.localStorage.setItem(pageKey(kind, page), id ? String(id) : ''); } catch (e) { /* storage off */ }
};

/** null: never visited · '': left on the chooser · otherwise the product id. */
export const pageProductChoice = (page) => readPage('product', page);
export const rememberPageProduct = (page, id) => writePage('product', page, id);
/** The page's remembered product from a list (null when none / not in the list). */
export const pageProductIn = (page, products = []) => {
  const id = readPage('product', page);
  return (id && products.find((p) => String(p?._id) === id)) || null;
};

/** null: never visited · '': left on the chooser · otherwise the company id. */
export const pageCompanyChoice = (page) => readPage('company', page);
export const rememberPageCompany = (page, id) => writePage('company', page, id);

/** Opening a page from the menu starts on its chooser (client 2026-12-09:
 *  "select product / select company should be the first UI"): every page's
 *  kept choice is forgotten. A page that hands a choice to another (e.g.
 *  Companies → Scan records for one company) still does so. */
export const clearPageChoices = () => {
  try {
    const keys = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('yometel.page.')) keys.push(k);
    }
    keys.forEach((k) => window.localStorage.removeItem(k));
  } catch (e) { /* storage off */ }
};

// Reloading the website starts every page on its chooser too (client
// 2026-12-10: "when I refresh, why is this product selected?"), as opening
// a page from the menu does. This runs once per page load.
if (typeof window !== 'undefined') clearPageChoices();
