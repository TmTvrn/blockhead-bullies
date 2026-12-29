// What the address line asks for, and what this machine can do.
// ?still          nothing moves by itself; window.go steps and shoots (shot.cjs)      ?from=p4 start there     ?bot plays itself
// ?calm          reduced motion, also with ?still
// ?quality=low|medium|high (else chosen by the graphics card, and lowered when pictures come late)
// ?size=1024     paint size (512 at least: smaller ones never finish painting the hero)
// ?nobody        without bullies     ?without=hud,sound leaves out parts of the picture      ?check asks every shader for its faults
const query = new URLSearchParams(location.search);

export const still = query.has('still');
export const calm = query.has('calm') || (matchMedia('(prefers-reduced-motion:reduce)').matches && !still);
export const touch = matchMedia('(pointer:coarse)').matches;
export const from = query.get('from');
export const plays = query.has('bot');
export const nobody = query.has('nobody');
export const without = new Set(query.get('without')?.split(','));
export const check = query.has('check');

export const LEVELS = {
  low: { detail: 0.45, fine: 0, shadow: 1024, size: 1024, pixel: 1 },
  medium: { detail: 0.7, fine: 1, shadow: 1024, size: touch ? 1024 : 2048, pixel: 1.5 },
  high: { detail: 1, fine: 2, shadow: 2048, size: 2048, pixel: 2 },
};
export const STEPS = ['low', 'medium', 'high'];

// Only a graphics card of its own starts on high. Laptops with a shared one (a MacBook Air too) look nearly the same on medium, and stay cool.
function strong() {
  try {
    const g = document.createElement('canvas').getContext('webgl2'),
      x = g.getExtension('WEBGL_debug_renderer_info'),
      name = g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER);
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return /RTX|GTX|GeForce|Radeon (RX|Pro)|Arc|M\d (Pro|Max|Ultra)/i.test(name);
  } catch {
    return false;
  }
}
export const asked = STEPS.includes(query.get('quality')) ? query.get('quality') : null;
export const first = asked ?? (touch || !strong() ? 'medium' : 'high');
export const size = Math.max(512, +(query.get('size') ?? LEVELS[first].size));
