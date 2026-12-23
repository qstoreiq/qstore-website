// The quiz: three taps, then up to four products. ui.js loads this file only when someone opens the quiz.
import { t, pick, formatPrice } from './i18n.js';
import { withCategory, available, recommended, bandLimits, bandOf, esc } from './data.js';
import { list } from './pricing.js';
import { openDrawer, productGrid, pill, icon, emptyState, whatsappPill, QMAN } from './ui.js';

export const WHO = ['me', 'gift', 'kid', 'together'], MOOD = ['calm', 'sparkle', 'build', 'thread'], BUDGET = ['1', '2', '3', 'any'];
// Staff read this, so it is always Arabic.
const AR = { me: 'إلي', gift: 'هدية', kid: 'لطفل', together: 'نسويها سوية', calm: 'أرسم وأروّق', sparkle: 'شي يلمع', build: 'أركّب وأحل', thread: 'إبرة وخيط' };
const arPrice = n => `${Number(n).toLocaleString('en-US')} د.ع`;

/** answers: {who, mood, budget}. → {products (up to 4), why: Map(code → text key), safety: categories whose safety line must show} */
export function match(answers, { products, categories, settings }) {
  const limits = bandLimits(settings), bySlug = new Map(categories.map(c => [c.slug, c]));
  const all = recommended(products.filter(available)).map(p => withCategory(p, bySlug.get(p.category)));
  const who = p => list(p.who).includes(answers.who), mood = p => list(p.mood).includes(answers.mood);
  const budget = p => answers.budget === 'any' || bandOf(p, limits) === answers.budget - 1;
  // Too few results: forget the budget first, then the mood. "For a child" is never forgotten.
  const tries = [p => who(p) && mood(p) && budget(p), p => who(p) && mood(p), p => who(p) && budget(p), who, ...(answers.who === 'kid' ? [] : [p => mood(p), () => true])];
  const found = [];
  for (const test of tries) {
    if (found.length >= 2) break;
    all.forEach(p => { if (found.length < 4 && !found.includes(p) && test(p)) found.push(p); });
  }
  const why = new Map(found.map(p => [p.code, !budget(p) ? 'why_budget' : mood(p) ? `why_${answers.mood}` : who(p) ? `why_${answers.who}` : '']));
  const safety = answers.who === 'kid' ? [...new Set(found.map(p => p.category))].map(s => bySlug.get(s)).filter(c => c && pick(c, 'safety')) : [];
  return { products: found, why, safety };
}

export function openQuiz(catalog) {
  const limits = bandLimits(catalog.settings), band = (n, price) => t(`band_${n}`, { a: price(limits[0]), b: price(limits[1]) });
  const steps = [
    ['who', 'q_who', WHO.map(v => [v, t(`who_${v}`)])],
    ['mood', 'q_mood', MOOD.map(v => [v, t(`mood_${v}`)])],
    ['budget', 'q_budget', BUDGET.map(v => [v, v === 'any' ? t('any_budget') : band(v, formatPrice)])],
  ];
  const answers = {}, d = openDrawer({ title: t('quiz_title'), cls: 'quiz-result' });
  const body = d.querySelector('.drawer-body'), foot = d.querySelector('.drawer-foot');
  let step = 0;

  function ask() {
    const [, question, options] = steps[step];
    body.innerHTML = `<div class="quiz-top"><img src="${QMAN}" alt="Qman" width="280" height="280"><p tabindex="-1"><small>${t('quiz_step', { n: step + 1 })}</small><br>${t(question)}</p></div>
      <div class="answers">${options.map(([v, label]) => `<button type="button" class="answer" data-answer="${v}">${esc(label)}${icon('arrow', 'flip')}</button>`).join('')}</div>`;
    foot.innerHTML = step ? `<button type="button" class="link-btn" data-back>${t('quiz_back')}</button>` : '';
    body.querySelector('.quiz-top p').focus({ preventScroll: true });
  }
  function results() {
    const { products, why, safety } = match(answers, catalog), budget = answers.budget === 'any' ? 'ما تفرق' : [`لحد ${arPrice(limits[0])}`, `من ${arPrice(limits[0])} إلى ${arPrice(limits[1])}`, `فوق ${arPrice(limits[1])}`][answers.budget - 1];
    const message = `هلا، جاوبت أسئلة الموقع وأريد تساعدوني أختار.\nلمن: ${AR[answers.who]}\nالمزاج: ${AR[answers.mood]}\nالميزانية: ${budget}`;
    body.innerHTML = products.length
      ? `<div class="quiz-top"><img src="${QMAN}" alt="Qman" width="280" height="280"><p tabindex="-1">${t('quiz_result')}</p></div>
        ${safety.map(c => `<p class="safety"><b>${esc(pick(c, 'name'))}:</b> ${esc(pick(c, 'safety'))}</p>`).join('')}${productGrid(products, p => (why.get(p.code) ? t(why.get(p.code)) : ''))}`
      : emptyState(t('category_empty'), '', true);
    foot.innerHTML = `${whatsappPill('secondary', t('quiz_more'), message)}<p class="more"><button type="button" class="link-btn" data-again>${t('quiz_again')}</button></p>`;
    body.scrollTop = 0;
    body.querySelector('.quiz-top p')?.focus({ preventScroll: true });
  }
  d.addEventListener('click', e => {
    const answer = e.target.closest('[data-answer]');
    if (answer) { answers[steps[step][0]] = answer.dataset.answer; step += 1; if (step < 3) ask(); else results(); }
    else if (e.target.closest('[data-back]')) { step -= 1; ask(); }
    else if (e.target.closest('[data-again]')) { step = 0; ask(); }
  });
  ask();
}
