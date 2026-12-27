import { h, md, say, toast, plural, TAG, onLeave, fill, codeBlock } from './ui.js';
import { D, question, lesson } from './data.js';
import { S, save, today, streak, status, recordAnswer, rateCard, doneLesson, exportData, importData, resetData, dayKey, persistent } from './store.js';
import { TOPICS, UNITS, DOMAINS, topicName, N as NT } from './topics.js';
import { pick, countFor, sizeUp, nextExamQuestion, examDone, examResult, EXAMS, CUT } from './engine.js';
import { answerBox, orderBox, sortBox, exhibit, TYPE_HINT } from './quizui.js';
import { rng, newSeed, shuffle } from './rng.js';
import { widget, stream, calculator } from './widgets.js';
import { LAB, DRILLS } from './lab.js';
import { glossary as glossaryPage, linkTerms } from './glossary.js';
import { GENS } from './gen.js';

import { isApp, buzz, saveFile, setReminder, canSpeak, speak } from './native.js';
import { plain } from './parse.js';

const REPO = 'https://github.com/planter50/keyway-secplus';
const go = p => { location.hash = '#/' + p; };
const link = (p, t, cls = '') => h('a' + cls, { href: '#/' + p }, t);
const page = (title, sub, ...kids) => h('div.page', null, h('header.head', null, h('h1', { tabindex: -1 }, title), sub && h('p.lead', null, sub)), ...kids);
const dot = t => h('i.tagdot', { class: t, 'aria-hidden': 'true' });
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const dateText = ts => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const lessonsDone = () => TOPICS.filter(t => S.lessons[t.id]).length;
const deck = () => D.cards.concat(D.gcards.filter(c => S.cards[c.id]));
const dueCards = () => deck().filter(c => S.cards[c.id] && S.cards[c.id].due <= Date.now());
const daysLeft = () => { if (!S.examDate) return null; const [y, m, d] = S.examDate.split('-').map(Number); return Math.round((new Date(y, m - 1, d) - new Date(new Date().toDateString())) / 864e5); };

// ---------- home ----------
function readiness() {
  const st = TOPICS.map(t => status(t.id)), c = k => st.filter(s => s.tag === k).length;
  return { red: c('red'), yellow: c('yellow'), green: c('green'), none: c('none') };
}
// The locks. Each unit is a lock with six pins, one for each topic. Your percent correct lifts the pin.
// At 85% or more the gap between the two pins meets the shear line, as in a real lock. Six set pins turn the plug.
const LEN = [15, 22, 18, 25, 16, 20, 24, 17, 21], WIRE = (x, a, b) => { const n = 5, d = (b - a) / n; return `M${x - 5} ${a}` + Array.from({ length: n }, (_, i) => `L${x + (i % 2 ? -5 : 5)} ${(a + d * (i + 1)).toFixed(1)}`).join(''); };
export function lock(k, st, demo) {
  const [u, ids] = UNITS[k], open = st.every(x => x.tag === 'green'), pins = ids.map((id, i) => {
    const t = TOPICS.find(x => x.id === id), p = st[i].pct, x = 22 + i * 27, b = st[i].tag === 'green' ? 60 : 63 + Math.round((1 - Math.min(p || 0, 84) / 84) * 18), len = LEN[(i * 4 + k * 5) % 9], top = b - 24, lab = `${t.well}, ${t.name}${demo ? '' : `: ${TAG[st[i].tag]}${p !== null ? `, ${p}%` : ''}`}`.replace(/&/g, '&amp;');
    return `<a href="#/learn/${id}" class="pinl ${st[i].tag}${S.lessons[id] ? ' read' : ''}" data-l="${lab}" aria-label="${lab}"><rect class="hit" x="${x - 13.5}" y="0" width="27" height="120"/><rect class="bore" x="${x - 8}" y="5" width="16" height="102" rx="2"/><path class="spring" d="${WIRE(x, 8, top)}"/><rect class="driver" x="${x - 7}" y="${top}" width="14" height="23" rx="1.5"/><path class="keypin" d="M${x - 7} ${b + 1}h14v${len - 6}l-7 7l-7 -7z"/></a>`;
  }).join('');
  return `<svg viewBox="0 0 179 120" role="group" aria-label="Unit ${k + 1}, ${u.replace(/&/g, '&amp;')}${open ? ': open' : ''}"><path class="shell" d="M0 6a6 6 0 0 1 6 -6h167a6 6 0 0 1 6 6v54h-179z"/><path class="plug" d="M0 62h179v44a8 8 0 0 1 -8 8h-163a8 8 0 0 1 -8 -8z"/><path class="shear" d="M0 61h179"/>${pins}</svg>`;
}
function locks(demo) {
  const fake = i => [96, 88, 92, 91, 87, 100, 45, 80, 86, 67, 90, null, 78, 94, null, 62, 88, 30][(i * 1) % 18], msg = h('p.platemsg', { 'aria-live': 'polite' }, demo ? 'An example after a few weeks. Yours starts with every pin down. Tap a pin to open its lesson.' : 'Each lock is a unit, and each pin is a topic. Tap a pin to open its lesson.');
  const el = h('div.locks', null, UNITS.map(([u, ids], k) => { const st = ids.map((id, i) => { if (!demo) return status(id); const p = k > 5 ? null : fake(k * 6 + i); return { pct: p, tag: p === null ? 'none' : p < 65 ? 'red' : p >= 85 ? 'green' : 'yellow' }; }), open = st.every(x => x.tag === 'green'), pic = h('div.lockpic'); pic.innerHTML = lock(k, st, demo); return h('div.lock', { class: open ? 'open' : '' }, pic, h('p', null, h('b', null, k + 1), h('span', null, u), open && h('em', null, 'Open'))); }));
  for (const ev of ['mouseover', 'focusin']) el.addEventListener(ev, e => { const c = e.target.closest('.pinl'); if (c) msg.textContent = c.dataset.l; }); return h('div', null, el, msg);
}
const WAYS = () => [['learn', `${NT} lessons`, 'Short, plain, and full of things to try. They follow the new SY0-801 outline, and also cover what only SY0-701 asks.'], ['glossary', 'Glossary', `${D.terms.length} words and abbreviations in plain English. Tap a dotted word in any lesson to see what it means.`], ['practice', 'Practice questions', `${D.qs.length} written questions, and ${Object.keys(GENS).length} makers that build new ones with fresh logs and numbers.`], ['drills', 'The lab', 'Fix a firewall, search a SIEM, read email, crack a hash, and more hands-on tasks.'], ['cases', 'Investigations', `${D.calls.length} situations from the job. Decide what to do at each step.`], ['exam', 'Practice exam', '90 questions in 90 minutes, with an estimated score.'], ['cards', 'Flashcards', `${D.cards.length} cards that come back when you are about to forget them.`], ['ref', 'Reference', 'Ports, encryption, controls, agreements, formulas, playbooks and more.']];
const ways = L => h('div.others', null, L.map(([p, t, d]) => h('a.other', { href: '#/' + p }, h('b', null, t), h('span', null, d))));
function lowest() {
  const a = TOPICS.map(t => [t, status(t.id)]).filter(x => x[1].pct !== null && x[1].tag !== 'green').sort((x, y) => x[1].pct - y[1].pct).slice(0, 6);
  return h('section', null, h('h2', null, a.length ? 'Lift these pins next' : 'Your locks'), h('p.minor', null, 'Under 65% is low. A pin is set at 85% or more over at least 8 answers.'), a.length ? h('div.bars', null, a.map(([t, s]) => h('div.bar', null, link('learn/' + t.id, t.name), h('div.track', { class: s.tag }, h('i', { style: { width: s.pct + '%' } })), h('b', null, s.pct + '%')))) : h('p', null, 'Every pin that you have touched is set. Open a new one, or take a practice exam.'));
}
function nextLesson() { return TOPICS.find(t => !S.lessons[t.id]) || TOPICS.find(t => status(t.id).tag === 'red') || null; }

