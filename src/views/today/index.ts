import { dayStreak } from '../../domain/streak';
import { button } from '../../ui/components';
import { todayHeader, weekCard, weekRow } from './header';
import { todayStepsPanel } from './steps';
import { chapterView, nextChapterView } from './trail';
import { shownLevel } from './walk';

export function todayView() {
  const l = shownLevel(),
    s = dayStreak();
  return (
    todayHeader(l) +
    `<div class="today"><div class="way">${chapterView(l)}${nextChapterView(l)}</div>
  <aside class="side"><section class="card" aria-label="Deine Schritte von heute">${todayStepsPanel()}</section>
  <section class="card stack"><div class="row"><h3 class="grow">Deine Serie</h3>${button('Ansehen', 'serie', { kind: 'plain' })}</div><p class="figure" style="font-size:34px">${s.n} <small>${s.n === 1 ? 'Tag' : 'Tage'} in Folge</small></p>${weekRow()}</section>${weekCard()}</aside></div>`
  );
}
