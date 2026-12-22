// node prototypes/crimson-tyrant/build.js [game folder or git ref] → prototypes/crimson-tyrant/index.html (one file, offline)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const REF = process.argv[2] || 'origin/ccr-faa5b0cc-wpmkwy';
const get = (p, enc) => execFileSync('git', ['show', REF + ':' + p], { cwd: __dirname, encoding: enc === undefined ? 'utf8' : enc, maxBuffer: 1 << 28 });
const own = (p) => fs.readFileSync(path.join(__dirname, p), 'utf8'), tag = (s) => '<script>' + s.replace(/<\/script/gi, '<\\/script') + '</script>';
let h = get('index.html').replace(/<!--[\s\S]*?-->/g, '');
const fonts = get('fonts/cairo.css').replace(/url\(([^)]+\.woff2)\)/g, (_, f) => 'url(data:font/woff2;base64,' + get('fonts/' + f, null).toString('base64') + ')');
h = h.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?/g, '').replace(/<meta (property|name)="(og|twitter):[^>]*>\n?/g, '')
  .replace('<link rel="stylesheet" href="fonts/cairo.css">', () => '<style>' + fonts + '</style>')
  .replace('<link rel="stylesheet" href="css/style.css">', () => '<style>' + get('css/style.css') + own('rush.css') + '</style>')
  .replace(/<title>[^<]*<\/title>/, '<title>Crimson Tyrant</title>')
  .replace(/(<canvas id="screen"[^>]*><\/canvas>)/, (m) => m + '<div id="rushPow"></div><div id="rushHint" class="hidden">اضغط تقلب الجاذبية. المس الأختام الزرقا تضرب الملك</div><div id="rush" class="hidden"></div>')
  .replace(/<script src="(js\/[a-z0-9-]+\.js)"><\/script>/g, (_, s) => {
    if (s === 'js/online-config.js') return tag("window.FF.ONLINE_CONFIG={url:'',key:''};"); // never touches the real board
    let c = get(s);
    if (s === 'js/ui.js') c = c.replace("'flipfrenzy.v1'", "'crimson-proto.v1'").replace("indexedDB.open('flipnova'", "indexedDB.open('crimson-proto'"); // never touches a real save
    if (s === 'js/main.js') c = c.replace(/navigator\.serviceWorker\.register\([^)]*\)/, 'Promise.resolve()');
    return tag(c) + (s === 'js/main.js' ? tag(own('rush.js')) : '');
  });
if (/<script src=/.test(h) || !h.includes('FF.Rush') || !h.includes('crimson-proto.v1')) throw new Error('build: something was not inlined');
fs.writeFileSync(path.join(__dirname, 'index.html'), h); console.log(Math.round(h.length / 1024) + ' KB');