export function home() {
  const t = today(), nl = nextLesson(), due = dueCards().length, fresh = !S.sizeup && !Object.keys(S.topics).length, r = readiness(), d = daysLeft();
  const task = (done, title, text, href, cta) => h('li.task', { class: done ? 'done' : '' }, h('i.tick', { 'aria-hidden': 'true' }), h('div', null, h('h3', null, title), h('p', null, text)), h('a.btn' + (done ? '.quiet' : ''), { href }, cta));
  return h('div.home', null,
    h('section.hero', null, h('div.herotext', null, h('h1', { tabindex: -1 }, S.name && !fresh ? `Next pin, ${S.name}.` : 'Set the pins. Turn the lock.'), h('p.lead', null, 'A free study guide for CompTIA Security+. It is built for the new SY0-801 exam and works for SY0-701 too. Each topic is a pin, and each right answer lifts it.'),
      h('div.row', null, S.session && link('quiz', 'Resume your quiz', '.btn.big'), S.exam && link('exam', 'Resume your exam', '.btn.big'), fresh ? h('button.btn.big', { type: 'button', onclick: startSizeUp }, 'Take the first check-up') : !S.session && !S.exam && h('button.btn.big', { type: 'button', onclick: () => startQuiz({ count: 20 }, 'Practice') }, 'Practice 20 questions'), link(nl ? 'learn/' + nl.id : 'learn', S.lessons[TOPICS[0].id] ? 'Continue lessons' : 'Start with lesson 1.1', '.btn.big.quiet')),
      fresh ? h('p.minor', null, `The first check-up asks one question from each of the ${NT} topics, so you know where to start. It takes about 30 minutes. Guessing is fine.`) : h('dl.facts', null, [['Lessons read', `${lessonsDone()} of ${NT}`], ['Streak', plural(streak(), 'day')], ['Exam', d === null ? link('plan', 'Set a date') : d < 0 ? 'Date passed' : d === 0 ? 'Today' : 'In ' + plural(d, 'day')]].map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b))))),
      h('div.herofig', null, locks(fresh), !fresh && h('div.legend', null, ['green', 'yellow', 'red', 'none'].map(k => h('a', { class: k, href: '#/practice?tag=' + k }, h('b', null, r[k]), TAG[k]))))),
    !persistent() && h('p.note.warn', null, 'Your browser is blocking storage, so progress will not be saved. Private windows often do this.'),
    h('section', null, h('h2', null, 'Today'), h('ul.tasks', null,
      nl ? task(t.lessons > 0, t.lessons ? 'Lesson finished' : `Lesson ${TOPICS.find(x => x.id === nl.id).well}: ${nl.name}`, t.lessons ? `Next up: ${nl.name}` : plain(lesson(nl.id).intro), '#/learn/' + nl.id, t.lessons ? 'Do another' : 'Open lesson') : task(true, `All ${NT} lessons finished`, 'Go back to any topic that is low.', '#/learn', 'See lessons'),
      task(t.q >= S.goal, `Questions: ${t.q} of ${S.goal}`, t.q ? `${pct(t.ok, t.q)}% correct today` : 'Picked from your weak spots, missed questions and new ones', '#/practice', t.q >= S.goal ? 'Keep going' : 'Practice'),
      task(t.cards >= 15, due ? `Flashcards: ${due} due` : 'Flashcards', t.cards ? `${plural(t.cards, 'card')} reviewed today` : 'A few minutes a day keeps ports and short forms in your head', '#/cards', 'Review cards'))),
    !fresh && lowest(), h('section', null, h('h2', null, 'What is inside'), ways(WAYS())));
}

// ---------- learn ----------
export function learn() {
  return page('Lessons', 'Work through these in order if you are new. Each one takes 10 to 20 minutes.', UNITS.map(([u, ids], k) => h('section.unit', null, h('h2', null, h('b.rowtag', null, k + 1), u), h('ol.lessons', { role: 'list' }, ids.map(id => { const l = lesson(id), s = status(id); return h('li', { 'data-n': TOPICS.find(t => t.id === id).well }, h('a', { href: '#/learn/' + id }, h('span.lt', null, l.title), md('span', l.intro, { class: 'ld' })), h('span.lmeta', null, S.lessons[id] ? h('span.donebadge', null, 'Read') : null, s.pct !== null && h('span', null, dot(s.tag), `${s.pct}%`))); })))), h('p', null, link('ref/start', 'New to security? Start with a ten-minute warm-up.'), h('br'), link('ref/which', 'SY0-801 or SY0-701? See which exam to take.')));
}

function block(b, ctx) {
  switch (b.t) {
    case 'p': return md('p', b.text);
    case 'ul': return h('ul', null, b.items.map(i => md('li', i)));
    case 'ol': return h('ol', null, b.items.map(i => md('li', i)));
    case 'tip': return h('aside.note.tip', null, h('strong', null, 'On the exam'), md('p', b.text));
    case 'warn': return h('aside.note.warn', null, h('strong', null, 'Watch out'), md('p', b.text));
    case 'bridge': return S.bridge ? h('aside.note.bridge', null, h('strong', null, 'On the job'), md('p', b.text)) : null;
    case 'fresh': return h('aside.note.fresh', null, h('strong', null, 'New in SY0-801'), md('p', b.text), S.ver === '701' && h('p.minor', null, 'You can skip this for SY0-701.'));
    case 'older': return S.ver === '801' ? null : h('aside.note.older', null, h('strong', null, 'Only on SY0-701'), md('p', b.text));
    case 'table': return h('div.tablewrap', { tabindex: 0, role: 'region', 'aria-label': 'Table' }, h('table', null, b.head && h('thead', null, h('tr', null, b.head.map(c => md('th', c, { scope: 'col' })))), h('tbody', null, b.rows.map(r => h('tr', null, r.map((c, i) => i ? md('td', c) : md('th', c, { scope: 'row' })))))));
    case 'code': return codeBlock(b.text, b.title);
    case 'cards': return h('div.reveals', null, b.items.map(([a, t]) => { const back = md('div', t, { class: 'rb', hidden: true }); const bt = h('button.rf', { type: 'button', 'aria-expanded': 'false', onclick: () => { const o = back.hidden; back.hidden = !o; bt.setAttribute('aria-expanded', String(o)); } }, md('span', a)); return h('div.reveal', null, bt, back); }), h('button.btn.quiet.small', { type: 'button', onclick: e => { const w = e.currentTarget.parentElement, open = [...w.querySelectorAll('.rb')].some(x => x.hidden); w.querySelectorAll('.reveal').forEach(r => { r.lastChild.hidden = !open; r.firstChild.setAttribute('aria-expanded', String(open)); }); e.currentTarget.textContent = open ? 'Hide all' : 'Show all'; } }, 'Show all'));
    case 'check': case 'order': case 'sort': return tryIt(b, ctx);
    case 'widget': return widget(b.name);
    case 'glossary': return h('dl.gloss', null, b.items.map(([a, t]) => h('div', { 'data-s': (a + ' ' + t).toLowerCase() }, h('dt', null, a), md('dd', t))));
    case 'links': return h('ul.links', null, b.items.map(([a, u, t]) => h('li', null, h('a', { href: u, target: '_blank', rel: 'noopener' }, a), h('span', null, t))));
    case 'drug': return h('details.drug', { 'data-s': b.name.toLowerCase() }, h('summary', null, b.name, h('span', null, b.rows[0][1])), h('dl', null, b.rows.slice(1).map(([k, v]) => h('div', { class: k === 'Avoid' ? 'avoid' : k === 'Dose' ? 'dose' : '' }, h('dt', null, k), md('dd', v)))));
    case 'checklist': return checklist(b);
  }
}
function tryIt(b, ctx) {
  const fb = h('div.fb', { 'aria-live': 'polite' }), bt = h('button.btn', { type: 'button', disabled: true }, 'Check'); const on = ok => bt.disabled = !ok;
  const make = () => b.t === 'order' ? orderBox(b.items, rng(newSeed()), on) : b.t === 'sort' ? sortBox(b.cats, b.items, rng(newSeed()), on) : answerBox({ type: 'mc', opts: b.opts }, on);
  let a = make(), done = false; const slot = h('div', null, a.el);
  bt.onclick = () => { if (done) { a = make(); fill(slot, a.el); fill(fb, ); fb.className = 'fb'; done = false; bt.textContent = 'Check'; bt.disabled = true; return; } done = true; const ok = a.ok(); a.reveal(); buzz(ok ? 'good' : 'bad'); fb.className = 'fb ' + (ok ? 'good' : 'bad'); fill(fb, h('strong', null, ok ? 'Correct. ' : 'Not quite. '), md('span', b.why)); bt.textContent = 'Try again'; ctx?.done?.(ok); };
  return h('section.tryit', { class: 'try-' + b.t }, md('p', b.t === 'check' ? b.stem : b.title, { class: 'stem' }), b.t === 'order' && h('p.minor', null, 'Tap the steps in the right order.'), b.t === 'sort' && h('p.minor', null, 'Drag each item, or tap an item and then a category.'), exhibit(b), slot, fb, h('div.row', null, bt));
}
function checklist(b) {
  const box = h('div.checklist'), n = h('span.minor'); const got = new Set(); const up = () => n.textContent = `${got.size} of ${b.items.length}`; up(); let hide = false;
  const list = h('ol', null, b.items.map((it, i) => h('li', { class: it.crit ? 'crit' : '' }, h('label.check', null, h('input', { type: 'checkbox', onchange: e => { e.target.checked ? got.add(i) : got.delete(i); e.target.closest('li').classList.toggle('on', e.target.checked); up(); } }), md('span', it.text)))));
  box.append(h('div.row', null, n, h('button.btn.quiet.small', { type: 'button', onclick: e => { hide = !hide; list.classList.toggle('recall', hide); e.currentTarget.textContent = hide ? 'Show steps' : 'Hide steps and recall'; } }, 'Hide steps and recall'), h('button.btn.quiet.small', { type: 'button', onclick: () => { got.clear(); list.querySelectorAll('input').forEach(x => x.checked = false); list.querySelectorAll('li').forEach(x => x.classList.remove('on')); up(); } }, 'Start over')), list);
  return h('details.skill', null, h('summary', null, b.title, h('span', null, plural(b.items.length, 'step'))), box);
}

