// Run with Node.js from the repository root. No dependencies.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const worker = fs.readFileSync('sw.js', 'utf8');
const version = html.match(/const VERSION = '([^']+)'/)[1];
assert(worker.includes('puzzle-' + version), 'Check sw.js cache version');

const required = {
  '고누': ["paint('maple')", 'WELL_P', 'data-player='],
  '돌 뒤집기': ["paint('felt')", 'g.last===i'],
  '벽 세우기': ['data-act="du-post"', 'rail(duW'],
  '네 줄 잇기': ["paint('rack')", "paint('slot')", 'DUEL.four.row(s)'],
  '뱀 잇기': ['snakeBand', 'snCard(', 'snSide('],
  '칠교': ['tangPiece(o.p, D.i)', 'tangPiece(tgPoly(i, p), i)', 'pieceCGradient'],
  '누가 어디 앉았지?': ["routePaint('seating'", 'seatOutfit()', 'SEAT_ART[prop]'],
  '자동차 빼기': ["routePaint('garage'", 'data-drag="cars"', 'data-cell=""'],
  '폴짝 뛰어 없애기': ["routePaint('pegboard'", 'toriAt(x,y,'],
  '토리 집 찾아 주기': ["routePaint('meadow'", 'BUR_HOLE.map', '[1,3,5][i]'],
  '색 물병 나누기': ["routePaint('glassware'", 'POURC[c]', 'clip-path="url(#'],
  '한 번에 지나가기': ["routePaint('trail'", 'meAt(ex, ey', 'data-drag="path"'],
  '미끄럼 길': ["routePaint('ice'", "bodyAt('penguin'", 'data-drag="slip"'],
  '물길 잇기': ["routePaint('garden'", 'pipe-flow', 'water-glint'],
  '빛 보내기': ["routePaint('starlight'", 'beamHit(z, m)', 'paint(\'brass\')'],
  '조각 채우기': ['#play > #bw', '#play > #tray', 'pieceCSockets', 'pieceCArt'],
  '쌓기나무': ['blockPaintId', 'showCounts || card', 'gameIcon(k, true)'],
  '거울 그림': ['mirSource', 'mir-board', 'mir-double'],
  '같은 모양 찾기': ['sameTarget', 'sameOption', 'same-color'],
  '카드 뒤집기': ['memoRose', '#f2afbd'],
  '순서 따라 하기': ['simonPad', 'simonPaintID'],
  '사라진 친구 찾기': ['goneFriend', 'P?.album?.outfit', '.g-gone'],
  '세 장 찾기': ['#ad8054', '#c74778', '#23895c'],
  '그림 스도쿠': ['goneFriend(SUDO_IC', 'sudoClash'],
  '저울 추리': ['fr(gf(v)', 'scalePaintID', '#ba7525'],
  '네모 그림': ['#d8bb91', 'won?palette'],
  '비밀 색 맞히기': ['#gplay.g-code .gmain.paper', 'ballAt', 'marble'],
};
const missing = Object.entries(required).filter(([, parts]) =>
  parts.some(part => !html.includes(part)));
assert.equal(missing.length, 0, '디자인 확인 필요 — ' + missing.map(([name]) => name).join(', '));

