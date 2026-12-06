import { HarbourGlitch } from './HarbourGlitch';
import '../styles-harbour.css';

const width = 600;

function noise(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function block(x: number, y: number, w = 1, h = 1) {
  return `M${x} ${y}h${w}v${h}h-${w}z`;
}

// Batch pixels of the same ink into a single path per layer.
function inkPaths(ink: Map<string, string[]>) {
  return [...ink].map(([fill, shapes]) => <path key={fill} fill={fill} d={shapes.join('')} />);
}

function skyline(seed: number, baseline: number, back: boolean) {
  const random = noise(seed);
  const inks = new Map<string, string[]>();
  const dab = (color: string, x: number, y: number, w: number, h: number) => {
    if (!inks.has(color)) inks.set(color, []);
    inks.get(color)!.push(block(x, y, w, h));
  };
  const wall = back ? '#43565e' : '#223e4a';
  const shade = back ? '#374f5a' : '#19343f';
  const edge = back ? '#6a7071' : '#49616a';
  const lamps = back ? ['#a39283', '#b1a091'] : ['#9a9791', '#bdad95', '#d6ae84', '#eac39a'];
  for (let x = -3; x < width;) {
    const w = (back ? 4 : 5) + Math.floor(random() * (back ? 7 : 9));
    const district = 0.5 + 0.5 * Math.sin(x / 32);
    const h = Math.round(3 + random() * (back ? 15 : 24) + district * (back ? 4 : 9));
    const top = baseline - h;
    const side = x + w - 2;
    dab(wall, x, top, w, h);
    dab(shade, side, top, 2, h);
    dab(edge, x, top, w - 2, 1);
    if (w > 7) dab(shade, x + 2, top - 2, w - 6, 2);
    for (let y = top + 3; y < baseline - 1; y += 3) {
      for (let col = x + 1; col < side - 1; col += 3) {
        if (random() > (back ? .83 : .64)) dab(lamps[Math.floor(random() * lamps.length)], col, y, 1, 1);
      }
    }
    x += w + 1 + Math.floor(random() * 3);
  }
  return inkPaths(inks);
}

function ridge(points: [number, number][], bottom: number) {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    for (let x = x0 + 3; x < x1; x += 3) {
      const y = Math.round((y0 + (y1 - y0) * (x - x0) / (x1 - x0)) / 2) * 2;
      d += `H${x}V${y}`;
    }
    d += `H${x1}V${y1}`;
  }
  return `${d}V${bottom}H0Z`;
}

const distantHills = ridge([[0,64],[26,56],[48,61],[84,48],[94,50],[135,30],[152,37],[161,34],[202,56],[219,54],[247,65],[293,50],[310,55],[329,46],[350,51],[374,38],[385,40],[409,25],[426,35],[438,31],[468,45],[493,37],[510,42],[546,26],[560,32],[586,19],[600,21]], 195);
const nearHills = ridge([[0,54],[24,62],[40,59],[75,76],[103,71],[126,80],[148,73],[160,75],[191,59],[202,62],[216,54],[231,57],[267,41],[275,44],[285,42],[319,59],[334,56],[362,70],[387,62],[402,65],[433,52],[447,56],[475,49],[501,60],[528,48],[536,50],[568,34],[580,38],[600,29]], 195);
const islands = ridge([[0,77],[26,71],[47,76],[65,72],[83,77],[109,63],[118,65],[136,58],[146,62],[169,61],[195,72],[224,68],[252,76],[289,68],[303,73],[327,65],[343,69],[359,64],[375,70],[402,61],[419,65],[449,58],[473,68],[492,64],[514,76],[547,64],[568,70],[600,55]], 195);
const farCity = skyline(2810, 105, true);
const nearCity = skyline(4109, 116, false);

function waterGlints() {
  const random = noise(276);
  const inks = new Map<string, string[]>();
  for (let i = 0; i < 315; i++) {
    const x = Math.floor(random() * width);
    const y = Math.round(118 + random() ** 1.5 * 80);
    const color = y > 160 ? '#28424d' : ['#54626a','#55666d','#405961','#354e5a'][Math.floor(random() * 4)];
    if (!inks.has(color)) inks.set(color, []);
    inks.get(color)!.push(block(x, y, Math.floor(1 + random() * (2 + (y - 118) / 11)), 1));
  }
  return inkPaths(inks);
}

