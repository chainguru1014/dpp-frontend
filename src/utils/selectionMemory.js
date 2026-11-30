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