export function lessonView(id) {
  const l = lesson(id); if (!l) return page('Lesson not found', null, h('p', null, link('learn', 'See all lessons')));
  const i = TOPICS.findIndex(t => t.id === id), nx = TOPICS[i + 1], pv = TOPICS[i - 1]; const s = status(id);
  const secs = l.sections.map((x, k) => h('section.sec', { id: 's' + k }, x.title && md('h2', x.title), x.blocks.map(b => block(b, {}))));
  let stop = null; const listen = canSpeak ? h('button.btn.quiet.small', { type: 'button', onclick: () => { if (stop) { stop(); stop = null; listen.textContent = 'Listen'; return; } const parts = l.sections.flatMap(x => [x.title, ...x.blocks.flatMap(b => b.t === 'p' || b.t === 'tip' || b.t === 'warn' ? [b.text] : b.t === 'ul' || b.t === 'ol' ? b.items : b.t === 'cards' ? b.items.map(c => c[0] + '. ' + c[1]) : [])]).filter(Boolean).map(plain); listen.textContent = 'Stop'; stop = speak(parts, () => { stop = null; listen.textContent = 'Listen'; }); } }, 'Listen') : null;
  onLeave(() => stop?.());
  const toc = h('nav.toc', { 'aria-label': 'In this lesson' }, h('h2', null, 'In this lesson'), h('ol', null, l.sections.map((x, k) => h('li', null, h('a', { href: '#s' + k, onclick: e => { e.preventDefault(); document.getElementById('s' + k).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }, plain(x.title))))));
  const mark = h('button.btn.big', { type: 'button', onclick: () => { doneLesson(id); toast('Lesson marked as read'); startQuiz({ topics: [id], count: 10 }, topicName(id)); } }, S.lessons[id] ? 'Take a 10-question quiz' : 'Finish and take a 10-question quiz');
  return h('div.page.lesson', null, h('header.head', null, h('p.crumb', null, link('learn', 'Lessons'), h('span', null, `Lesson ${TOPICS[i].well}, ${TOPICS[i].unit}`)), h('h1', { tabindex: -1 }, l.title), md('p', l.intro, { class: 'lead' }), h('div.row', null, s.pct !== null && h('span.stat', null, dot(s.tag), `${TAG[s.tag]}, ${s.pct}% on ${plural(s.n, 'recent answer')}`), listen)),
    h('div.lessonbody', null, h('article', null, linkTerms(h('div', null, secs)), h('div.finish', null, h('h2', null, 'Lock it in'), h('p', null, 'Quiz yourself now, while it is fresh. Missed questions will come back in later practice.'), h('div.row', null, mark, link('cards?topic=' + id, 'Flashcards for this topic', '.btn.big.quiet'))), h('nav.prevnext', null, pv ? link('learn/' + pv.id, 'Previous: ' + pv.name) : h('span'), nx ? link('learn/' + nx.id, 'Next: ' + nx.name) : link('exam', 'Next: practice exam'))), toc));
}

// ---------- practice ----------
const MODES = [['smart', 'Smart mix', 'Weak spots, missed, due and newly made questions'], ['missed', 'Missed', 'Only questions you got wrong last time'], ['new', 'New', 'Only questions you have not seen'], ['flagged', 'Flagged', 'Only questions you flagged']];
export function practice(q) {
  const tag = q.get('tag'); let topics = new Set(tag ? TOPICS.filter(t => status(t.id).tag === tag).map(t => t.id) : q.get('topic') ? [q.get('topic')] : []), mode = 'smart', count = 20, dom = null, diff = null, types = null;
  const info = h('p.minor', { 'aria-live': 'polite' }), startB = h('button.btn.big', { type: 'button', onclick: () => startQuiz({ topics: topics.size ? [...topics] : null, mode, count, dom, diff, types }, 'Practice') }, 'Start');
  const opts = () => ({ topics: topics.size ? [...topics] : null, dom, diff, types });
  const up = () => { const c = countFor(opts()), n = { smart: c.all, missed: c.missed, new: c.fresh, flagged: c.flagged }[mode]; startB.disabled = !n; info.textContent = n ? `${plural(n, 'written question')} match.${mode === 'smart' && (!types || types.includes('mc')) ? ' Newly made questions are mixed in, so no two sets are the same.' : ''}` : 'Nothing matches. Change the filters or choose Smart mix.'; };
  const seg = (label, items, cur, set) => { const g = h('div.seg', { role: 'group', 'aria-label': label }, items.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: e => { set(v); [...g.children].forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); up(); } }, t))); return h('div.field', null, h('p.flabel', null, label), g); };
  const modes = h('div.modes', { role: 'radiogroup', 'aria-label': 'Which questions' }, MODES.map(([v, t, d]) => h('button.mode', { type: 'button', role: 'radio', 'aria-checked': String(v === mode), onclick: e => { mode = v; [...modes.children].forEach(x => x.setAttribute('aria-checked', String(x === e.currentTarget))); up(); } }, h('b', null, t), h('span', null, d))));
  const boxes = h('div.topicpick', null, UNITS.map(([u, ids]) => h('fieldset', null, h('legend', null, u), ids.map(id => h('label.check', null, h('input', { type: 'checkbox', checked: topics.has(id), onchange: e => { e.target.checked ? topics.add(id) : topics.delete(id); sum.textContent = lab(); up(); } }), dot(status(id).tag), topicName(id))))));
  const lab = () => topics.size ? `Topics: ${topics.size} chosen` : `Topics: all ${NT}`, sum = h('summary', null, lab());
  up();
  return page('Practice', 'Every set is built for you when you press Start. Answers and explanations appear right away.',
    h('section.setup', null, modes, h('div.fieldrow', null, seg('Length', [[10, '10'], [20, '20'], [40, '40'], [60, '60']], 20, v => count = v), seg('Difficulty', [[null, 'Any'], [1, 'Recall'], [2, 'Interpret'], [3, 'Problem-solving']], null, v => diff = v), seg('Question type', [['all', 'All'], ['mc', 'Multiple choice'], ['tei', 'Multiple response, order and sort']], 'all', v => types = v === 'mc' ? ['mc'] : v === 'tei' ? ['mr', 'bl', 'dd', 'ot'] : null)), seg('Exam area', [[null, 'All'], ...Object.entries(DOMAINS).map(([k, d]) => [k, d.name])], null, v => dom = v),
      h('details.topics', { open: topics.size > 0 }, sum, h('div.row', null, h('button.btn.quiet.small', { type: 'button', onclick: () => { topics.clear(); boxes.querySelectorAll('input').forEach(x => x.checked = false); sum.textContent = lab(); up(); } }, 'Clear'), h('button.btn.quiet.small', { type: 'button', onclick: () => { topics = new Set(TOPICS.filter(t => ['red', 'none'].includes(status(t.id).tag)).map(t => t.id)); boxes.querySelectorAll('input').forEach((x, i) => x.checked = topics.has(TOPICS[i].id)); sum.textContent = lab(); up(); } }, 'Choose topics that need work')), boxes)),
    h('div.gobar', null, startB, info),
    h('section', null, h('h2', null, 'Other ways to practice'), ways(WAYS().filter(w => !['learn', 'practice', 'ref'].includes(w[0])))));
}
export function startQuiz(o, title) { const qs = pick(o); if (!qs.length) { toast('No questions match those choices'); return; } S.session = { title, ids: qs.map(q => q.id), seeds: qs.map(() => newSeed()), res: [], opt: o }; save(); if (location.hash === '#/quiz') dispatchEvent(new HashChangeEvent('hashchange')); else go('quiz'); }
export function startSet(ids, title, count) { if (!ids.length) return; S.session = { title, ids, seeds: ids.map(() => newSeed()), res: [], opt: { count: 10 } }; save(); go('quiz'); }
export const glossary = q => glossaryPage(q, startSet);
export function startSizeUp() { const qs = shuffle(sizeUp()); S.session = { title: 'First check-up', ids: qs.map(q => q.id), seeds: qs.map(() => newSeed()), res: [], sizeup: true }; save(); go('quiz'); }

