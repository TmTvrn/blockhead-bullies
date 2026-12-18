// Hand-cut marquee alphabet on a 52 × 70 grid.
const glyphs={
  B:'M0 0H42L51 9V28L44 34L52 41V61L43 70H0ZM18 15V28H32V15ZM18 42V55H33V42Z',
  L:'M0 0H19V53H51V70H0Z',
  O:'M10 0H42L52 10V60L42 70H10L0 60V10ZM19 16V54H33V16Z',
  C:'M10 0H43L52 9V26H33V16H19V54H33V44H52V61L43 70H10L0 60V10Z',
  K:'M0 0H19V26H23L33 0H53L38 34L54 70H33L23 43H19V70H0Z',
  H:'M0 0H19V26H33V0H52V70H33V43H19V70H0Z',
  E:'M0 0H51V16H19V27H46V42H19V54H51V70H0Z',
  A:'M11 0H42L54 70H35L33 56H20L18 70H-1ZM22 41H31L28 16H25Z',
  D:'M0 0H40L52 12V58L40 70H0ZM19 16V54H33V16Z',
  U:'M0 0H19V53H33V0H52V60L42 70H10L0 60Z',
  I:'M0 0H24V70H0Z',
  S:'M10 0H43L52 9V22H33V15H18V26L43 28L52 37V60L42 70H9L0 61V47H19V55H33V44L9 42L0 33V10Z'
};
// Duplicate stops make two hard planes in the enamel. Every letter
// catches the same edge light regardless of its width.
function face(id,rim,high,low){
  return '<linearGradient id="'+id+'" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="70">'+
    '<stop offset="5%" stop-color="'+rim+'"/><stop offset="5%" stop-color="'+high+'"/>'+
    '<stop offset="51%" stop-color="'+high+'"/><stop offset="51%" stop-color="'+low+'"/></linearGradient>';
}
function line(word,x,y,sx,sy,bottom){
  let pos=0,letters='';
  for(const char of word){
    letters+='<path transform="translate('+pos+' 0)" d="'+glyphs[char]+'"/>';
    pos+=char==='I'?30:58;
  }
  const layer=(dy,color,size=0,stroke=color)=>'<g transform="translate(0 '+dy+')" fill="'+color+'" stroke="'+stroke+'" stroke-width="'+size+'">'+letters+'</g>';
  const ink='#190d2a';
  return '<g transform="translate('+x+' '+y+') skewX(-7) scale('+sx+' '+sy+')" fill-rule="evenodd" stroke-linejoin="round">'+
    layer(9,ink,12)+layer(0,ink,12)+layer(7,bottom)+layer(2,bottom)+layer(0,'url(#'+word+')')+
    '</g>';
}
export function logo(svg){
  svg.innerHTML='<defs>'+face('BLOCKHEAD','#fff4af','#ffea39','#ffce17')+
    face('BULLIES','#ffac73','#ff5633','#ff362b')+'</defs>'+
    line('BLOCKHEAD',36,12,1.08,1.04,'#e2730d')+line('BULLIES',62,92,1.37,1.36,'#a3183e');
}
