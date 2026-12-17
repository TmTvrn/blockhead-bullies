import {KO} from './fight.js'
import {stageOrder} from './palette.js'

// Sample the voices at arcade-board rates. All times below are in seconds.
const RATE = 24000
const TAU = Math.PI * 2
const hz = note => 440 * 2 ** ((note - 69) / 12)
const clamp = x => Math.min(1, Math.max(-1, x))
const shots = new Set(['shoot', 'returnHand', 'clink'])
const minGap = {
  lock: .134, land: .093, arrive: .21, combo: .24, perfect: .21,
  guard: .13, parry: .075, returnHand:.11, clink:.16
}

// One mono sample per cue. Wrap releases across the groove's loop boundary.
function sampler(context, seconds, loop = false) {
  const length = Math.round(seconds * RATE)
  const sound = context ? context.createBuffer(1, length, RATE)
    : new AudioBuffer({ numberOfChannels: 1, length, sampleRate: RATE })
  const data = sound.getChannelData(0)
  let seed = 317, end = 0
  function note(time, length, from, to, gain, voice = 'sine', decay = 3, attack = .002) {
    const start = Math.round(time * RATE)
    const count = Math.round(length * RATE)
    end = Math.max(end, start + count)
    let phase = 0, low = 0, bass = 0
    const ratio = (to / from) ** (1 / count)
    let freq = from
    for (let i = 0; i < count; i++) {
      const index = loop ? (start + i) % data.length : start + i
      if (index >= data.length) break
      const x = i / count
      const env = Math.min(1, i / (attack * RATE), (count - i) / Math.min(count * .3, 280))
      const amp = gain * env * Math.exp(-x * decay)
      const s = Math.sin(phase)
      let v = s
      switch (voice) {
        case 'air':
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          low += Math.min(.95, freq * .00021) * (seed / 2147483648 - 1 - low)
          bass += freq * .000065 * (low - bass)
          v = (low - bass) * Math.sqrt(15500 / freq)
          break
        case 'pluck':
          v = Math.sin(phase + (1.8 * Math.exp(-7 * x) + .19) * Math.sin(phase * 2))
          break
        case 'brass':
          v = .72 * s + .32 * Math.sin(phase * 2.008) + .16 * Math.sin(phase * 3)
          break
        case 'motor':
          v = Math.sin(phase + 1.12 * Math.sin(phase * 3.01)) * (.8 + .2 * Math.sin(i * .006))
          break
        case 'bell':
          v = .76 * s + .23 * Math.sin(phase * 2.71) + .13 * Math.sin(phase * 4.13)
          break
        case 'reed':
          v = .84 * s + .24 * Math.sin(phase * 3) + .1 * Math.sin(phase * 5)
          break
      }
      data[index] += amp * v
      phase += TAU * freq / RATE
      freq *= ratio
    }
  }
  function noise(t, d, f, g, a, k = 4, attack = .001) {
    note(t, d, f, g, a, 'air', k, attack)
  }
  function thump(t, f, gain, d = .14) {
    note(t, d, f * 2.32, f * .63, gain, 'sine', 4)
    note(t, .037, f * 5, f, gain * .47, 'pluck', 4, .0005)
    noise(t, .043, 4150, 1100, gain * .45)
  }
  return { sound, note, noise, thump, duration: () => end / RATE }
}