function reportLink(q) { return h('a.minor', { target: '_blank', rel: 'noopener', href: `${REPO}/issues/new?title=${encodeURIComponent('Question problem: ' + q.stem.slice(0, 60))}&body=${encodeURIComponent(`Question: ${q.stem}\nID: ${q.id}\n\nWhat is wrong?\n`)}` }, 'Report a problem'); }

let calcOpen = false;
function calcToggle() { const box = h('div.calcbox', { hidden: !calcOpen }, calculator()), b = h('button.btn.quiet.small', { type: 'button', 'aria-expanded': String(calcOpen), onclick: () => { calcOpen = !calcOpen; box.hidden = !calcOpen; b.setAttribute('aria-expanded', String(calcOpen)); } }, 'Calculator'); return { b, box }; }

export function quiz() {
  const s = S.session; if (!s) return page('No quiz in progress', null, link('practice', 'Set up a quiz', '.btn'));
  const root = h('div.page.quiz'); const n = s.ids.length;
  const draw = () => {
    const i = s.res.length; if (i >= n) return finish();
    const q = question(s.ids[i]); if (!q) { s.res.push(null); return draw(); }
    const bt = h('button.btn.big', { type: 'button', disabled: true, onclick: () => submit() }, 'Check answer'), a = answerBox(q, ok => bt.disabled = !ok, s.seeds[i]), fb = h('div.fb', { 'aria-live': 'polite' }); let done = false;
    const submit = () => { if (done) { draw(); return; } done = true; const ok = a.ok(); a.reveal(); s.res.push(ok ? 1 : 0); recordAnswer(q, ok); buzz(ok ? 'good' : 'bad'); fb.className = 'fb ' + (ok ? 'good' : 'bad'); fill(fb, h('p', null, h('strong', null, ok ? 'Correct. ' : 'Not quite. '), q.why), h('p.fbmeta', null, h('span', null, DOMAINS[q.dom].name), q.gen === 'vocab' ? link('glossary', 'Glossary') : link('learn/' + q.topic, 'Lesson: ' + topicName(q.topic)), reportLink(q))); bt.textContent = s.res.length >= n ? 'See results' : 'Next question'; prog(); fb.scrollIntoView({ block: 'nearest' }); };
    const flag = q.gen ? null : h('button.btn.quiet.small', { type: 'button', 'aria-pressed': String(!!S.flags[q.id]), onclick: e => { S.flags[q.id] ? delete S.flags[q.id] : S.flags[q.id] = 1; save(); e.currentTarget.setAttribute('aria-pressed', String(!!S.flags[q.id])); e.currentTarget.textContent = S.flags[q.id] ? 'Flagged' : 'Flag'; } }, S.flags[q.id] ? 'Flagged' : 'Flag');
    const calc = calcToggle(); const bar = h('div.qbar', { role: 'img' }); const prog = () => { bar.setAttribute('aria-label', `${s.res.length} of ${n} answered`); fill(bar, ...s.ids.map((_, k) => h('i', { class: s.res[k] === 1 ? 'good' : s.res[k] === 0 ? 'bad' : k === s.res.length ? 'cur' : '' }))); }; prog();
    fill(root, h('div.qhead', null, h('p', null, h('strong', null, s.title), ` question ${i + 1} of ${n}`), h('div.row', null, calc.b, flag, h('button.btn.quiet.small', { type: 'button', onclick: () => { if (s.res.length) { s.ids.length = s.res.length; finish(); } else { S.session = null; save(); go('practice'); } } }, 'End quiz'))), bar, calc.box, h('h1.stem', { tabindex: -1 }, q.stem), exhibit(q), q.type !== 'mc' && h('p.minor', null, TYPE_HINT[q.type]), a.el, fb, h('div.gobar', null, bt));
    root._key = e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = +e.key; if (a.tap && k >= 1 && k <= 6 && !done) { a.tap(k - 1); e.preventDefault(); } else if (e.key === 'Enter' && !bt.disabled && !/BUTTON|A|INPUT/.test(document.activeElement.tagName)) { submit(); e.preventDefault(); } };
    if (i) { root.querySelector('h1').focus({ preventScroll: true }); scrollTo({ top: 0 }); }
  };
  const finish = () => {
    const ids = s.ids, res = s.res, ok = res.filter(Boolean).length, tot = res.filter(x => x !== null).length, wrong = ids.map((id, k) => [question(id), res[k]]).filter(x => x[0] && x[1] === 0); if (s.sizeup) S.sizeup = Date.now(); S.session = null; save(); root._key = null;
    const by = {}; ids.forEach((id, k) => { const q = question(id); if (!q || res[k] == null) return; const b = by[q.topic] ||= [0, 0]; b[0]++; b[1] += res[k]; });
    fill(root, h('header.head', null, h('h1', { tabindex: -1 }, s.sizeup ? 'Check-up complete' : `${ok} of ${tot} correct`), h('p.lead', null, s.sizeup ? `You got ${ok} of ${tot}. Your locks have their first readings. One question is only a rough reading, so it will change as you practice.` : pct(ok, tot) >= 85 ? 'Strong set. Move on, or raise the difficulty.' : pct(ok, tot) >= 65 ? 'Decent. Read the explanations below, then run another set.' : 'This is what practice is for. Read the lesson for the topics below, then try again.')),
      h('div.row', null, s.sizeup ? link('', 'See your locks', '.btn.big') : h('button.btn.big', { type: 'button', onclick: () => startQuiz(s.opt || {}, s.title) }, 'Another set'), wrong.length > 0 && !s.sizeup && h('button.btn.big.quiet', { type: 'button', onclick: () => { S.session = { title: 'Retry', ids: wrong.map(w => w[0].id), seeds: wrong.map(() => newSeed()), res: [], opt: s.opt }; save(); dispatchEvent(new HashChangeEvent('hashchange')); } }, 'Retry the ones you missed')),
      h('section', null, h('h2', null, 'By topic'), h('div.bars', null, Object.entries(by).sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0]).slice(0, 12).map(([t, [c, r]]) => h('div.bar', null, link('learn/' + t, topicName(t)), h('div.track', null, h('i', { style: { width: pct(r, c) + '%' } })), h('b', null, `${r} of ${c}`))))), wrong.length > 0 && h('section', null, h('h2', null, 'Review what you missed'), wrong.map(([q]) => reviewItem(q))));
    root.querySelector('h1').focus({ preventScroll: true }); scrollTo({ top: 0 });
  };
  draw(); return root;
}
function reviewItem(q) {
  const ans = q.type === 'mc' || q.type === 'mr' ? h('ul', null, q.opts.filter(o => o.ok).map(o => h('li', null, o.text))) : q.type === 'bl' ? h('ol', null, q.order.map(o => h('li', null, o))) : h('ul', null, q.cats.map((c, k) => h('li', null, h('strong', null, c + ': '), q.items.filter(i => i.cat === k).map(i => i.text).join('; '))));
  return h('details.review', null, h('summary', null, q.stem), exhibit(q), ans, h('p', null, q.why), link('learn/' + q.topic, 'Lesson: ' + topicName(q.topic)));
}