const glints = waterGlints();
const sunGlints = (() => {
  const random = noise(1346);
  return Array.from({ length: 95 }, () => {
    const depth = random() ** 1.7;
    const offset = (random() + random() - 1) * (20 + depth * 78);
    return block(Math.floor(100 + offset), Math.floor(depth * 55), Math.floor(2 + random() * (3 + depth * 5)), 1);
  }).join('');
})();
const stars = (() => {
  const random = noise(1274);
  return Array.from({ length: 68 }, () => block(Math.floor(random() * 400), Math.floor(random() * 82), 1, 1)).join('');
})();

function Landmarks() {
  return <>
    {/* Stepped crown and double spire of the Bank of China Tower. */}
    <path fill="#2d4a57" d="M235 115V61h3v-7h2v-6h4v7h4v13h4v13h3v34z" />
    <path fill="#55727d" d="M238 61h1V44h1v17zm5-8v-9h1v9zm-6 9h2v50h-2zm11 6h1v43h-1z" />
    <path fill="none" stroke="#b1aa94" strokeWidth=".9" d="m238 61 10 10-11 11 15 15-15 15m14-36-14 9 15 15" />
    {/* The tapered, ribbed silhouette of Two International Finance Centre. */}
    <path fill="#233f4e" d="M303 116V60h1v-9h2v-9h2v-5h2v-4h1v3h3v-3h1v5h2v6h2v12h1v60z" />
    <path fill="#607781" d="M306 51h1v57h-1zm3-9h1v68h-1zm4-5h1v73h-1zm3 8h1v58h-1z" />
    <path fill="#cda888" d="M307 45h2v1h-2zm8 0h2v1h-2zm-9 12h2v1h-2zm4 15h3v1h-3zm5 8h2v1h-2zm-6 13h3v1h-3z" />
    <path fill="#345160" d="M276 115V67h2v-6h3v-5h2v-7h1v7h2v5h3v6h2v48z" />
    <path fill="#647985" d="M278 68h1v37h-1zm4-9h1v48h-1zm5 5h1v44h-1z" />
    {/* Convention Centre roof sweeping toward the water. */}
    <path fill="#667b80" d="M343 110h7v-2h7v-2h5v-3h4v-3h3v-4h2v9h5v2h7v2h10v4h-50z" />
    <path fill="#c6aa8a" d="M344 110h9v-1h6v-2h4v-2h4v-3h2v3h-2v3h-4v2h-5v1h-14z" />
    <path fill="#253e49" d="M346 113h45v3h-45z" />
  </>;
}

function Ferry() {
  return <svg className="harbour-ferry" viewBox="0 0 52 23" aria-hidden="true">
    <g id="ferry-pixels">
      <path fill="#506a73" d="M0 18h19v1H0zm5 3h13v1H5zm12 0h23v1H17z" />
      <path fill="#18343f" d="M7 14h43v2h-2v2h-3v1H14v-1h-4v-2H7z" />
      <path fill="#bca785" d="M11 10h2V8h3V5h8V3h4v2h8V4h1v1h2v3h5v2h2v4H11z" />
      <path fill="#745b51" d="M15 5h25v1H15zm-3 4h32v1H12z" />
      <path fill="#364b52" d="M17 7h3v1h-3zm5 0h3v1h-3zm5 0h3v1h-3zm5 0h3v1h-3zm5 0h2v1h-2zm-23 4h3v2h-3zm5 0h3v2h-3zm5 0h3v2h-3zm5 0h3v2h-3zm5 0h3v2h-3zm5 0h3v2h-3z" />
      <path fill="#678781" d="M9 14h40v1H9zm4 3h32v1H13z" />
      <path fill="#f0c397" d="M14 11h2v1h-2zm15 0h2v1h-2zm10 0h2v1h-2z" />
    </g>
  </svg>;
}

