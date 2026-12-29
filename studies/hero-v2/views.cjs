// SIZE=1024 node studies/hero-v2/views.cjs <dist name> out.png w h 'code1' 'code2' ...     several views from one page in one picture. A command only: studies/tools/views.mjs does it.
const { views } = require('../tools/views.mjs');
views('hero-v2');