// ---------- flashcards ----------
export function cards(q) {
  const gl = q.get('set') === 'glossary', topic = q.get('topic'), chosen = new Set(S.gset); let pool = gl ? D.gcards.filter(c => chosen.has(c.id)) : topic ? D.cards.filter(c => c.topic === topic) : deck(); if (gl && !pool.length) pool = D.gcards;
  const now = Date.now(), seen = pool.filter(c => S.cards[c.id]), due = seen.filter(c => S.cards[c.id].due <= now), fresh = pool.filter(c => !S.cards[c.id]);
  const order = topic || gl ? shuffle(fresh) : shuffle(fresh.filter(c => S.lessons[c.topic])).concat(shuffle(fresh.filter(c => !S.lessons[c.topic])));
  let queue = shuffle(due).slice(0, 40).concat(order.slice(0, Math.max(8, 20 - due.length))); if (!queue.length) queue = shuffle(pool).slice(0, 20); const total = queue.length; let doneN = 0;
  const root = h('div.page.cards'), sel = h('select', { 'aria-label': 'Topic', onchange: e => go(e.target.value === '*' ? 'glossary' : e.target.value ? 'cards?topic=' + e.target.value : 'cards') }, h('option', { value: '' }, 'All topics'), h('option', { value: '*', selected: gl }, 'Glossary'), TOPICS.map(t => h('option', { value: t.id, selected: t.id === topic }, t.name)));
  const draw = () => {
    const c = queue[0]; const head = h('header.head', null, h('h1', { tabindex: -1 }, 'Flashcards'), h('div.row', null, sel, h('span.minor', null, `${due.length} due, ${fresh.length} new, ${seen.length} learned`)));
    if (!c) { fill(root, head, h('div.empty-state', null, h('h2', null, 'Done for now'), h('p', null, `You reviewed ${plural(doneN, 'card')}. They will come back when you are about to forget them.`), h('div.row', null, h('button.btn', { type: 'button', onclick: () => dispatchEvent(new HashChangeEvent('hashchange')) }, 'More cards'), gl ? link('glossary', 'Back to the glossary', '.btn.quiet') : link('practice', 'Practice questions', '.btn.quiet')))); root._key = null; return; }
    let flipped = false; const card = h('button.flash', { type: 'button', 'aria-live': 'polite', onclick: () => flip() }, h('span.ftopic', null, c.term ? c.term.cat : topicName(c.topic)), h('span.fface', null, c.front), h('span.fhint', null, 'Tap to see the answer'));
    const rate = h('div.rate-row', { hidden: true }, [[0, 'Again', 'Missed it'], [1, 'Hard', 'Got it slowly'], [2, 'Good', 'Knew it']].map(([g, t, d], i) => h('button.btn', { type: 'button', class: ['bad', 'mid', 'ok'][i], onclick: () => grade(g) }, t, h('small', null, d))));
    const flip = () => { flipped = !flipped; card.classList.toggle('flipped', flipped); card.children[1].replaceWith(flipped ? md('span', c.back, { class: 'fface' }) : h('span.fface', null, c.front)); card.children[2].textContent = flipped ? c.front : 'Tap to see the answer'; if (flipped) rate.hidden = false; };
    const grade = g => { rateCard(c.id, g); queue.shift(); if (g === 0) queue.splice(Math.min(4, queue.length), 0, c); else doneN++; draw(); root.querySelector('.flash')?.focus({ preventScroll: true }); };
    fill(root, head, h('div.cprog', { role: 'img', 'aria-label': `${doneN} of ${total} finished` }, h('i', { style: { width: pct(doneN, total) + '%' } })), card, rate, h('p.minor.keys', null, 'Keys: space to flip, 1 to 3 to rate.'));
    root._key = e => { if (e.target.tagName === 'SELECT') return; if (e.key === ' ' && document.activeElement !== card) { e.preventDefault(); flip(); } else if (!rate.hidden && ['1', '2', '3'].includes(e.key)) grade(+e.key - 1); };
  };
  draw(); return root;
}

// ---------- cases ----------
export function cases() {
  const L = { easy: 'Good first cases', medium: 'More to weigh up', hard: 'Think several steps ahead' };
  return page('Investigations', `${D.calls.length} cases. Read the evidence, choose what to do, and see why it helps or not.`, ['easy', 'medium', 'hard'].map(k => h('section', null, h('h2', null, L[k]), h('ul.calls', null, D.calls.filter(c => c.level === k).map(c => h('li', null, h('a', { href: '#/cases/' + c.id }, h('b', null, c.title), h('span', null, c.dispatch), S.calls[c.id] !== undefined && h('em', null, `Best ${S.calls[c.id]}%`))))))));
}
export function caseView(id) {
  const c = D.calls.find(x => x.id === id); if (!c) return page('Case not found', null, link('cases', 'See all cases'));
  const root = h('div.page.call'); let k = -1, pts = 0, max = c.steps.length * 2, cond = 100; const log = h('ol.log', { 'aria-label': 'What you did' });
  const meter = () => h('div.cond', { role: 'img', 'aria-label': `How well the damage is contained: ${cond} percent` }, h('span', null, 'Damage kept under control'), h('div.track', { class: cond > 66 ? 'green' : cond > 33 ? 'yellow' : 'red' }, h('i', { style: { width: cond + '%' } })));
  const step = () => {
    const s = c.steps[k]; if (!s) return finish(); let first = true; const fb = h('div.fb', { 'aria-live': 'polite' }), nx = h('button.btn.big', { type: 'button', hidden: true, onclick: () => { k++; step(); } }, k + 1 < c.steps.length ? 'Continue' : 'Close the case'), m = h('div', null, meter());
    const bts = shuffle(s.opts).map(o => { const b = h('button.choice', { type: 'button', onclick: () => {
      buzz(o.k === 'best' ? 'good' : o.k === 'ok' ? 'light' : 'bad');
      if (o.k === 'best') { if (first) pts += 2; else pts += .5; bts.forEach(x => x.disabled = true); b.classList.add('good'); fb.className = 'fb good'; fill(fb, h('strong', null, 'Right. '), o.fb); nx.hidden = false; nx.focus({ preventScroll: true }); log.append(h('li', null, o.text)); nx.scrollIntoView({ block: 'nearest' }); }
      else { b.disabled = true; b.classList.add(o.k === 'ok' ? 'mid' : 'bad'); if (o.k === 'bad') { cond = Math.max(5, cond - 16); first = false; } else { if (first) pts += .5; first = false; } fill(m, meter()); fb.className = 'fb ' + (o.k === 'ok' ? 'mid' : 'bad'); fill(fb, h('strong', null, o.k === 'ok' ? 'Reasonable, but there is something better. ' : 'That does not help. '), o.fb); }
    } }, h('span.txt', null, o.text)); return b; });
    fill(root, h('p.crumb', null, link('cases', 'All cases'), h('span', null, `${c.title}, step ${k + 1} of ${c.steps.length}`)), h('dl.monitor', { 'aria-label': 'Key findings' }, s.vitals.map(([a, v]) => h('div', { class: a.length > 5 || v.length > 12 ? 'wide' : '' }, h('dt', null, a), h('dd', null, v)))), m, h('h1.stem', { tabindex: -1 }, s.text), exhibit(s), h('div.choices', null, bts), fb, h('div.gobar', null, nx), log.children.length ? h('details.logbox', null, h('summary', null, 'What you have done'), log) : null);
    root.querySelector('h1').focus({ preventScroll: true }); scrollTo({ top: 0 });
  };
  const finish = () => { const sc = Math.min(100, Math.round(100 * pts / max)); S.calls[id] = Math.max(S.calls[id] || 0, sc); save(); const i = D.calls.indexOf(c), n = D.calls[i + 1];
    fill(root, h('header.head', null, h('h1', { tabindex: -1 }, `Case closed: ${sc}%`), h('p.lead', null, c.end)), h('section', null, h('h2', null, 'What you did'), log), h('div.row', null, n && link('cases/' + n.id, 'Next case: ' + n.title, '.btn.big'), h('button.btn.big.quiet', { type: 'button', onclick: () => dispatchEvent(new HashChangeEvent('hashchange')) }, 'Do it again'), link('learn/' + c.topic, 'Lesson: ' + topicName(c.topic), '.btn.big.quiet'))); root.querySelector('h1').focus({ preventScroll: true }); scrollTo({ top: 0 }); };
  fill(root, h('p.crumb', null, link('cases', 'All cases')), h('div.dispatch', null, h('h1', { tabindex: -1 }, c.title), h('p', null, c.dispatch), h('button.btn.big', { type: 'button', onclick: () => { k = 0; step(); } }, 'Open the case')));
  return root;
}

