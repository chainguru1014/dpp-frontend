// The page title shown in the shell's top bar. PageHeader reports its title
// here; the shell (pages/index.js) listens and files it under the open page.
// A page's effects run before the shell's on the first render, so the last
// title is kept and handed to a listener when it starts listening.
const listeners = new Set();
let last = null;
export const reportBarTitle = (title) => {
  last = title;
  listeners.forEach((fn) => fn(title));
};
export const onBarTitle = (fn) => {
  listeners.add(fn);
  if (last) fn(last);
  return () => listeners.delete(fn);
};
