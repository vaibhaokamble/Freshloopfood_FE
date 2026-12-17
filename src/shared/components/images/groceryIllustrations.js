// Original FreshLoop illustrations. No external image requests or third-party artwork.
const leaf = '<path d="M80 43Q88 23 108 30Q102 49 80 43" fill="#367c4a"/>';
const illustrations = {
  Fruits: `<circle cx="65" cy="88" r="30" fill="#df6552"/><circle cx="101" cy="91" r="29" fill="#eca946"/><path d="M65 59L70 43M100 62L96 48" stroke="#75583d" stroke-width="6"/>${leaf}`,
  Vegetables: `<path d="M43 86Q39 55 80 58Q125 53 121 92Q116 125 80 124Q43 124 43 86" fill="#df5d47"/><path d="M80 68L56 48L77 53L83 36L89 54L109 48L91 68" fill="#398655"/>`,
  Dairy: '<path d="M56 43L95 43L112 62V127H48V62Z" fill="#fff" stroke="#b9cec5" stroke-width="2"/><path d="M56 43L48 62H112L95 43" fill="#3b9d91"/><path d="M48 78H112V108H48Z" fill="#72bdb4"/><path d="M73 85Q57 103 80 103Q98 103 83 85L78 79Z" fill="#fff"/><path d="M56 34H95V43H56Z" fill="#dce8df"/>',
  Bakery: '<path d="M42 76Q26 48 53 42Q76 30 95 42Q128 38 121 73L116 125H45Z" fill="#d99348"/><path d="M53 78Q41 53 63 52Q81 43 96 54Q113 49 109 77L106 113H56Z" fill="#f5d99e"/><circle cx="71" cy="76" r="3" fill="#dcb574"/><circle cx="94" cy="92" r="3" fill="#dcb574"/>',
  Beverages: '<path d="M64 36H96V58L108 75V129H52V75L64 58Z" fill="#e4a552"/><path d="M64 30H96V44H64Z" fill="#398b7d"/><path d="M52 83H108V111H52Z" fill="#fff2d6"/><circle cx="80" cy="97" r="10" fill="#edb756"/>',
  Snacks: '<path d="M49 34H111L118 127H42Z" fill="#e8b651"/><path d="M49 34H111M43 127H117" stroke="#b37e27" stroke-width="7"/><ellipse cx="72" cy="77" rx="17" ry="12" fill="#ffdf91" transform="rotate(-25 72 77)"/><ellipse cx="91" cy="96" rx="17" ry="12" fill="#ffe4a4" transform="rotate(25 91 96)"/>',
  Grains: '<path d="M52 38Q80 48 108 38L119 117Q119 132 80 132Q41 132 41 117Z" fill="#d7be8d"/><path d="M52 38H108" stroke="#987848" stroke-width="6"/><rect x="52" y="65" width="56" height="45" rx="6" fill="#fff3db"/><path d="M80 100V73M80 84L70 77M80 93L90 86M80 96L68 89M80 82L89 73" stroke="#9c793c" stroke-width="3"/>',
  'Frozen Foods': '<rect x="42" y="46" width="76" height="79" rx="9" fill="#8bb8ca"/><path d="M80 62V108M60 73L100 97M60 97L100 73M75 67L80 72L85 67M75 103L80 98L85 103" stroke="#fff" stroke-width="4" fill="none"/>',
  'Packaged Foods': '<rect x="44" y="40" width="72" height="86" rx="7" fill="#a8b986"/><path d="M44 57H116" stroke="#5c7650" stroke-width="4"/><rect x="54" y="71" width="52" height="37" rx="4" fill="#fff6df"/><path d="M67 91Q80 69 94 91Q79 108 67 91" fill="#748d59"/>',
  'Household Essentials': '<path d="M66 48H94V65Q114 71 114 93V128H46V93Q46 71 66 65Z" fill="#78b5a7"/><path d="M66 34H94V51H66Z" fill="#347e6b"/><path d="M80 35V27H107" stroke="#347e6b" stroke-width="8" fill="none"/><circle cx="80" cy="99" r="20" fill="#e3f3e7"/>',
  Bananas: '<path d="M39 57Q61 106 117 65Q109 130 61 116Q36 107 39 57" fill="#edc94e"/><path d="M46 54Q71 89 115 57Q101 108 66 99Q45 92 46 54" fill="#f7da6a"/><path d="M39 57L35 47M115 57L120 49" stroke="#786547" stroke-width="7"/>',
  Eggs: '<path d="M32 100H128L119 129H41Z" fill="#bca77d"/><ellipse cx="58" cy="84" rx="19" ry="28" fill="#f2e4c8"/><ellipse cx="98" cy="84" rx="19" ry="28" fill="#fff4dc"/><path d="M32 107H128" stroke="#9d865f" stroke-width="5"/>',
  Paneer: '<path d="M44 66L94 48L120 71L72 91Z" fill="#fff8df"/><path d="M44 66L72 91V124L44 99Z" fill="#e2d8b6"/><path d="M72 91L120 71V106L72 124Z" fill="#f0e7c9"/><circle cx="88" cy="101" r="3" fill="#d5cba9"/><circle cx="106" cy="89" r="3" fill="#d5cba9"/>',
  Curd: '<path d="M44 64H116L105 127H55Z" fill="#fff" stroke="#c3d2ca" stroke-width="2"/><path d="M49 85H111L107 109H53Z" fill="#75a3ca"/><ellipse cx="80" cy="64" rx="38" ry="12" fill="#c4dded"/><ellipse cx="80" cy="61" rx="32" ry="8" fill="#f9fcf8"/>',
};
export const categories = ['Fruits', 'Vegetables', 'Dairy', 'Bakery', 'Beverages', 'Snacks', 'Grains', 'Frozen Foods', 'Packaged Foods', 'Household Essentials'];
export function groceryIllustration(category = 'Packaged Foods') {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><rect width="160" height="160" rx="20" fill="#f1f4ec"/><ellipse cx="80" cy="135" rx="43" ry="6" fill="#dce3d4"/>${illustrations[category] || illustrations['Packaged Foods']}</svg>`);
}