function effect(ctx, name) {
  const short = shots.has(name) || ['dash', 'skid', 'guard', 'parry', 'wheel', 'bunker', 'catch', 'launch', 'blast'].includes(name)
  const { sound, note: n, noise, thump, duration } = sampler(ctx, short ? .36 : 1.65)
  function melody(notes, step, voice = 'bell', length = .22, gain = .27) {
    notes.forEach((m, i) => {
      if (!m) return
      const f = hz(m)
      n(i * step, length, f, f, gain, voice, 3)
      n(i * step + .104, length, f, f, gain * .16, voice, 4)
    })
  }
  function blow(f, a, t = 0) {
    thump(t, f, a)
    noise(t, .132, 2730, 420, .42 * a)
  }
  function rush(d, a, t = 0) {
    noise(t, d, 3900, 350, a, 2.3, d * .22)
    n(t, d, 492, 93, a * .44, 'sine', 2, d * .13)
  }
  switch (name) {
    case 'start': melody([55, 62, 65, 69, 74], .064, 'brass', .34); break
    case 'go':
      thump(0, 96, .5)
      melody([62, 74], .06, 'reed', .42, .38)
      n(.06, .34, 435, 440, .16, 'brass')
      break
    case 'select': melody([76, 81], .045, 'bell', .116, .19); break
    case 'pause': melody([74, 69], .089, 'reed', .163, .21); break
    case 'lock':
      // A single mechanical double-click. Leave the rest of the dodge window quiet.
      thump(0, 510, .28, .047)
      thump(.069, 804, .31, .065)
      n(.069, .125, 1175, 1175, .195, 'reed', 4)
      break
    case 'arrive':
      noise(0, .247, 510, 2860, .123, .52, .116)
      n(0, .207, 693, 226, .159, 'pluck', .93, .031)
      break
    case 'land':
      thump(0, 86, .39, .181)
      noise(.011, .122, 1750, 396, .156)
      thump(.052, 155, .165, .083)
      break
    case 'boss':
      for (const [t, m, d] of [[0, 38, .194], [.173, 41, .164], [.345, 38, .59]]) {
        thump(t, 73, .399, .26)
        n(t, d, hz(m + 11), hz(m + 12), .244, 'brass', 2)
        n(t, d, hz(m + 18), hz(m + 19), .148, 'brass', 2)
      }
      break
    case 'roar':
      // Two detuned voices rise together then fall into a growl.
      for (const r of [1, 1.046]) {
        n(0, .144, 81 * r, 206 * r, .182, 'motor', .28, .035)
        n(.136, .48, 208 * r, 59 * r, .184, 'motor', 1.67)
      }
      noise(.068, .536, 1610, 244, .154, 2, .084)
      break
    case 'perfect':
      noise(0, .111, 760, 4630, .144, 2)
      n(0, .063, 518, 880, .182, 'sine', .61)
      n(.052, .299, 880, 880, .239, 'bell', 4)
      break
    case 'heal': melody([65, 69, 74], .087, 'bell', .394, .215); break
    case 'dash':
      // A boot tap under a rising rush of air. The lower pitch glides
      // down under Prism's three bells as the sprint takes over.
      thump(0, 98, .151, .067)
      noise(.002, .192, 3860, 480, .234, 1.64, .04)
      n(.005, .154, 416, 91, .151, 'sine', 1.4, .036)
      n(.147, .056, 337, hz(62), .089, 'pluck', 2.8, .003)
      break
    case 'skid':
      // The heel seats a moment after the sole catches the floor.
      noise(0, .082, 2680, 440, .124, 3.1, .005)
      thump(.014, 119, .121, .069)
      break
    case 'jump':
      n(0, .205, 228, 745, .272, 'pluck', 1.88)
      noise(0, .083, 930, 3100, .1)
      break
    // Short, pitched spring, then a quieter snap when the hand docks.
    case 'shoot':
      thump(0, 164, .254, .083)
      n(0, .106, 623, 146, .234, 'pluck', 2.1)
      noise(.002, .143, 2140, 550, .118)
      break
    case 'returnHand':
      n(0, .04, 225, 611, .091, 'pluck')
      thump(.017, 236, .087, .053)
      break
    case 'clink':
      n(0, .096, 1080, 913, .107, 'bell')
      n(.025, .09, 567, 358, .094, 'reed')
      break
    case 'keyLift':
      // Let the organ breathe in before the whole keyboard sweeps out.
      melody([50,57,62,65],.104,'reed',.39,.21)
      noise(.029,.46,315,1130,.134,1.25,.19)
      break
    case 'keyRush':
      thump(0,118,.33)
      for (const pitch of [38,45,50]) n(0,.64,hz(pitch),hz(pitch),.14,'brass',3.1)
      noise(.004,.55,3520,213,.226)
      break
    case 'keyReturn':
      melody([74,77,81,86],.036,'bell',.42,.2)
      break
    case 'curtain':
    case 'triangle': {
      // One D, with slightly detuned metal overtones and a hard contact.
      // The same note closes the concert after the crown comes off.
      const hit = name === 'curtain' ? .54 : 0
      thump(hit, 182, .13, .06)
      noise(hit, .048, 5250, 2350, .147)
      for (const [ratio, gain, sustain] of [[1,.32,1.49],[2.012,.174,1.31],[2.739,.097,.81],[4.36,.054,.59]]) {
        const f = hz(86) * ratio
        n(hit+.003, Math.min(sustain,1.64-hit), f, f, gain, 'sine', 3.6, .001)
      }
      break
    }
    case 'relayLand':
      thump(0, 136, .145, .11)
      n(.014, .48, hz(69), hz(69), .28, 'bell', 3)
      break
    case 'goldNote':
      melody([0,0,0,0,0,74,81,86],.092,'bell',.53,.182)
      break
    case 'goldBell':
    case 'echoBell':
      if(name==='goldBell')n(.012,.39,hz(86),hz(86),.18,'bell',2.2,.007)
      thump(0, 137, .19, .11)
      n(.004,.42,hz(74),hz(74),.34,'bell',2.6,.003)
      n(.007,.28,hz(62),hz(62),.16,'reed',2.4,.011)
      break
    case 'echoRing':
      thump(0,78,.52,.26)
      n(.004,.48,hz(86),hz(74),.35,'bell',3)
      rush(.37,.39,.012)
      break
    case 'relayPulse':
      n(0, .61, hz(74), hz(74), .26, 'bell', 2)
      n(.007, .48, hz(81), hz(81), .15, 'bell', 3)
      break
    case 'relayDrop':
      n(0, .31, 291, 68, .23, 'reed', 1.8)
      break
    case 'bombWind':
    case 'swell':
    case 'scramble': {
      const pitch=hz(name==='bombWind'?62:name==='swell'?69:74)
      n(0,.232,pitch*.56,pitch,.311,'pluck',1.68,.025)
      thump(.044,pitch,.18,.11)
      if(name==='scramble'){
        for(let i=0;i<6;i++)thump(.065*i,229+41*i,.18,.06)
      }
      break
    }
    case 'pop':
      blow(83,.53)
      n(.017,.265,600,99,.288,'pluck',1.7)
      melody([86,81,74],.042,'bell',.21,.18)
      break
    case 'polesWind':
      // The two heads disagree on the pitch, then tune to the same note.
      n(0, .24, 196, 390, .197, 'reed')
      n(.21, .28, 391, 146, .169, 'brass')
      for(const pitch of [108,145])n(.47,.73,pitch,622,.111,'motor',.45,.55)
      break
    case 'snap':
      thump(0, 92, .455, .21)
      noise(0, .087, 5480, 478, .33)
      n(.021, .245, 1007, 164, .222, 'reed', 2)
      break
    case 'rescue':
      melody([74,77,81,84,86], .092, 'bell', .65, .29)
      melody([62,0,65,69,74], .092, 'reed', .49, .12)
      break
    case 'pincerWind': n(0,.19,220,570,.16,'pluck',1.7); break
    case 'snip':
      noise(0,.058,6610,1700,.19)
      n(.016,.091,1456,433,.225,'pluck',2.4)
      break
    case 'pincer': rush(.18,.31); break
    case 'pinch':
      blow(114,.52)
      noise(0,.11,6770,770,.26)
      n(.016,.172,820,126,.18,'reed',2.1)
      break
    case 'walkerWind': n(0,.57,73,218,.174,'brass',1.4); break
    case 'plant':
      thump(0,99,.39,.145)
      n(.024,.137,213,149,.139,'brass',1.7)
      break
    case 'stepperWind':
      for(const t of [0,.16,.32])thump(t,118+320*t,.24)
      n(.34,.31,148,496,.177,'pluck',1.6)
      break
    case 'stepAgain':
      thump(0,183,.22)
      n(.034,.24,247,684,.204,'pluck',1.6)
      break
    case 'heel': blow(124,.58); thump(.051,142,.23,.17); break
    case 'stepper': rush(.18,.34); break
    case 'stamp': blow(79,.65); thump(.045,83,.34,.27); break
    case 'trip':
      n(.087,.22,579,138,.22,'reed',1.7)
      thump(.324,107,.35,.17)
      break
    case 'dieWind':
      for(const t of [0,.12,.24,.36])thump(t,206,.2,.06)
      n(.39,.26,hz(81),hz(74),.21,'bell')
      break
    case 'iceClack': case 'fireClack':
      thump(0,123,.47,.12)
      thump(.041,314,.33,.061)
      if(name==='iceClack')melody([86,93],.067,'bell',.28,.17)
      else n(.048,.23,141,79,.22,'brass')
      break
    case 'frost': melody([81,84,88], .042, 'bell', .215); break
    case 'flame': rush(.15,.47); break
    case 'ice': noise(0,.32,6310,932,.41); thump(.038,115,.37); break
    case 'guard':
      thump(0, 214, .195, .054)
      // Three facets click into tune as the field blooms. Keep the much
      // brighter bell attack and the octave above it for a successful catch.
      noise(0,.107,1210,6310,.094,1.1)
      for (const [i,m] of [69,74,81].entries()) {
        const pitch=hz(m)
        n(.019*i,.125,pitch*.82,pitch,.139,'bell',2,.0008)
      }
      break
    case 'parry':
      // A sharp metal strike, then a high D as the 75 ms freeze releases.
      thump(0, 169, .341, .081)
      noise(0, .047, 6800, 1760, .279, 4, .0004)
      n(0, .266, hz(74), hz(74), .343, 'bell', 3.2, .0006)
      n(.002, .156, 1574, 1568, .146, 'bell', 4, .0007)
      n(.075, .251, hz(86), hz(86), .195, 'bell', 4)
      break
    case 'repulse':
      // A low, short aftershock under the pitched catch.
      thump(0, 112, .29, .14)
      noise(.016,.16,3250,260,.21,1.3)
      n(.04,.161,178,55,.21,'motor')
      break
    case 'encore':
      thump(0,102,.48,.196)
      melody([62,69,74,81], .027, 'brass', .3, .17)
      for (const r of [1, 1.035]) n(0, .09, 98 * r, 294 * r, .152, 'motor', .82, .023)
      rush(.091, .419, .038)
      break
    case 'hit': blow(138, .58); break
    case 'duetHit':
      // Left hand, right hand, then the struck organ answers the octave.
      blow(87,.68)
      blow(110,.56,.043)
      thump(.048,69,.61,.31)
      noise(.042,.137,5470,700,.38)
      melody([62,69,74],.049,'brass',.34,.31)
      melody([81,86],.087,'bell',.39,.185)
      break
    case 'smash':
      blow(78, .76)
      noise(.013, .31, 4400, 310, .39)
      thump(.042, 81, .45, .275)
      for (let i = 0; i < 6; i++) {
        const f = [831, 469, 1229, 365, 1100, 625][i]
        n(.074 + i * .047, .126, f, f * .9, .132 - i * .014, 'bell', 5)
      }
      break
    case 'hurt':
      blow(112, .44)
      n(.009, .276, 359, 103, .345, 'brass')
      break
    case 'ko':
    case 'bossKO': {
      // The punch lands during hitstop, then a spring releases, metal
      // tumbles and the last loose block strikes a note on the floor.
      const big=name==='bossKO',span=big?KO.boss:KO.regular
      const split=KO.stop+span*KO.split,land=KO.stop+span*KO.land
      blow(big?62:81,.55)
      n(.038,split-.034,big?86:149,big?363:590,.244,'pluck',1.13)
      if(big)n(.069,split-.035,54,198,.24,'motor',.91)
      thump(split,big?78:154,.46,.164)
      noise(split,.142,6380,1130,.234)
      for(const [i,pitch] of [81,72,69,65].entries()){
        const t=split+(land-split)*(.14+.194*i)
        n(t,.131,hz(pitch),hz(pitch-1),.136,'bell',4)
      }
      thump(land,big?68:132,.42,.138)
      n(land+.02,.17,hz(74),hz(74),.227,'bell')
      if(big)for(const [i,pitch] of [65,69,74,81].entries()){
        n(land+.041+i*.058,.294,hz(pitch),hz(pitch),.168,'brass')
      }
      break
    }
    case 'combo': melody([74, 77, 81], .051, 'bell', .258, .237); break
    case 'bonkWind':
      n(0, .29, 138, 402, .213, 'pluck', .3, .045)
      thump(.29, 405, .25, .06)
      break
    case 'bonk':
      blow(125, .5)
      n(0, .218, 595, 365, .37, 'bell', 5)
      break
    case 'drillWind':
      for (const t of [0,.24]) {
        n(t,.32,98,490,.17,'motor',.44,.035)
        thump(t+.26,102,.38,.09)
      }
      break
    case 'drill':
      for(let i=0;i<12;i++)thump(.076*i,74+11*i,.15+i*.012,.1)
      noise(.12,.81,1700,225,.18,.85,.27)
      break
    case 'erupt':
      blow(68,.69)
      n(0,.29,132,712,.25,'motor')
      noise(.086,.26,1830,130,.28)
      break
    case 'sawWind':
      n(0, .46, 98, 318, .199, 'motor', .23, .094)
      noise(0, .46, 490, 2500, .127, .2, .168)
      break
    case 'saw':
      n(0, .29, 337, 97, .29, 'motor', 1.55)
      rush(.28, .335)
      break
    case 'wheelWind':
      // The brake ticks accelerate, then leave the lock double-click clear.
      n(0, 1.16, 63, 291, .224, 'motor', 1.92, .124)
      for (const t of [0, .156, .283, .385, .467, .533]) thump(t, 119 + t * 169, .176, .072)
      break
    case 'wheel':
      n(0, .304, 288, 71, .249, 'brass', 2)
      rush(.231, .3)
      thump(.022, 91, .302, .183)
      break
    case 'bounce':
      thump(0, 116, .379)
      n(.009, .081, 416, 125, .246, 'pluck', .86)
      n(.082, .378, 125, 477, .243, 'reed', 2.5)
      break
    case 'bunkerWind':
      for (const t of [0, .086]) {
        thump(t, 301, .23, .069)
        n(t, .108, 931, 688, .144, 'bell', 4)
      }
      for (const r of [1, 1.025]) n(.118, 1.112, 171 * r, 674 * r, .119, 'sine', 1.9, .168)
      break
    case 'bunker':
      for (const t of [0, .045]) {
        n(t, .267, 671, 206, .159, 'bell', 2)
        rush(.164, .166, t)
      }
      break
    case 'return':
      for (const t of [0, .065]) n(t, .575, 206, 671, .142, 'bell', 1.69, .032)
      noise(0, .492, 556, 3210, .121, 1.9, .063)
      break
    case 'catch':
      thump(0, 155, .32, .111)
      thump(.041, 234, .258, .074)
      n(.041, .084, 671, 335, .129, 'bell', 4)
      break
    case 'vaultWind':
      // Four squeezes under a fading intake of air.
      noise(0, 1.36, 324, 2070, .124, 2.4, .19)
      for (const [t, f] of [[0, 110], [.222, 147], [.402, 175], [.551, 220]]) {
        n(t, .133, f, f * 1.8, .174, 'reed', 1.18, .027)
        n(t + .071, .095, f * 1.8, f, .125, 'pluck', 2)
      }
      break
    case 'launch':
      n(0, .051, 222, 475, .169, 'reed', .59, .008)
      n(.046, .152, 475, 184, .196, 'brass', 2)
      noise(0, .089, 2670, 702, .135)
      break
    case 'blast':
      thump(0, 107, .306, .124)
      for (const [t, f] of [[.017, 587], [.054, 880], [.086, 1175]]) {
        n(t, .121, f, f * .73, .123, 'bell', 3.6)
      }
      break
    case 'biteWind':
      for (const t of [0, .113]) thump(t, 352, .29, .069)
      n(.11, .192, 158, 276, .148, 'motor', 1)
      break
    case 'bite':
      rush(.076, .235)
      blow(154, .5, .045)
      thump(.067, 436, .26, .069)
      noise(.074, .106, 3860, 1260, .178)
      break
    case 'rotorWind':
      // Five increasingly quick flaps, leaving the lock click clear.
      for(const t of [0,.15,.27,.37,.45]){
        noise(t,.097,1140,356,.163)
        n(t,.095,97+127*t,147+193*t,.148,'motor',2,.009)
      }
      break
    case 'rotor':
      rush(.29,.31)
      n(.006,.321,352,115,.185,'motor',1.4,.016)
      break
    case 'wizardWind': melody([62, 65, 69, 72, 76], .079, 'bell', .285, .174); break
    case 'spell':
      for (const f of [875, 658]) n(0, .349, f, f * .174, .182, 'pluck', 2.1)
      rush(.217, .185)
      break
    case 'jab': rush(.088, .255); thump(.032, 193, .23, .074); break
    case 'hook': rush(.197, .357); n(.032, .155, 273, 88, .22, 'reed'); break
    case 'spin':
      for (const t of [0, .117, .222]) rush(.136, .226, t)
      break
    case 'flat':
      blow(69, .65)
      n(.012, .274, 319, 55, .32, 'motor', 2)
      break
    case 'bruiserWind':
      for (const t of [0, .171]) thump(t, 94, .33)
      n(.08, .415, 68, 165, .207, 'brass', .3, .128)
      break
    case 'clear': melody([62, 65, 69, 72, 76], .083, 'pluck', .359); break
    case 'goldWin':
    case 'win':
      if(name==='goldWin')melody([0,74,77,81,0,86,89,93],.108,'bell',.58,.16)
      melody([62, 65, 69, 72, 0, 74, 0, 81], .108, 'brass', .44)
      melody([50, 0, 57, 60, 0, 62, 0, 74], .108, 'bell', .6, .21)
      break
    case 'lose': melody([62, 60, 57, 53, 52, 50], .159, 'brass', .399); break
    default:
      if(!/^harmony[1-7]$/.test(name))return null
      // Each rescued gold note contributes its own part to the answer.
      for(const [i,key] of [74,77,81].entries()){
        if(Number(name.at(-1))&(1<<stageOrder[i]))n(.072+i*.048,.72,hz(key),hz(key),.175,'brass',2.2,.024)
      }
  }
  return { sound, duration: duration() }
}

