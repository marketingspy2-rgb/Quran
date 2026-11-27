// English edition: the visitor journey (rihla) and teacher mode are Arabic-only for now, so their scripts are replaced by these.
const RIHLA = { owns: () => false, deep: () => false, show() {}, home(el) { if (el) el.hidden = true; }, track() {}, storyEnd(el) { if (el) el.hidden = true; }, setApi() {} };
const TEACHER = { owns: () => false, deep: () => false, show() {} };