// ---------- drills ----------
export function drills(id) {
  const A = DRILLS; if (id && A[id]) { const el = A[id][2](), t = el.querySelector?.(':scope > h4'); if (t) t.remove(); return page(A[id][0], A[id][1], h('p.crumb', null, link('drills', 'The lab')), el); }
  if (id && GENS[id]) return page(GENS[id].name, 'A new question every time. Keep your streak alive.', h('p.crumb', null, link('drills', 'The lab'), link('learn/' + GENS[id].topic, 'Lesson: ' + topicName(GENS[id].topic))), stream([id], GENS[id].name, { full: true }));
  return page('The lab', 'Hands-on practice for the performance-based questions. Nothing here can break, so try things.', LAB.map(([t, d, L]) => h('section', null, h('h2', null, t), h('p.minor', null, d), h('div.others', null, Object.entries(L).map(([k, [n, x]]) => h('a.other', { href: '#/drills/' + k }, h('b', null, n), h('span', null, x)))))), h('section', null, h('h2', null, 'Endless questions'), h('p.minor', null, 'Each of these makes a new question every time, with new logs and numbers.'), h('ul.genlist', null, Object.entries(GENS).map(([k, g]) => h('li', null, h('a', { href: '#/drills/' + k }, g.name), h('span.minor', null, topicName(g.topic)), h('b', null, S.drills[k] ? `Best ${S.drills[k]}` : ''))))));
}

// ---------- exam ----------
export function exam() {
  if (S.exam) return runExam();
  const hist = [...S.exams].reverse();
  const start = kind => { S.exam = { kind, start: Date.now(), items: [], cur: null }; save(); dispatchEvent(new HashChangeEvent('hashchange')); };
  return page('Practice exam', 'The same length, clock and mix of areas as the real exam, with flags and a review at the end. One minute for each question, so keep moving.', h('div.examopts', null, h('div', null, h('h2', null, 'Full exam'), h('p', null, '90 questions in 90 minutes, the most that the real exam can have.'), h('button.btn.big', { type: 'button', onclick: () => start('full') }, 'Start the full exam')), h('div', null, h('h2', null, 'Short exam'), h('p', null, '45 questions in 45 minutes, with the same mix of areas. Good for a weekly check.'), h('button.btn.big.quiet', { type: 'button', onclick: () => start('half') }, 'Start the short exam'))),
    h('aside.note.tip', null, h('strong', null, 'What the score means'), h('p', null, 'The real exam is scored from 100 to 900, and 750 passes. This site estimates a score on the same scale with its own questions. CompTIA does not publish how many right answers that takes, so this cannot promise a pass. Here, 750 means about 73% right on medium questions. Aim for 780 or more on two full exams before your test date.')), h('p', null, `This exam follows the mix of ${S.ver === '701' ? 'SY0-701' : 'SY0-801'}. `, link('progress', 'Change the version'), h('br'), link('ref/exam', 'How the real Security+ exam works')),
    hist.length > 0 && h('section', null, h('h2', null, 'Past exams'), h('div.tablewrap', null, h('table', null, h('thead', null, h('tr', null, ['Date', 'Type', 'Questions', 'Correct', 'Estimated score'].map(t => h('th', { scope: 'col' }, t)))), h('tbody', null, hist.slice(0, 15).map(e => h('tr', null, h('th', { scope: 'row' }, dateText(e.ts)), h('td', null, e.kind === 'full' ? 'Full' : 'Short'), h('td', null, e.n), h('td', null, pct(e.right, e.n) + '%'), h('td', null, e.enough ? `${e.score} (${e.pass ? 'above' : 'below'} 750)` : 'Ended early'))))))));
}
function runExam() {
  const ex = S.exam, cfg = EXAMS[ex.kind], root = h('div.page.quiz.exam'), clock = h('span.clock', { role: 'timer' }); let tick;
  const left = () => cfg.mins * 60 - Math.floor((Date.now() - ex.start) / 1000);
  const upd = () => { const l = left(); if (l <= 0) { clearInterval(tick); return finish(true); } const p = n => String(n).padStart(2, '0'); clock.textContent = l >= 3600 ? `${Math.floor(l / 3600)}:${p(Math.floor(l % 3600 / 60))}:${p(l % 60)}` : `${Math.floor(l / 60)}:${p(l % 60)}`; clock.classList.toggle('low', l < 600); };
  const keys = (a, bt, submit) => e => { if (e.metaKey || e.ctrlKey || e.altKey || /INPUT/.test(e.target.tagName)) return; const k = +e.key; if (a.tap && k >= 1 && k <= 6 && !e.target.closest?.('.calc')) { a.tap(k - 1); e.preventDefault(); } else if (e.key === 'Enter' && !bt.disabled && !/BUTTON|A|INPUT/.test(document.activeElement.tagName)) { submit(); e.preventDefault(); } };
  const top = () => { root.querySelector('h1').focus({ preventScroll: true }); scrollTo({ top: 0 }); };
  const flagB = it => { const b = h('button.btn.quiet.small', { type: 'button', 'aria-pressed': String(!!it.flag), onclick: () => { it.flag = !it.flag; save(); b.setAttribute('aria-pressed', String(it.flag)); b.textContent = it.flag ? 'Flagged' : 'Flag for review'; } }, it.flag ? 'Flagged' : 'Flag for review'); return b; };
  const draw = () => {
    if (examDone(ex)) return review(); if (!ex.cur) { const q = nextExamQuestion(ex); ex.cur = { id: q.id, seed: newSeed(), topic: q.topic, dom: q.dom, diff: q.diff }; save(); }
    const q = question(ex.cur.id); if (!q) { ex.cur = null; return draw(); } const bt = h('button.btn.big', { type: 'button', disabled: true, onclick: () => submit() }, 'Next'), a = answerBox(q, ok => bt.disabled = !ok, ex.cur.seed), calc = calcToggle();
    const submit = () => { const ok = a.ok(); ex.items.push({ ...ex.cur, ok, pick: a.picked?.() ?? -1 }); ex.cur = null; save(); draw(); };
    let arm = false; const end = h('button.btn.quiet.small', { type: 'button', onclick: () => { if (!arm) { arm = true; end.textContent = 'Tap again to end the exam'; setTimeout(() => { arm = false; end.textContent = 'End exam'; }, 4000); } else finish(); } }, 'End exam');
    fill(root, h('div.qhead', null, h('p', null, h('strong', null, `Question ${ex.items.length + 1}`), ` of ${cfg.n}`), h('div.row', null, clock, calc.b, flagB(ex.cur), end)), calc.box, h('h1.stem', { tabindex: -1 }, q.stem), exhibit(q), q.type !== 'mc' && h('p.minor', null, TYPE_HINT[q.type]), a.el, h('div.gobar', null, bt, h('span.minor', null, 'You cannot skip. You can change answers after the last question.')));
    root._key = keys(a, bt, submit); if (ex.items.length) top();
  };
  const review = () => {
    root._key = null; const fl = ex.items.filter(x => x.flag).length;
    fill(root, h('div.qhead', null, h('p', null, h('strong', null, 'Review')), h('div.row', null, clock)), h('h1', { tabindex: -1 }, 'All questions answered'), h('p.lead', null, `${fl ? `You flagged ${plural(fl, 'question')}. ` : ''}Open any question to change its answer, or finish now.`), h('div.revgrid', null, ex.items.map((x, i) => h('button', { type: 'button', class: x.flag ? 'fl' : '', 'aria-label': `Question ${i + 1}${x.flag ? ', flagged' : ''}`, onclick: () => again(i) }, i + 1))), h('div.gobar', null, h('button.btn.big', { type: 'button', onclick: () => finish() }, 'Finish and see my score'))); top();
  };
  const again = i => {
    const it = ex.items[i], q = question(it.id); if (!q) return review(); const mc = q.type === 'mc', bt = h('button.btn.big', { type: 'button', disabled: !mc, onclick: () => keep() }, 'Save and go back'), a = answerBox(q, ok => bt.disabled = !ok, it.seed), calc = calcToggle(); if (it.pick >= 0) a.tap(it.pick);
    const keep = () => { it.ok = a.ok(); it.pick = a.picked?.() ?? -1; save(); review(); };
    fill(root, h('div.qhead', null, h('p', null, h('strong', null, `Question ${i + 1}`), ` of ${ex.items.length}`), h('div.row', null, clock, calc.b, flagB(it))), calc.box, h('h1.stem', { tabindex: -1 }, q.stem), exhibit(q), !mc && h('p.minor', null, 'Answer again to change it, or go back to keep your first answer.'), a.el, h('div.gobar', null, bt, !mc && h('button.btn.big.quiet', { type: 'button', onclick: () => review() }, 'Keep my first answer'))); root._key = keys(a, bt, keep); top();
  };
  const finish = timeUp => {
    clearInterval(tick); root._key = null; ex.items.forEach(x => { const q = question(x.id); if (q) recordAnswer(q, x.ok); }); const r = examResult(ex); S.exam = null; if (r.n) S.exams.push(r); save(); if (!r.n) { go('exam'); dispatchEvent(new HashChangeEvent('hashchange')); return; }
    const missed = ex.items.filter(x => !x.ok).map(x => question(x.id)).filter(Boolean), at = s => Math.max(2, Math.min(98, (s - 100) / 800 * 100));
    fill(root, h('header.head', null, h('h1', { tabindex: -1 }, !r.enough ? 'Exam ended early' : r.pass ? `Estimated score ${r.score}: above the line` : `Estimated score ${r.score}: below the line`), h('p.lead', null, `${timeUp ? 'Time ran out. ' : ''}${r.right} of ${r.n} scored questions correct in ${plural(Math.max(1, r.mins), 'minute')}. ` + (!r.enough ? 'There were not enough questions for a reliable score.' : r.pass ? 'Repeat it on another day to be sure.' : 'Work on the weakest area below, then test again in a few days.'))),
      h('div.scale-line', { role: 'img', 'aria-label': r.pass ? 'Your level is above the line' : 'Your level is below the line' }, h('i.line', { style: { left: at(750) + '%' } }, h('span', null, '750 passes')), h('i.you', { class: r.pass ? 'good' : 'bad', style: { left: at(r.score) + '%' } }, h('span', null, 'You'))), h('p.minor', null, `Harder questions count for a little more.${r.pre ? ` ${r.pre} unscored questions are left out of the score and the areas below.` : ''}`),
      h('section', null, h('h2', null, 'By exam area'), h('div.bars', null, Object.entries(DOMAINS).filter(([k]) => r.dom[k]).map(([k, d]) => h('div.bar', null, h('span', null, d.name), h('div.track', null, h('i', { style: { width: pct(r.dom[k][1], r.dom[k][0]) + '%' } })), h('b', null, `${r.dom[k][1]} of ${r.dom[k][0]}`))))), h('div.row', null, link('practice', 'Practice weak spots', '.btn.big'), link('exam', 'Back to exams', '.btn.big.quiet')), missed.length > 0 && h('section', null, h('h2', null, `Review ${plural(missed.length, 'missed question')}`), missed.map(reviewItem)));
    top();
  };
  tick = setInterval(upd, 1000); onLeave(() => clearInterval(tick)); draw(); if (S.exam) upd(); return root;
}