// Eight bars of swung sixteenths. D minor, G13, a turnaround on A7.
function* groove(ctx) {
  const step = 60 / 111 / 4
  const { sound, note, noise, thump } = sampler(ctx, step * 128, true)
  const lead = sampler(ctx, step * 256, true)
  const boss = sampler(ctx, step * 128, true)
  const harmony = [
    [38, [53, 60, 64, 69]], [43, [53, 59, 64, 69]],
    [34, [53, 57, 60, 62]], [33, [52, 55, 61, 65]]
  ]
  const riffs = [
    [[2, 69], [5, 72], [7, 74], [10, 77], [11, 76], [14, 72]],
    [[0, 69], [3, 67], [6, 64]],
    [], [[10, 62], [12, 65], [15, 67]],
    [[2, 69], [5, 72], [7, 74], [10, 77], [11, 76], [14, 81]],
    [[0, 79], [3, 76], [6, 72]], [], [[8, 69], [10, 67], [11, 65], [14, 61]]
  ]
  for (let bar = 0; bar < 8; bar++) {
    const [root, chord] = harmony[[0, 1, 0, 1, 0, 1, 2, 3][bar]]
    const at = i => (16 * bar + i + (i % 2) * .114) * step
    for (const i of (bar % 2 ? [0, 3, 7, 10] : [0, 6, 8, 11])) {
      thump(at(i), 67, .45, .217)
      note(at(i), .169, 77, 47, .34)
      yield
    }
    for (const i of [4, 12]) {
      note(at(i), .121, 218, 153, .255, 'sine', 4)
      noise(at(i), .149, 4670, 1950, .268)
      noise(at(i) + .014, .145, 3540, 1300, .136)
      yield
    }
    for (let i = 0; i < 16; i++) {
      if (i % 2 && i !== 3 && i !== 15) continue
      noise(at(i), i === 14 ? .174 : .063, 7500, 5400, i % 4 === 2 ? .108 : .064)
    }
    yield
    const line = bar % 2
      ? [[0, 0], [3, 12], [6, 7], [7, 10], [10, 0], [14, 7], [15, 8]]
      : [[0, 0], [3, 12], [5, 10], [6, 7], [8, 0], [11, 12], [14, 3]]
    for (const [i, offset] of line) {
      const f = hz(root + offset)
      const d = step * (i % 4 === 0 ? 2.55 : 1.05)
      note(at(i), d, f * 1.012, f, .347, 'pluck', 1.83)
      note(at(i), d, f * 2, f * 2, .124, 'brass')
      yield
    }
    for (const i of (bar % 2 ? [2, 9, 11, 14] : [2, 7, 10])) {
      for (const m of chord) note(at(i), i === 9 ? .26 : .117, hz(m), hz(m), .069, 'pluck', 2)
      yield
    }
    // Trade the high riff for short chord answers on alternate passes.
    for (const [i, m] of riffs[bar]) {
      lead.note(at(i), .208, hz(m - .5), hz(m), .128, 'reed', 2, .008)
      lead.note(at(i + 3), .212, hz(m), hz(m), .031, 'reed')
      yield
    }
    for (const i of (bar % 2 ? [5, 8] : [11])) {
      for (const m of chord.slice(1)) {
        lead.note(at(i + 128), .311, hz(m), hz(m), .071, 'bell', 3)
        yield
      }
    }
    // Muted octave stabs and a tom fill replace the lead at boss intensity.
    for (const i of (bar % 2 ? [0, 3, 7] : [0, 6, 9, 11])) {
      for (const m of [root + 12, root + 19]) {
        boss.note(at(i), .21, hz(m + .23), hz(m), .151, 'brass', 2)
      }
      yield
    }
    if (bar % 2) {
      for (const i of [11, 14, 15]) {
        const f = hz(root + 28 - (i - 11) * 2)
        boss.note(at(i), .155, f, f * .59, .281, 'pluck', 3)
      }
      yield
    }
  }
  return [sound, lead.sound, boss.sound]
}

