// The Trials page of the Hero group, the note on a talent's page, and what the player hears about a trial. ui.js makes one of these with what it shares, as for pact-ui.js.
import * as S from './sim.js'; import { ZONES, MONSTERS, SKILLS } from './content.js';
import { about } from './about.js';
import { TRIALS_ON, TRIALS, TRIAL_TEXT, FORM, FORM_TEXT, artsOf } from './trials-data.js';
const foeOf = t => typeof t.foe === 'string' ? MONSTERS[t.foe].name.split(',')[0] : `everything in ${ZONES.find(z => z.theme === t.foe.theme).name}`, says = k => FORM_TEXT[k][1](FORM[k]);
export const trialName = id => TRIAL_TEXT[id][0], givenBy = k => Object.keys(TRIALS).find(id => TRIALS[id].gives === k);

export function trialScreens(u) {
  const { icon, toast, ask, clock } = u, mine = g => Object.keys(TRIALS).filter(id => TRIALS[id].cls === g.hero.cls), times = n => n.toFixed(1).replace(/\.0$/, '');
  const flip = (k, on) => `<div class="row formrow"><label for="form-${k}"><strong>Use ${FORM_TEXT[k][0]}</strong><br><span class="soft">${on ? 'Off: the skill as it always was' : `${SKILLS[k].name} works as it always did`}</span></label><input class="sw" type="checkbox" id="form-${k}" data-form="${k}" ${on ? 'checked' : ''}></div>`;
  const WHY = { closed: '', group: 'A trial is for one hero alone. Leave the room to begin.', busy: 'Your hero is in a trial now.', skills: 'Learn an attack from this branch first.' };
  function card(g, id) {
    const t = TRIALS[id], [name, about] = TRIAL_TEXT[id], k = t.gives, won = g.hero.trials?.[id], why = S.trialWhy(g, id), here = g.trial?.id === id, plan = S.trialPlan({ hero: g.hero, trial: { id } }), other = S.turnOf(g, k), item = other && !other.form ? other.item : null;
    const strong = `${plan.life < .95 ? `They have ${Math.round(plan.life * 100)}% of the usual life` : plan.life > 1.05 ? `They have ${times(plan.life)} times the usual life` : 'They have the usual life'} and hit ${plan.dmg < 1 ? `for ${Math.round(plan.dmg * 100)}% of the usual damage` : `${times(plan.dmg)} times as hard`}`;
    const boss = typeof t.foe === 'string', strength = boss ? strong.replace('They have', foeOf(t) + ' has').replace('and hit ', 'and hits ') : strong;
    return `<article class="trial ${won ? 'won' : ''} ${here ? 'here' : ''}"><div class="head"><span class="niche">${icon(k)}</span><div><h3>${name}</h3><p class="soft">${about}</p></div>${won ? `<span class="up">Won${won.n > 1 ? ` ${won.n} times` : ''}, best ${clock(won.secs)}</span>` : ''}</div>
    <p><strong>Beat ${foeOf(t).replace(/^The /, 'the ')} with only ${t.tree} skills.</strong> ${t.plain ? 'Your plain attack works too.' : 'Your plain attack does nothing.'} Your mercenary stays home.</p>
    <div class="arts">${artsOf(t).map(a => `<span class="${g.hero.skills[a] ? '' : 'off'}">${icon(a)}${SKILLS[a].name}</span>`).join('')}</div>
    <p class="soft small">Enemies are level ${plan.lvl}${plan.lvl > g.hero.lvl ? '' : ', like you'}. ${strength}.</p>
    <div class="omen arms">${icon('rarity')}<p><strong>${won ? 'Unlocked' : 'Unlocks'}: ${FORM_TEXT[k][0]}</strong><br>${says(k)}.</p></div>
    ${won ? flip(k, !!g.hero.forms?.[k]) : ''}${item && won ? `<p class="soft small">${item} changes this skill while you wear it, and goes first.</p>` : ''}
    ${here ? '<div class="btns"><button class="btn" data-do="trialleave">Give up</button></div>' : why === 'closed' ? `<p class="soft">Closed until you have beaten ${MONSTERS[t.foe === 'founder' ? 'founder' : 'toll'].name.split(',')[0].replace(/^The /, 'the ')} once.</p>` : `${why ? `<p class="soft">${WHY[why]}</p>` : ''}<div class="btns"><button class="btn ${won ? '' : 'go'}" data-do="trialgo" data-v="${id}" ${why ? 'disabled' : ''}>${won ? 'Fight it again' : 'Begin the trial'}</button></div>`}</article>`;
  }
  const page = () => { const g = u.g; return `${about('trials', `In a trial only the skills of one talent branch work. Win it once and you own another version of one of them for good. A trial gives no items, gold or experience, and a defeat only wears your gear a little. Talents can be reset for free, so a trial can have a build of its own. After your own rules, every attack of the branch is used whenever it is ready.`, 'Win with one branch of talents to unlock a new version of a skill.')}${mine(g).map(id => card(g, id)).join('')}`; };
  return {
    has: id => id !== 'trials' || TRIALS_ON, page,
    get key() { const g = u.g; return JSON.stringify([g.trial?.id, g.hero.trials, g.hero.forms, g.hero.skills, g.bossKills > 0, !!g.bosses?.founder]); },
    title: g => S.inTrial(g) ? trialName(g.trial.id) : null, place: r => r?.trial ? trialName(r.trial) : null,
    // The note on a talent: the version in use, or what a trial would give.
    turned(id) {
      const g = u.g, t = S.turnOf(g, id); if (t?.form) return `<div class="omen arms">${icon('rarity')}<p><strong>${t.name}</strong><br>${t.text}.</p></div>${flip(id, true)}`;
      const by = TRIALS_ON && FORM[id] && givenBy(id); if (!by) return ''; if (g.hero.forms?.[id] !== undefined) return t ? '' : flip(id, false);
      return S.trialsOpen(g, by) ? `<p class="soft small">${trialName(by)} unlocks another version: ${FORM_TEXT[id][0]}. <button class="link" data-do="page" data-v="trials">Trials</button></p>` : '';
    },
    // Playing by hand, once it is won.
    onward: g => g.run?.trial ? `<strong>${trialName(g.run.trial.id)} won</strong><button class="btn go" data-do="trialback">Back to your route</button>` : null,
    happened(e) {
      if (e.k === 'no' && e.id === 'plain') toast('Your plain attack does nothing in this trial');
      if (e.k === 'trialwon') { const k = TRIALS[e.id].gives; if (e.first) ask(`${trialName(e.id)} won`, `<div class="trialwin"><span class="niche">${icon(k)}</span><div><h3>${FORM_TEXT[k][0]}</h3><p>${says(k)}.</p></div></div><p class="soft">It is yours for good and switched on. You can change that on the page of ${SKILLS[k].name} or under Trials.</p><div class="btns"><button class="btn go" data-do="close">Good</button></div>`, { stop: false }); else toast(`<strong>${trialName(e.id)} won again</strong><br>${clock(e.secs)}${e.best ? ', your best time' : ''}`, 'tap', 'page', 'trials'); }
      if (e.k === 'trialend' && e.why !== 'left') toast(`<strong>${trialName(e.id)} lost</strong><br>${e.why === 'stuck' ? 'It took too long. ' : ''}Your hero is back on its route`, 'tap', 'page', 'trials');
    },
    flip(k, on) { S.setForm(u.g, k, on); },
    DO: { trialgo: id => { if (S.enterTrial(u.g, id)) u.begun(); }, trialleave: () => S.leaveTrial(u.g), trialback: () => S.travel(u.g, u.g.zone) },
  };
}