// ---------- reference ----------
export function ref(id) {
  if (id === 'glossary') return glossary(new URLSearchParams());
  if (!id) return page('Reference', 'Look things up fast.', h('div.others.refs', null, h('a.other', { href: '#/glossary' }, h('b', null, 'Glossary'), h('span', null, `${D.terms.length} words and abbreviations, in plain English.`)), D.ref.map(r => h('a.other', { href: '#/ref/' + r.id }, h('b', null, r.title), h('span', null, r.intro)))));
  const r = D.ref.find(x => x.id === id); if (!r) return page('Page not found', null, link('ref', 'See all reference pages'));
  const body = h('div.refbody', null, r.sections.map(s => h('section.sec', null, s.title && md('h2', s.title), s.blocks.map(b => block(b, {}))))); const find = ['tools'].includes(id) ? h('input.search', { type: 'search', placeholder: 'Search tools or jobs', 'aria-label': 'Search', oninput: e => { const v = e.target.value.trim().toLowerCase(); body.querySelectorAll('[data-s]').forEach(x => x.hidden = !x.dataset.s.includes(v)); } }) : null;
  return h('div.page', null, h('header.head', null, h('p.crumb', null, link('ref', 'Reference')), h('h1', { tabindex: -1 }, r.title), md('p', r.intro, { class: 'lead' }), find, !isApp && h('div.row', null, h('button.btn.quiet.small', { type: 'button', onclick: () => { document.querySelectorAll('details').forEach(d => d.open = true); print(); } }, 'Print'))), body);
}

// ---------- search ----------
export function search(q) {
  const box = h('input.search', { type: 'search', value: q.get('q') || '', placeholder: 'Try "phishing" or "3389"', 'aria-label': 'Search the site' }), out = h('div.results', { 'aria-live': 'polite' });
  const txt = b => b.text || b.stem || (b.items || []).map(i => Array.isArray(i) ? i.join('. ') : i.text || i).join('. ') || (b.rows || []).map(r => r.join(', ')).join('. ') + (b.name || '');
  const idx = [...D.lessons.map(l => ['learn/' + l.id, l]), ...D.ref.map(l => ['ref/' + l.id, l])].flatMap(([p, l]) => l.sections.flatMap(s => s.blocks.map(b => ({ p, t: l.title, s: plain(s.title), x: plain(txt(b)) }))));
  D.terms.forEach(t => idx.push({ p: 'glossary?q=' + encodeURIComponent(t.term), t: t.term, s: '', g: 1, x: t.def }));
  const run = () => { const v = box.value.trim().toLowerCase(); if (v.length < 2) { fill(out, h('p.minor', null, 'Type at least two letters.')); return; } const seen = {}, R = []; for (const e of idx) { const i = e.x.toLowerCase().indexOf(v), inT = (e.t + ' ' + e.s).toLowerCase().includes(v); if (i < 0 && !inT) continue; const k = e.p + e.s; if (e.g && !e.t.toLowerCase().includes(v)) continue; if (seen[k]) continue; seen[k] = 1; const a = Math.max(0, i - 50); R.push([e.g ? e.t.toLowerCase().startsWith(v) ? 0 : 2 : inT ? 1 : 3, e, i < 0 ? e.x.slice(0, 130) : (a ? '... ' : '') + e.x.slice(a, i + 90)]); } R.sort((a, b) => a[0] - b[0]); fill(out, ...(R.length ? R.slice(0, 40).map(([, e, sn]) => h('a.result', { href: '#/' + e.p }, h('b', null, e.t + (e.s ? ': ' + e.s : ''), e.g && h('i.gtag', null, 'Glossary')), h('span', null, sn))) : [h('p', null, `Nothing found for "${box.value}". Try a shorter word.`)])); };
  box.addEventListener('input', run); run(); setTimeout(() => box.focus(), 50); return page('Search', null, box, out);
}

