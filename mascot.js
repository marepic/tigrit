// Знак TIGRIT и места под маскота. Нет файла или он не загрузился: рисуется SVG.
const MASCOT={rest:'assets/mascot-rest.webp',progress:'assets/mascot-progress.webp',heavy:'assets/mascot-heavy.webp',hero:'assets/mascot-hero.webp',logo:'assets/logo.webp'};
const TIGER=(m='')=>{
  const half=`<path d="M14 24Q12 12 24 13L37 20L22 38L10 46Z" fill="#FF5500"/><path d="M19 20L28 22L19 32Z" fill="#0E1117"/>
  <path d="M50.500 17L32 19L16 34L7 56L17 76L33 90L50.500 94Z" fill="#FF5500"/>
  <path d="M50.500 58L41 61L32 73L38 87L50.500 91Z" fill="#F2F5F8"/>
  <path d="M50.500 16L45 16L50.500 40Z M39 17L33 18L44 34Z M7 53L27 57L10 65Z M12 68L30 70L20 80Z M10 42L23 45L7 51Z" fill="#0E1117"/>
  ${m==='rest'?'<path d="M25 54Q33 60 41 55" fill="none" stroke="#0E1117" stroke-width="4" stroke-linecap="round"/>':'<path d="M23 46L43 55L39 61L29 58Z" fill="#0E1117"/><path d="M31 51.500L39 55L36.500 58.500L32 57Z" fill="#C8FF2E"/>'}
  <path d="M50.500 66L42 66L50.500 75Z M50.500 74L48.700 74L48.700 80L41 83L42 85.500L50.500 82.500Z" fill="#0E1117"/>`;
  return`<svg viewBox="0 0 100 100" aria-hidden="true">${half}<g transform="translate(100) scale(-1 1)">${half}</g></svg>`};
const mascot=(k,c='')=>`<span class="ms ${c}" aria-hidden="true">${MASCOT[k]?`<img src="${MASCOT[k]}" alt="" onerror="this.outerHTML=TIGER('${k}')">`:TIGER(k)}</span>`;