export default function HarbourScene() {
  return <div className="harbour-art" aria-hidden="true">
    <svg className="harbour-sky" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sky-dusk" x2="0" y2="1">
          <stop stopColor="#101f2c" /><stop offset=".24" stopColor="#213849" /><stop offset=".38" stopColor="#405264" />
          <stop offset=".48" stopColor="#8b7981" /><stop offset=".57" stopColor="#d69b87" />
          <stop offset=".69" stopColor="#e6ad89" /><stop offset="1" stopColor="#83929a" />
        </linearGradient>
        <radialGradient id="sky-glow" cx=".77" cy=".53" r=".4" gradientTransform="translate(0 .232) scale(1 .5625)">
          <stop stopColor="#f3b597" stopOpacity=".74" /><stop offset="1" stopColor="#f3b597" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g id="sky-pixels"><rect width="100" height="100" fill="url(#sky-dusk)" /><rect width="100" height="100" fill="url(#sky-glow)" /></g>
    </svg>
    <svg className="harbour-stars" viewBox="0 0 400 100" preserveAspectRatio="xMidYMin slice"><g id="star-pixels" opacity=".48"><path d={stars} fill="#aac3be" /></g></svg>
    <svg className="harbour-sun" viewBox="0 0 48 48">
      <g id="sun-pixels">
        <path fill="#ffc29a" d="M16 0h16v2h5v3h4v4h3v5h2v4h2v14h-2v4h-3v5h-4v3h-5v2H14v-2H9v-3H5v-5H2v-5H0V17h2v-5h3V8h4V4h4V2h3z" />
        <path fill="#e7a186" d="M0 26h48v2H0zm2 6h44v2H2zm3 5h37v2H5zm5 5h28v2H10z" />
      </g>
    </svg>
    <svg className="harbour-clouds" viewBox="0 0 600 60" preserveAspectRatio="none">
      <path fill="#d9ab9e" d="M61 19h19v-2h20v-1h8v1h21v2h-17v1H61zm-42 7h34v-1h21v2H19zm112 0h38v-2h8v1h8v2h-54zm299-7h35v-1h22v-2h15v1h24v2h-32v2h-64zm105-7h37v-2h22v2h6v1h-65z" />
      <path fill="#d9988c" d="M0 35h40v-2h29v-2h9v1h27v2H78v2H38v1H0zm388-8h30v-1h28v-1h19v1h15v1h-42v1h-50zm90 1h45v-2h21v1h17v2h-83z" />
    </svg>
    <svg className="harbour-landscape" viewBox="0 0 600 195" preserveAspectRatio="none" shapeRendering="crispEdges">
      <g id="shore-pixels">
        <g className="harbour-ridge-far"><path d={distantHills} fill="#626674" /></g>
        <g className="harbour-ridge-near"><path d={nearHills} fill="#4e606b" /><path d={islands} fill="#3f5661" /></g>
        <g className="harbour-city">
          {farCity}
          <Landmarks />
          {nearCity}
          <path d="M0 114h600v6H0z" fill="#233b47" />
          <path d="M0 115h47v1H0zm52 0h57v1H52zm73 0h31v1h-31zm95 0h60v1h-60zm96 0h26v1h-26zm91 0h99v1h-99zm120 0h57v1h-57z" fill="#b6a183" />
        </g>
        <g className="harbour-water">
          <defs><linearGradient id="harbour-depth" x2="0" y2="1"><stop stopColor="#52616b" /><stop offset=".3" stopColor="#384e5a" /><stop offset=".75" stopColor="#253c49" /><stop offset="1" stopColor="#1b303e" /></linearGradient></defs>
          <path d="M0 117h600v100H0z" fill="url(#harbour-depth)" />
          {glints}
        </g>
      </g>
    </svg>
    <svg className="harbour-reflection" viewBox="0 0 200 56" preserveAspectRatio="none"><path d={sunGlints} fill="#cba384" /></svg>
    <Ferry />
    <HarbourGlitch />
  </div>;
}