// Three notes per bar. Each rescued bell gets one permanent place in the
// refrain. Rebuild only the single mono countermelody on a change of roster.
export function choir(ctx,count) {
  const step=60/111/4
  const part=sampler(ctx,step*128,true)
  const tune=[74,77,81,79,76,72,65,69,72,76,72,67,74,81,77,79,76,72,70,74,77,76,73,69]
  for(let i=0;i<Math.min(count,tune.length);i++){
    const start=(Math.floor(i/3)*16+[1,6,12][i%3])*step
    const f=hz(tune[i])
    part.note(start,step*5,f*.98,f,.128,'bell',2.6,.014)
    part.note(start,step*4,f*.497,f*.5,.07,'reed',1.9,.056)
  }
  return part.sound
}

// Each island answers in the gaps of the existing lead. Play all three
// stems on the same downbeat, so any rescue order is a valid arrangement.
function* islandPart(ctx, singer) {
  const step=60/111/4
  const part=sampler(ctx,step*128,true)
  const chords=[[62,65,69,72],[59,64,67,69],[57,60,62,65],[61,64,67,69]]
  for (let bar=0;bar<8;bar++) {
    const chord=chords[[0,1,0,1,0,1,2,3][bar]]
    const play=(i,n,offset,length,amp,voice,attack)=>{
      const t=(16*bar+i+(i%2)*.114)*step, f=hz(chord[n]+offset)
      part.note(t,length*step,voice==='reed'?f*.976:f,f,amp,voice,2,attack)
    }
    if(singer===0){
      // Kit taps a syncopated reply on the offbeats.
      play(1,0,0,1.9,.159,'pluck',.004)
      play(9,2,0,2.1,.142,'pluck',.004)
      if(bar%2)play(12,1,0,2.8,.168,'pluck',.005)
    }else if(singer===1){
      // Otto's glass chimes alternate open fifths and a high answer.
      play(6,bar%2?0:2,12,3,.106,'bell',.012)
      play(13,bar%2?2:1,12,2.7,.09,'bell',.01)
    }else{
      // Nell sustains a warm lower harmony through the short staccato riff.
      play(3,1,-12,5,.176,'reed',.041)
      play(10,bar%2?3:2,-12,5.5,.161,'reed',.032)
    }
    yield
  }
  return part.sound
}