// ---------- plan ----------
export function plan() {
  const date = h('input', { type: 'date', value: S.examDate, min: dayKey(), onchange: e => { S.examDate = e.target.value; save(); draw(); } }), goal = h('select', { onchange: e => { S.goal = +e.target.value; save(); } }, [15, 30, 50, 75].map(n => h('option', { value: n, selected: n === S.goal }, `${n} questions a day`))), out = h('div');
  const draw = () => {
    const d = daysLeft(), left = TOPICS.filter(t => !S.lessons[t.id]);
    if (d === null || d < 1) { fill(out, h('p', null, d === null ? 'Pick your exam date to get a week-by-week schedule. If you do not have one yet, pick a day about ten weeks away.' : 'Pick a date in the future.')); return; }
    const weeks = Math.max(1, Math.ceil(d / 7)), rev = weeks <= 2 ? 1 : Math.max(1, Math.round(weeks * .25)), lw = Math.max(1, weeks - rev), rows = []; let i = 0; const st = new Date();
    for (let w = 0; w < weeks; w++) { const a = new Date(st); a.setDate(a.getDate() + w * 7); const z = new Date(st); z.setDate(z.getDate() + Math.min(d, w * 7 + 6)); const n = Math.ceil((left.length - i) / Math.max(1, lw - w)); const set = w < lw ? left.slice(i, i + n) : []; i += set.length; const last = w === weeks - 1; rows.push(h('li', null, h('p.when', null, h('b', null, `Week ${w + 1}`), ` ${dateText(a)} to ${dateText(z)}`), h('div', null, set.length > 0 && h('div.minis', null, set.map(t => h('a.mini', { href: '#/learn/' + t.id }, t.name))), h('p', null, last ? 'One full practice exam early in the week. Then light review, flashcards and sleep. Nothing new the day before.' : w >= lw || !set.length ? 'One full practice exam, then drill every topic that is low. Redo the cases you scored lowest on.' : (w + 1) % 2 === 0 ? 'Finish with a short exam to check yourself.' : 'Work one or two investigations, and spend ten minutes in the lab.')))); }
    const per = left.length / Math.max(1, lw * 7); fill(out, h('p.lead', null, `${plural(d, 'day')} to go. ` + (left.length ? `${plural(left.length, 'lesson')} left, about ${per > 1 ? Math.ceil(per) + ' a day' : (per > .5 ? 'one a day' : 'one every ' + plural(Math.floor(1 / per), 'day'))} until the review weeks.` : 'All lessons are finished, so this is review time.')), per > 4 && h('p.note.warn', null, 'This is a very tight schedule. If you can move the date, do it.'), h('ol.plan', null, rows));
  }; draw();
  return page('Study plan', 'A steady hour a day beats a long weekend. Set a date and work backwards.', h('div.fields.planf', null, h('label', null, 'Exam date', date), h('label', null, 'Daily goal', goal)), out);
}

// ---------- progress and settings ----------
function reminderSetting() {
  const time = h('input', { type: 'time', value: S.reminder || '19:00', 'aria-label': 'Reminder time', onchange: () => apply() }), row = h('div', { hidden: !S.reminder }, time);
  const box = h('input', { type: 'checkbox', checked: !!S.reminder, onchange: () => { row.hidden = !box.checked; apply(); } });
  const apply = async () => { S.reminder = box.checked ? time.value || '19:00' : ''; save(); let ok = false; try { ok = await setReminder(); } catch { } if (!ok) { S.reminder = ''; save(); box.checked = false; row.hidden = true; toast('Notifications are off for Keyway. Turn them on in your phone settings.'); } else toast(S.reminder ? 'Reminder is on' : 'Reminder is off'); };
  return h('div', null, h('label.check', null, box, 'Remind me to study every day'), row);
}
export function progress() {
  const tot = Object.values(S.days).reduce((a, d) => [a[0] + d.q, a[1] + d.ok], [0, 0]);
  const cells = []; const d0 = new Date(); d0.setDate(d0.getDate() - 83 - d0.getDay()); for (let i = 0; ; i++) { const d = new Date(d0); d.setDate(d.getDate() + i); if (d > new Date()) break; const x = S.days[dayKey(d)], v = x ? x.q + x.cards + x.lessons * 10 : 0; cells.push(h('i', { class: v ? v < 15 ? 'l1' : v < 40 ? 'l2' : 'l3' : '', title: `${dateText(d)}: ${x ? `${plural(x.q, 'question')}, ${plural(x.cards, 'card')}, ${plural(x.lessons, 'lesson')}` : 'nothing'}` })); }
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => { try { importData(await e.target.files[0].text()); toast('Progress restored'); dispatchEvent(new HashChangeEvent('hashchange')); } catch { toast('That file is not a Keyway backup'); } } });
  let arm = false;
  return page('Progress', `${plural(tot[0], 'question')} answered, ${pct(tot[1], tot[0])}% correct. ${lessonsDone()} of ${NT} lessons read. ${plural(streak(), 'day')} in a row.`,
    h('section', null, h('h2', null, 'Last 12 weeks'), h('div.heat', { role: 'img', 'aria-label': 'Study activity over the last 12 weeks' }, cells)),
    h('section', null, h('h2', null, 'By exam area'), h('div.bars', null, Object.entries(DOMAINS).map(([k, d]) => { const x = S.dom[k] || [0, 0]; return h('div.bar', null, h('span', null, d.name), h('div.track', null, h('i', { style: { width: pct(x[1], x[0]) + '%' } })), h('b', null, x[0] ? `${pct(x[1], x[0])}% of ${x[0]}` : 'None yet')); }))),
    h('section', null, h('h2', null, 'By topic'), h('div.bars.two', null, TOPICS.map(t => { const s = status(t.id); return h('div.bar', null, link('learn/' + t.id, t.name), h('div.track', { class: s.tag }, h('i', { style: { width: (s.pct || 0) + '%' } })), h('b', null, s.pct === null ? '' : s.pct + '%')); }))),
    h('section', null, h('h2', null, 'Settings'), h('div.settings', null, h('label', null, 'Your name (optional)', h('input', { type: 'text', value: S.name, maxlength: 30, oninput: e => { S.name = e.target.value; save(); } })), h('label', null, 'Appearance', h('select', { onchange: e => { S.theme = e.target.value; save(); document.documentElement.dataset.theme = S.theme; } }, [['auto', 'Match my device'], ['light', 'Light'], ['dark', 'Dark']].map(([v, t]) => h('option', { value: v, selected: S.theme === v }, t)))), h('label', null, 'Which exam are you taking?', h('select', { onchange: e => { S.ver = e.target.value; save(); } }, [['', 'Not sure yet'], ['801', 'SY0-801 (new)'], ['701', 'SY0-701 (older, until June 2027)']].map(([v, t]) => h('option', { value: v, selected: S.ver === v }, t)))), h('label.check', null, h('input', { type: 'checkbox', checked: S.bridge, onchange: e => { S.bridge = e.target.checked; save(); } }), 'Show "On the job" notes in lessons'), (isApp || 'vibrate' in navigator) && h('label.check', null, h('input', { type: 'checkbox', checked: S.vibrate, onchange: e => { S.vibrate = e.target.checked; save(); buzz('medium'); } }), 'Vibrate on answers and drills'), isApp && reminderSetting())),
    h('section', null, h('h2', null, 'Back up or move your progress'), h('p', null, 'Progress is saved only in this browser. Save a file to move it to another device or to keep it safe.'), h('div.row', null, h('button.btn', { type: 'button', onclick: async () => { try { if (await saveFile(`keyway-${dayKey()}.json`, exportData())) toast('Backup saved'); } catch { toast('The backup could not be saved. Try again.'); } } }, 'Save a backup'), h('button.btn.quiet', { type: 'button', onclick: () => file.click() }, 'Restore a backup'), file, h('button.btn.quiet.danger', { type: 'button', onclick: e => { if (!arm) { arm = true; e.currentTarget.textContent = 'Tap again to erase everything'; } else { resetData(); toast('Progress erased'); go(''); } } }, 'Erase progress'))));
}

export function more() { return page('More', null, ways([['glossary', 'Glossary', `${D.terms.length} words and abbreviations`], ['cards', 'Flashcards', 'Spaced review of every key fact'], ['cases', 'Investigations', `${D.calls.length} situations to work through`], ['drills', 'The lab', 'Firewall rules, SIEM searches, simulators, calculators and games'], ['ref', 'Reference', 'Ports, encryption, controls, agreements, playbooks'], ['plan', 'Study plan', 'Work back from your exam date'], ['progress', 'Progress and settings', 'Stats, exam version, backup, appearance'], ['search', 'Search', 'Find anything']])); }
