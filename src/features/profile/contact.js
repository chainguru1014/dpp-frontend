// The optional contact details of a staff member (client 2026-12-24), checked
// here as the backend checks them (utils/staffProfile).
export const LINKEDIN_HINT = 'https://www.linkedin.com/in/...';
export const linkedinProblem = (v) => {
  const s = String(v || '').trim();
  return !s || /^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[^/?#\s<>"'\\]{2,100}\/?(?:[?#]\S*)?$/i.test(s) ? '' : 'Please enter a LinkedIn profile link, for example https://www.linkedin.com/in/anna-muller.';
};
export const whatsappProblem = (v) => {
  const s = String(v || '').trim();
  if (!s) return '';
  return /^\+[1-9]\d{6,14}$/.test(s.replace(/[\s().\-/]/g, '').replace(/^00/, '+')) ? '' : 'Please start with the country code, for example +31612345678 or +819012345678.';
};
export const readAsDataUrl = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result || ''));
  r.onerror = () => reject(new Error('The file could not be read.'));
  r.readAsDataURL(file);
});