export class ArcadeAudio {
  constructor() {
    this.voices = 0
    this.enabled = true
    this.wantsMusic = false
    this.intense = false
    this.duckUntil = 0
    this.punchIndex = 0
    this.launchIndex = 0
    this.cache = new Map()
    this.last = new Map()
    this.active = new Set()
  }

  get voices() { return this._voices }
  set voices(n) {
    this._voices=n
    this.islandMask=null
  }

  singers(mask) {
    mask &= 7
    const changed=mask^this.islandMask
    this.islandMask=mask
    this._voices=(mask&1)+(mask>>1&1)+(mask>>2&1)
    this.loop?.islandParts?.forEach((node,i)=>{
      if(changed & (1<<i))node.gain.setTargetAtTime(mask & (1<<i)?1:0,this.ctx.currentTime,.032)
    })
  }

  // Yield between phrases, keeping both the accumulated samples and the
  // percussion noise seed intact if the player starts partway through.
  *compose() {
    if (!this.track) {
      this.track = yield* groove(this.ctx)
      yield
    }
    const parts = []
    for (let i = 0; i < 3; i++) parts.push(yield* islandPart(this.ctx, i))
    this.parts = parts
  }

  warmup() {
    if (!this.enabled || this.warming || this.preparing || this.loop || this.parts ||
        !globalThis.requestIdleCallback || !globalThis.AudioBuffer) return
    this.warming = true
    const slice = deadline => {
      if (!this.enabled || this.preparing || this.loop || this.parts) {
        this.warming = false
        return
      }
      const stop = performance.now() + 4
      this.score ??= this.compose()
      try {
        while (!this.parts && deadline.timeRemaining() > 1 && performance.now() < stop)
          this.score.next()
      } catch {
        // Some browsers can only allocate buffers through a live context.
        this.score = null
        this.warming = false
        return
      }
      if (this.parts) this.warming = false
      else requestIdleCallback(slice)
    }
    requestIdleCallback(slice)
  }

