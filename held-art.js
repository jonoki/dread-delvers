// Pictures of the lamp and the reliquary, drawn here because there are no painted ones yet. sprites.js asks for them by name, HELD_ICONS are the flat ones of the interface in a 512 box.
const svg = body => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><g stroke="#17120f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`)}`;
const lamp = svg(`<defs><radialGradient id="g" cy=".62"><stop offset="0" stop-color="#fff6c8"/><stop offset=".45" stop-color="#ffb93f"/><stop offset="1" stop-color="#8a3d12"/></radialGradient><linearGradient id="m"><stop offset="0" stop-color="#8f8674"/><stop offset=".5" stop-color="#5d5549"/><stop offset="1" stop-color="#2f2a25"/></linearGradient></defs>
<path d="M33 26C33 4 63 4 63 26" fill="none" stroke-width="8"/><path d="M33 26C33 4 63 4 63 26" fill="none" stroke="#8f8674" stroke-width="3"/>
<path d="M30 34h36l5 38H25z" fill="url(#g)"/><path d="M48 44c7 9 9 13 9 18a9 9 0 0 1-18 0c0-5 5-8 9-18z" fill="#ffe27a" stroke="#c2611c" stroke-width="2"/><path d="M48 55c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 2-4 4-8z" fill="#fffbe6" stroke="none"/>
<path d="M36 34l-3 38M60 34l3 38" stroke-width="5"/><path d="M36 34l-3 38M60 34l3 38" stroke="#6f6657" stroke-width="2"/>
<path d="M26 35l10-13h24l10 13z" fill="url(#m)"/><path d="M21 72h54l3 13H18z" fill="url(#m)"/><path d="M31 31l7-7M25 77h20" stroke="#c9bfa8" stroke-width="2"/>`);
const relic = svg(`<defs><linearGradient id="a" x2="0" y2="1"><stop offset="0" stop-color="#f0cf74"/><stop offset=".5" stop-color="#a9772a"/><stop offset="1" stop-color="#5b3812"/></linearGradient><linearGradient id="b" x2="0" y2="1"><stop offset="0" stop-color="#7d2a2a"/><stop offset="1" stop-color="#3a1014"/></linearGradient></defs>
<path d="M48 5v13M42 10h12" stroke-width="8"/><path d="M48 5v13M42 10h12" stroke="#f0cf74" stroke-width="3"/>
<path d="M14 45L30 20h36l16 25z" fill="url(#a)"/><path d="M24 40l10-15M39 40l4-15M57 40l-4-15M72 40L62 25" stroke="#5b3812" stroke-width="2"/>
<path d="M16 45h64v34H16z" fill="url(#b)"/><path d="M12 43h72v7H12zM12 77h72v9H12z" fill="url(#a)"/><path d="M16 50h8v27h-8zM72 50h8v27h-8z" fill="url(#a)"/>
<path d="M36 77V63a12 12 0 0 1 24 0v14z" fill="#1c1210"/><path d="M41 66a7 7 0 0 1 14 0c0 3-2 4-2 7H43c0-3-2-4-2-7z" fill="#e9dfc6" stroke-width="2"/><path d="M45.500 66.500v.1M50.500 66.500v.1" stroke-width="3.500"/><path d="M27 27l3-4M17 46h30" stroke="#fff0b8" stroke-width="2"/>`);
export const HELD_PICS = { 'icon-lamp': lamp, 'small-lamp': lamp, 'icon-relic': relic, 'small-relic': relic };
export const HELD_ICONS = {
  lamp: 'M256 24c-62 0-104 40-104 96h40c0-34 26-58 64-58s64 24 64 58h40c0-56-42-96-104-96zM160 136l-52 60h296l-52-60zM136 216l-26 176h292l-26-176zm120 28c44 52 56 74 56 98a56 56 0 0 1-112 0c0-24 26-44 56-98zM92 412l-14 76h356l-14-76z',
  relic: 'M238 16v28h-30v32h30v28h36V76h30V44h-30V16zM152 120L64 236h384l-88-116zM60 256v36h392v-36zM80 312v116h100v-48a76 76 0 0 1 152 0v48h100V312zM256 336a42 42 0 0 0-42 44c0 18 12 24 12 48h60c0-24 12-30 12-48a42 42 0 0 0-42-44zM52 448v44h408v-44z',
};