// Exercise the app's actual renderers without starting the splash, audio or service worker.
function noop() {}
const element = {
  style: { setProperty: noop }, classList: { add: noop },
  addEventListener: noop, appendChild: noop, append: noop
};
const context = {
  MutationObserver: class { observe() {} },
  document: {
    ...element, body: element, documentElement: element,
    createElement: () => element, getElementById: () => element,
    querySelector: () => null, querySelectorAll: () => []
  },
  window: element, location: { protocol: 'file:' }, navigator: { userAgent: '' },
  addEventListener: noop, setInterval: noop, setTimeout: noop, clearTimeout: noop,
  matchMedia: () => ({ matches: false, addEventListener: noop }),
  innerHeight: 800, innerWidth: 400, performance, console, assert,
  games: 'piece blocks mirror same memo simon gone set3 sudo scale nono code path slip pipe beam cars hop burr pour snake tang seat'.split(' ')
};
const source = html.split('<script>')[1].split('</script>')[0];
new vm.Script(source);
const startup = source.lastIndexOf('if (R.current) P = loadP(R.current);');
assert(startup > 0, 'Update test entry point');
function checkScreens() {
  R.current = 'test';
  R.profiles = [{id: 'test', animal: 'tiger', name: 'Test'}];
  P = loadP('test');
  P.album.outfit = 2;
  let seed = 42;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < PICK_GROUPS.length; i++) {
    pickG = i;
    vPick();
  }
  assert(!gameIcon('mirror', true).includes('data-act'), '거울 그림 메뉴 터치 충돌');
  function checkDuels() {
    let checked = 0;
    for (const [k,b] of [['gonu','well'],['gonu','line'],['turn'],['wall'],['four']]) {
      for (const level of [0,1,2,3]) {
        const g = {k,b,two:level===0,lv:level||1,me:0,over:null,h:[],last:null};
        const rules = duR(g);
        g.s = rules.init(g);
        const moves = k==='wall' ? rules.steps(g.s) : rules.moves(g.s);
        const targets = k==='wall' ? 49 : k==='four' ? 7 : g.s.b.length;
        const html = duBody(g);
        assert.equal((html.match(/data-act="du-tap"/g)||[]).length, targets);
        assert(!/NaN|undefined/.test(html), k);
        const move = moves[0];
        if (k==='gonu') assert(duSVG(g,[move[1]],move[0]).includes('#ffdf52'));
        if (k==='wall') {
          duW='h0';
          const preview=duSVG(g);
          assert.equal((preview.match(/data-act="du-post"/g)||[]).length,36);
          assert(preview.includes('#168955'));
          duW=null;
        }
        g.last=move;
        g.s=rules.go(g.s,move);
        const next=duSVG(g);
        assert(next.includes(k==='gonu'?'stroke-dasharray':'#ffdb46'));
        checked++;
      }
    }
    console.log('겨루기 검사 통과',checked,'개 판·모드 조합');
  }
  checkDuels();
  assert.equal(Object.keys(ZBG).length,6);
  for(const key of Object.keys(ZBG))assert(zbgSVG(key).includes('linearGradient'));
  const sample=ZDEMO[0]();
  assert(zStage(sample,true).includes('zs-wide'));
  assert(zStage(sample,true).includes('zs-book'));
  const before=[zw,zrun];
  zw=sample;
  zrun={pages:[],els:sample.actors.map(()=>({querySelector:()=>null})),st:sample.actors.map(a=>({x:a.x,y:a.y}))};
  for(let i=0;i<106;i++){zrun.st[0].x=i;zSnapshot(zrun);zSnapshot(zrun);}
  assert(zrun.pages.length<=24);
  const strip=zStoryCuts(zrun.pages);
  assert.equal(strip.length,3);
  assert.equal(strip[0].actors[0].x,0);
  assert.equal(strip[2].actors[0].x,105);
  [zw,zrun]=before;
  console.log('이야기 무대 6종 및 그림책 장면 검사 통과');
  let count = 0;
  for (const key of games) {
    for (let level = 1; level <= (X_MAX[key] || 10); level++) {
      let screen;
      if (key === 'piece') {
        screen = miniBoard(newGame(level, Math.random, 'play').pz, [], 12);
      } else {
        Q = newQ(key, level, Math.random, 'play');
        screen = vGame();
        const z = qz();
        const cells = (screen.match(/data-act="g-cell"/g) || []).length;
        if (key === 'snake') {
          assert.equal(cells, snSlots(z).length + z.cards.length);
          assert(screen.includes('snakeBand'));
        }
        if (key === 'tang') {
          assert.equal((screen.match(/data-tg="/g) || []).length, 7 - z.give.length);
          assert(tangSVG(z, {p:z.sol}).includes('pzC'));
        }
        if (key === 'seat') {
          assert.equal(cells, z.n);
          const occupied = seatSVG(z, {a:[0], hint:1});
          assert(occupied.includes('friends/' + z.who[0] + '-3.webp'));
          assert(occupied.includes('gglow'));
        }
        if (key === 'cars') {
          assert.equal((screen.match(/data-car="/g) || []).length, Q.st.cars.length);
          assert(/data-cell[^>]*width="\.92"/.test(screen));
        }
        if (key === 'hop') assert.equal(cells, z.s * z.s);
        if (key === 'burr') assert.equal(cells, 25);
        if (key === 'pour') {
          assert.equal(cells, Q.st.b.length);
          assert.equal((screen.match(/<clipPath /g) || []).length, Q.st.b.length);
        }
        if (key === 'path') {
          assert.equal((screen.match(/data-c="/g) || []).length, z.cells.length);
          assert(screen.includes('friends/tiger-3.webp'));
        }
        if (key === 'slip') assert(screen.includes('friends/penguin-1.webp'));
        if (key === 'pipe') {
          assert.equal(cells, z.s * z.s);
          assert(pipeSVG(z, z.sol, 0).includes('gglow'));
        }
        if (key === 'beam') {
          assert.equal(cells, Object.keys(Q.st.m).length);
          assert(beamSVG(z, z.sol, z.used[0]).includes('gglow'));
        }
      }
      assert(screen.includes('<svg') && !screen.includes('NaN'), key + level);
      count++;
    }
  }
  console.log('디자인 검사 통과', games.length, '종', count, '단계');
}
vm.runInNewContext(source.slice(0, startup) + '\n(' + checkScreens + ')()', context, { timeout: 30000 });