  get needsScore() {
    return !this.track || (this.islandMask !== null && !this.parts)
  }

  // Starting before the title has finished composing must leave the input
  // handler free to launch the game. Timers also progress without idle time.
  // Recheck the live arrangement between slices in case the player switches
  // modes, pauses or mutes while the same generator is still in flight.
  prepareMusic() {
    if (this.preparing) return
    this.preparing = true
    const slice = () => {
      this.preparing = false
      if (!this.enabled || !this.wantsMusic || this.loop) return
      this.score ??= this.compose()
      const stop = performance.now() + 4
      while (this.needsScore) {
        this.score.next()
        if (performance.now() >= stop) break
      }
      this.music(true)
    }
    setTimeout(slice, 0)
  }

  start() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!Audio) return
    if (!this.ctx) {
      let ctx
      try {
        ctx = new Audio()
        this.master = ctx.createGain()
        this.master.gain.value = this.enabled ? .58 : 0
        const limit = ctx.createDynamicsCompressor()
        limit.threshold.value = -9
        limit.knee.value = 6
        limit.ratio.value = 14
        limit.attack.value = .002
        limit.release.value = .103
        this.master.connect(limit).connect(ctx.destination)
        this.backing = ctx.createGain()
        this.backing.gain.value = .4
        this.backing.connect(this.master)
        this.ctx = ctx
      } catch {
        ctx?.close().catch(() => {})
        return
      }
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
    if (this.enabled && this.wantsMusic && !this.loop) this.music(true)
  }

  enable(on) {
    this.enabled = !!on
    if (!this.ctx) return
    this.master.gain.setTargetAtTime(on ? .58 : 0, this.ctx.currentTime, .009)
    this.music(this.wantsMusic)
  }

  music(on) {
    this.wantsMusic = !!on
    const ctx = this.ctx
    if (!ctx) return
    if (!on || !this.enabled) {
      if (this.loop) {
        this.loop.gain.gain.setTargetAtTime(0, ctx.currentTime, .016)
        for (const src of this.loop.sources) src.stop(ctx.currentTime + .09)
        this.loop = null
      }
      return
    }
    if (this.loop) return
    if (this.needsScore) return this.prepareMusic()
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.gain.setTargetAtTime(1, ctx.currentTime, .012)
    gain.connect(this.backing)
    const lead = ctx.createGain()
    const boss = ctx.createGain()
    lead.gain.value = this.intense ? 0 : 1
    boss.gain.value = this.intense ? 1 : 0
    lead.connect(gain)
    boss.connect(gain)
    const tracks=this.track.slice()
    let islandParts
    if(this.islandMask!==null){
      islandParts=this.parts.map((_,i)=>{
        const node=ctx.createGain()
        node.gain.value=this.islandMask & (1<<i)?1:0
        node.connect(gain)
        return node
      })
      tracks.push(...this.parts)
    }else if(this.voices){
      if(this.voices!==this.recorded){
        this.chorus=choir(ctx,this.voices)
        this.recorded=this.voices
      }
      tracks.push(this.chorus)
    }
    const sources = tracks.map((buffer, i) => {
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.loop = true
      src.connect(i<3?[gain,lead,boss][i]:islandParts?.[i-3]??gain)
      return src
    })
    const start = ctx.currentTime + .012
    for (const src of sources) src.start(start)
    this.loop = { sources, gain, lead, boss, islandParts }
  }

  intensity(on) {
    if (this.intense === !!on) return
    this.intense = !!on
    if (!this.loop) return
    const now = this.ctx.currentTime
    this.loop.lead.gain.setTargetAtTime(on ? 0 : 1, now, .09)
    this.loop.boss.gain.setTargetAtTime(on ? 1 : 0, now, .09)
  }

  play(name, pan = 0, power = 1) {
    const ctx = this.ctx
    if (!ctx || !this.enabled) return
    if(name==='ko'&&power===3)name='bossKO'
    if(name==='echoBell'&&this.golden&(1<<stageOrder[power-1]))name='goldBell'
    if(name==='win'&&this.golden===7)name='goldWin'
    if(name==='harmony')name+=power
    const now = ctx.currentTime
    const swing = shots.has(name)
    const gap = minGap[name] ?? (swing ? .08 : .045)
    if (now - (this.last.get(name) ?? -1) < gap) return
    const buffer = this.cache.get(name) || effect(ctx, name)
    if (!buffer) return
    this.cache.set(name, buffer)
    this.last.set(name, now)
    if (this.active.size >= 32) {
      const oldest = this.active.values().next().value
      oldest.stop()
      this.active.delete(oldest)
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer.sound
    if (name === 'parry'||name === 'encore')src.playbackRate.value=[1,1,1.189,1.498][power]||1
    if (name === 'relayLand') src.playbackRate.value=2**(([0,0,3,5,7,10][power]||0)/12)
    if (name==='echoBell'||name==='goldBell'||name==='goldNote'){
      const index=name==='goldNote'?stageOrder.indexOf(power-1):power-1
      src.playbackRate.value=2**(([0,3,7][index]||0)/12)
    }
    if (name === 'vaultWind' || name === 'walkerWind') this.launchIndex = 0
    if (name === 'launch') src.playbackRate.value = [1, 1.189, 1.335, 1.122][this.launchIndex++ % 4]
    if (swing || ['hit', 'jab', 'hook', 'land', 'smash'].includes(name)) {
      src.playbackRate.value = [1, 1.048, .956, 1.024, .979][this.punchIndex++ % 5]
    }
    if (ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = clamp(pan) * .76
      src.connect(stereo).connect(this.master)
    } else src.connect(this.master)
    this.active.add(src)
    src.onended = () => this.active.delete(src)
    if (this.loop && !swing && !['land', 'arrive', 'dash', 'skid', 'jump', 'jab', 'guard', 'launch', 'blast'].includes(name)) {
      const g = this.backing.gain
      const strong = ['smash', 'duetHit', 'ko', 'bossKO', 'clear', 'win', 'goldWin', 'lose', 'go', 'boss', 'roar', 'lock', 'perfect', 'parry','encore','rescue'].includes(name)
      const t = ctx.currentTime
      if (strong || t >= this.duckUntil) {
        if (strong) this.duckUntil = t + .211
        g.cancelScheduledValues(t)
        g.setTargetAtTime(strong ? .164 : .305, t, .012)
        g.setTargetAtTime(.4, t + (strong ? .211 : .072), .12)
      }
    }
    src.start(0, 0, buffer.duration)
  }
}
