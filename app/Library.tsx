import './course.css';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import type { Practical } from './practicals';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Download,
  GraduationCap,
  RotateCcw,
  Search,
  Shuffle,
  Upload,
  ListFilter,
  Check,
  X,
} from 'lucide-react';
import type { DrillState } from './drill-state';
import { practiceItems, practiceSession, practiceState } from './practice-round';
import { connections } from './question-links';
import { Close, Modal } from './controls';
import { BrandMark } from './BrandMark';
import { useI18n, useLanguage } from './i18n/index';
import { dropQuiz, quizPlace, readQuiz, savedRound, startOver, type UnfinishedQuiz } from './quiz-resume';
import {
  begin,
  beginRecall,
  cumulativeRetry,
  isDueForReview,
  missedReviewSet,
  mixedSet,
  type Session,
  type RecordsByLesson,
} from './studio';
import {
  chapterFor,
  chapters,
  orderedLabs,
  labNumber,
  ordinal,
  parseProgressBackup,
} from './curriculum';

type Filter = 'all' | 'open' | 'review';
export function Library({
  current,
  records,
  start,
  practice,
  onClose,
  maleOnly,
  onTrack,
  onRestore,
}: {
  maleOnly: boolean;
  onTrack: (value: boolean) => void;
  current?: string;
  records: RecordsByLesson;
  start: (s: Session, typed?: boolean) => void;
  practice: (s: Session, state: DrillState) => void;
  onClose: () => void;
  onRestore?: (records: RecordsByLesson) => void;
}) {
  useLanguage();
  const __ = useI18n();
  const path = orderedLabs.filter((l) => !maleOnly || l.sex === 'male');
  const mixedKey = maleOnly ? 'mixed-male' : 'mixed';
  const allMissed = missedReviewSet(path, records);
  const quizzes = useMemo(() => {
    const labs = orderedLabs.filter((l) => !maleOnly || l.sex === 'male');
    const missed = missedReviewSet(labs, records);
    return {
      labs: new Map(labs.flatMap((l) => {
        const quiz = readQuiz(l);
        return quiz ? [[l.id, quiz] as const] : [];
      })),
      course: readQuiz(mixedSet(labs, savedRound(mixedKey))),
      missed: missed && readQuiz(missed),
    };
  }, [maleOnly, mixedKey, records]);
  const resume = (quiz: UnfinishedQuiz) => start(quiz.session, quiz.typed);
  const restart = (quiz: UnfinishedQuiz) => {
    dropQuiz(quiz.session.lesson);
    start(startOver(quiz.session), quiz.typed);
  };
  // Return to whatever the learner left most recently, wherever it sits in the course.
  const leftAt = (l: Practical) => Math.max(quizzes.labs.get(l.id)?.at ?? 0, records[l.id]?.lastStudy ?? 0);
  const unfinished = path
    .filter((l) => quizzes.labs.has(l.id) || (records[l.id]?.score == null && (records[l.id]?.read || !!records[l.id]?.step)))
    .sort((a, b) => leftAt(b) - leftAt(a))[0];
  const latest = path
    .filter((l) => records[l.id]?.score != null)
    .sort((a, b) => (records[b.id].lastTest ?? 0) - (records[a.id].lastTest ?? 0))[0];
  const untested = (labs: Practical[]) => labs.find((l) => records[l.id]?.score == null);
  const following = untested(path.slice(path.indexOf(latest) + 1)) ?? untested(path);
  const upNext = unfinished ?? following ?? path.find((l) => isDueForReview(records[l.id]));
  // A new block opens on its reading. Anything already begun opens on the lab.
  const block0 = upNext && chapterFor(upNext.id);
  const initial = chapterFor(current)
    ? current!
    : upNext && upNext === following && upNext !== unfinished && block0?.labs[0] === upNext
      ? block0.id
      : (upNext?.id ?? chapters[0].id);
  const [selected, setSelected] = useState(initial);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [small, setSmall] = useState(() => !!current && !!chapterFor(current));
  const [showBackup, setShowBackup] = useState(false);
  const [backupNote, setBackupNote] = useState('');
  const scroll = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const completed = path.filter((u) => records[u.id]?.score != null);
  const due = path.filter((u) => isDueForReview(records[u.id]));
  const normalizeSearch = (text: string) => text.toLowerCase().replace(/ё/g, 'е');
  const needle = normalizeSearch(query.trim());
  const matchesTexts = (texts: string[]) =>
    !needle || texts.some((text) => normalizeSearch(text).includes(needle) || normalizeSearch(__(text)).includes(needle));
  const choices = chapters
    .map((b) => {
      const blockMatch =
        !!needle &&
        matchesTexts([b.title, b.summary, ...b.systems, ...b.sections.flatMap((s) => [s.title, s.text])]);
      return {
        ...b,
        blockMatch,
        labs: b.labs.filter((u) => {
          if (maleOnly && u.sex !== 'male') return false;
          if (filter === 'review' && !isDueForReview(records[u.id])) return false;
          if (filter === 'open' && records[u.id]?.score != null) return false;
          return (
            blockMatch ||
            matchesTexts([u.title, u.region, u.summary, ...u.objectives, ...u.steps.flatMap((s) => [s.title, s.text])])
          );
        }),
      };
    })
    .filter((b) => b.labs.length);
  const shown = choices.find((b) => b.id === selected || b.labs.some((l) => l.id === selected)) ?? choices[0];
  const matchCount = choices.reduce((sum, b) => sum + b.labs.length, 0);
  const block = chapters.find((b) => b.id === shown?.id);
  const lab =
    shown?.labs.find((l) => l.id === selected) ?? (filter !== 'all' || needle ? shown?.labs[0] : undefined);
  const lead = lab ?? shown?.labs[0];
  const roundScope = lab ? 'lab' : 'block';
  const round = lead ? practiceItems(lead, roundScope, maleOnly) : [];
  const status = records[lead?.id ?? ''] ?? {};
  const results = records[maleOnly ? 'mixed-male' : 'mixed'];
  const mixedReview = cumulativeRetry(path, results);
  const retryMixed = filter === 'review' && !needle ? mixedReview : null;
  const nextLab = shown?.labs.find((l) => records[l.id]?.score == null) ?? lead;
  // One recommended action per lab: finish the steps, then the quiz, then anything missed.
  const nextFor = (l: Practical) => {
    const r = records[l.id] ?? {};
    const questions = __('{count} questions, scored', { count: l.questions.length });
    const quiz = quizzes.labs.get(l.id);
    if (quiz)
      return {
        kicker: __('Quiz not finished'),
        label: __('Resume quiz, {place}', { place: quizPlace(quiz) }),
        hint: __('Your answers so far are kept.'),
        run: () => resume(quiz),
      };
    if (r.score != null) {
      return r.misses?.length
        ? {
            kicker: __('Retry'),
            label: __('Retry {count} missed', { count: r.misses.length }),
            hint: __('Last score {score} of {total}', { score: r.score, total: l.questions.length }),
            run: () => start(begin(l, 'quiz', 0, r.misses)),
          }
        : { kicker: __('Review'), label: __('Retake quiz'), hint: questions, run: () => start(beginRecall(l, r)) };
    }
    if (r.read)
      return { kicker: __('Lab done, quiz next'), label: __('Take the quiz'), hint: questions, run: () => start(begin(l, 'quiz')) };
    const step = r.step ?? 0;
    return {
      kicker: step ? __('Continue') : Object.keys(records).length ? __('Next lab') : __('Start here'),
      label: step
        ? __('Resume at step {step}', { step: step + 1 })
        : __('Start lab {number}', { number: labNumber(l.id) }),
      hint: __('{steps} guided steps in 3D, about {minutes} min, then a {questions}-question quiz', {
        steps: l.steps.length,
        minutes: l.minutes,
        questions: l.questions.length,
      }),
      run: () => start(begin(l, 'learn', step)),
    };
  };
  const paneLab = lab ?? nextLab;
  const labQuiz = lab && quizzes.labs.get(lab.id);
  const upNextAction = upNext && nextFor(upNext);
  const paneAction = paneLab && nextFor(paneLab);
  const practiceButton = round.length > 0 && (
    <button className="mode-action" onClick={() => practice(practiceSession(round[0]), practiceState(round[0], roundScope))}>
      {round.length === 1
        ? __('Practice {count} landmark', { count: round.length })
        : __('Practice {count} landmarks', { count: round.length })}
    </button>
  );
  const choose = (key: string) => {
    setSelected(key);
    setSmall(true);
    if (!small && window.matchMedia('(max-width: 730px)').matches) {
      requestAnimationFrame(() => back.current?.focus());
    }
    const link = new URL(location.href);
    if (link.searchParams.has('course')) {
      const chapter = chapterFor(key);
      if (chapter) link.searchParams.set('block', chapter.id);
      if (chapter?.id === key) link.searchParams.delete('lab');
      else link.searchParams.set('lab', key);
      history.replaceState(null, '', link);
    }
  };
  const openMixed = () =>
    start(begin(mixedSet(path, (records[maleOnly ? 'mixed-male' : 'mixed']?.round ?? -1) + 1), 'quiz'));
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
  }, [block?.id, lab?.id]);
  useEffect(() => {
    list.current?.querySelector('[aria-current=page]')?.scrollIntoView({ block: 'nearest' });
  }, [block?.id, lab?.id, filter]);
  const goToReading = () => {
    if (block) {
      setFilter('all');
      setQuery('');
      choose(block.id);
    }
  };
  const showBackupNote = (message: string) => {
    setBackupNote(message);
    window.setTimeout(() => setBackupNote((curr) => (curr === message ? '' : curr)), 3000);
  };
  const exportProgress = () => {
    const payload = {
      app: 'Anatomy-Studio',
      version: 1,
      exportedAt: new Date().toISOString(),
      records,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `anatomy-studio-progress-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showBackupNote(__('Backup downloaded'));
  };
  const importProgress = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onRestore) return;
    if (file.size > 512 * 1024) {
      showBackupNote(__('Backup file exceeds 512 KB'));
      return;
    }
    try {
      const raw = JSON.parse(await file.text());
      const parsed = parseProgressBackup(raw);
      if (!parsed) throw new Error('Invalid');
      onRestore({ ...records, ...parsed });
      const count = Object.keys(parsed).length;
      const skipped = Object.keys(raw.records ?? raw).length - count;
      showBackupNote(
        skipped
          ? count === 1
            ? __('Restored {count} record, skipped {skipped}', { count, skipped })
            : __('Restored {count} records, skipped {skipped}', { count, skipped })
          : count === 1
            ? __('Restored {count} record', { count })
            : __('Restored {count} records', { count }),
      );
    } catch {
      showBackupNote(__('Invalid backup file'));
    }
  };
  return (
    <Modal label={__('Gross anatomy course')} kind="course-dialog" onClose={onClose}>
      <div className="course-bar">
        <div className="course-brand">
          <BrandMark size={22} />
          <strong tabIndex={-1} data-autofocus>{__('Gross anatomy')}</strong>
          <span>
            {__('{blocks} blocks · {labs} labs · {questions} questions', {
              blocks: chapters.length,
              labs: path.length,
              questions: path.reduce((n, l) => n + l.questions.length, 0),
            })}
          </span>
        </div>
        <div className="course-status">
          <span>
            {__('{done} of {total} labs tested', { done: completed.length, total: path.length })}
          </span>
        </div>
        <Close onClick={onClose} />
      </div>
      <div className={`curriculum ${small ? 'detail-open' : ''}`}>
        <aside className="course-nav">
          <label className="course-search">
            <Search />
            <input
              ref={search}
              type="search"
              value={query}
              placeholder={__('Find a system or topic')}
              aria-label={__('Search curriculum')}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                const first = choices[0]?.labs[0];
                if (e.key !== 'Enter' || !needle || !first) return;
                e.preventDefault();
                choose(lab?.id ?? first.id);
                // The result is already on screen beside the list. On phones it opens first.
                title.current?.focus();
                requestAnimationFrame(() => title.current?.focus());
              }}
            />
          </label>
          {due.length > 0 && (
            <button
              className="course-due"
              aria-pressed={filter === 'review'}
              onClick={() => setFilter(filter === 'review' ? 'all' : 'review')}
            >
              {due.length === 1
                ? __('{count} lab due for review', { count: due.length })
                : __('{count} labs due for review', { count: due.length })}
              <span>{filter === 'review' ? __('Show all') : __('Show')}</span>
            </button>
          )}
          <details className="course-filter">
          <summary>
            <ListFilter />
            <span>
              {__('Filter')} <small>{[maleOnly ? __('Male labs') : __('All labs'), filter === 'open' && __('Not tested'), filter === 'review' && __('Due for review')].filter(Boolean).join(' · ')}</small>
            </span>
            <ChevronDown />
          </summary>
          <div className="track-select" role="group" aria-label={__('Model')}>
            <button aria-pressed={!maleOnly} onClick={() => onTrack(false)}>
              {__('All labs')}
            </button>
            <button aria-pressed={maleOnly} onClick={() => onTrack(true)}>
              {__('Male labs')}
            </button>
          </div>
          <div className="course-filters" role="group" aria-label={__('Progress')}>
            {(
              [
                ['all', __('Any progress'), path.length],
                ['open', __('Not tested'), path.length - completed.length],
                ['review', __('Due'), due.length + (mixedReview ? 1 : 0)],
              ] as const
            ).map(([id, label, count]) => (
              <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
                {label} <span>{count}</span>
              </button>
            ))}
          </div>
          </details>
          <div className="course-search-status" role="status" aria-live="polite">
            {needle && matchCount > 0 && (matchCount === 1 ? __('{count} lab shown', { count: matchCount }) : __('{count} labs shown', { count: matchCount }))}
          </div>
          <div className="syllabus" ref={list}>
            {choices.map((b) => (
              <div key={b.id} className={'course-group ' + (b.id === block?.id ? 'current-block' : '')}>
                <button
                  className="block-link"
                  aria-current={block?.id === b.id && !lab ? 'page' : undefined}
                  onClick={() => {
                    setFilter('all');
                    setQuery('');
                    choose(b.id);
                  }}
                >
                  <span className="block-ordinal">{ordinal(b.index)}</span>
                  <span>
                    {__(b.title)}
                    <small>
                      {b.labs.length === 1
                        ? __('{count} lab', { count: b.labs.length })
                        : __('{count} labs', { count: b.labs.length })}{' '}
                      · {b.blockMatch ? __('Block matches search') : b.systems.slice(0, 2).map((s) => __(s)).join(' / ')}
                    </small>
                  </span>
                  {b.labs.every((l) => records[l.id]?.score != null) ? (
                    <Check className="good" />
                  ) : (
                    <ChevronRight />
                  )}
                </button>
                {(b.id === block?.id || !!needle || filter !== 'all') &&
                  b.labs.map((u) => {
                    const r = records[u.id];
                    return (
                      <button
                        key={u.id}
                        className="lab-link"
                        aria-label={__(u.title)}
                        aria-current={lab?.id === u.id ? 'page' : undefined}
                        onClick={() => choose(u.id)}
                      >
                        <img alt="" src={`./plates/${u.id}.png`} />
                        <span>
                          <small>
                            {__('Lab {number}', { number: labNumber(u.id) })}
                            {!maleOnly && (u.sex === 'male' ? ` · ${__('Male')}` : ` · ${__('Female')}`)} ·{' '}
                            {quizzes.labs.has(u.id)
                              ? __('Quiz {place}', { place: quizPlace(quizzes.labs.get(u.id)!) })
                              : r?.score == null && r?.read
                              ? __('Quiz next')
                              : r?.score == null && r?.step
                                ? __('Step {step} of {total}', { step: r.step + 1, total: u.steps.length })
                                : __('{minutes} min', { minutes: u.minutes })}
                          </small>
                          {__(u.title)}
                        </span>
                        {r?.score != null ? (
                          <span className="lab-badges">
                            {isDueForReview(r) && <em className="due-pill">{__('Due')}</em>}
                            <b className={r.misses?.length ? 'miss' : 'passed'}>
                              {r.score}/{u.questions.length}
                            </b>
                          </span>
                        ) : (
                          <ChevronRight />
                        )}
                      </button>
                    );
                  })}
              </div>
            ))}
            {!choices.length && (
              <div className="no-lessons">
                <p role="status">
                  {query
                    ? __('No matching lessons.')
                    : filter === 'review'
                      ? retryMixed
                        ? __('Only missed course quiz questions remain.')
                        : __('No labs due for review.')
                      : __('Every lab has been tested.')}
                </p>
                <button
                  className="quiet"
                  onClick={() => {
                    setFilter('all');
                    setQuery('');
                    requestAnimationFrame(() => search.current?.focus());
                  }}
                >
                  {query ? __('Clear search') : __('Return to course')}
                </button>
              </div>
            )}
          </div>
          {allMissed && (
            <div className="launch-row">
            <button className="mixed-launch" onClick={() => quizzes.missed ? resume(quizzes.missed) : start(begin(allMissed, 'quiz'))}>
              <RotateCcw />
              <span>
                {quizzes.missed ? __('Resume missed questions') : __('Retry all missed')}
                <small>
                  {quizzes.missed
                    ? quizPlace(quizzes.missed).replace('q', 'Q')
                    : allMissed.questions.length === 1
                      ? __('{count} question from lab quizzes', { count: allMissed.questions.length })
                      : __('{count} questions from lab quizzes', { count: allMissed.questions.length })}
                </small>
              </span>
              <ArrowRight />
            </button>
            {quizzes.missed && (
              <button className="start-over" aria-label={__('Start over: missed questions')} onClick={() => restart(quizzes.missed!)}>{__('Start over')}</button>
            )}
            </div>
          )}
          <div className="launch-row">
          <button className="mixed-launch" onClick={quizzes.course ? () => resume(quizzes.course!) : retryMixed ? () => start(retryMixed) : openMixed}>
            {retryMixed ? <RotateCcw /> : <Shuffle />}
            <span>
              {quizzes.course ? __('Resume course quiz') : __('Course quiz')}
              <small>
                {quizzes.course
                  ? quizPlace(quizzes.course).replace('q', 'Q')
                  : retryMixed
                  ? __('Retry {count} missed', { count: retryMixed.order.length })
                  : results?.score != null && results?.total === path.length
                    ? __('Last score {score} of {total} · New round', { score: results.score, total: path.length })
                    : __('One question per lab, scored')}
              </small>
            </span>
            <ArrowRight />
          </button>
          {quizzes.course && (
            <button className="start-over" aria-label={__('Start over: course quiz')} onClick={() => restart(quizzes.course!)}>{__('Start over')}</button>
          )}
          </div>
          {upNext && upNextAction && (
            <div className={`course-start${paneLab === upNext ? ' in-pane' : ''}`}>
              <span>
                <small>{upNextAction.kicker}</small>
                <strong>{__(upNext.title)}</strong>
                <small>{upNextAction.hint}</small>
              </span>
              <button className={paneLab === upNext ? 'primary' : 'primary browse'} onClick={upNextAction.run}>
                {upNextAction.label} <ArrowRight />
              </button>
            </div>
          )}
        </aside>
        {block && lead && paneLab && paneAction ? (
          <section className="unit" aria-label={__('Lesson overview')}>
            <button className="back-to-course" ref={back} onClick={() => {
              setSmall(false);
              requestAnimationFrame(() => {
                const current = list.current?.querySelector<HTMLButtonElement>('[aria-current="page"]');
                (current ?? search.current)?.focus();
              });
            }}>
              ‹ {__('Course contents')}
            </button>
            <div ref={scroll} className="unit-scroll">
              {lab ? (
                <>
                  <div className="unit-image">
                    <div>{__('Lab {number}', { number: labNumber(lab.id) })}</div>
                    <img src={`./plates/${lab.id}.png`} alt={__('{region} anatomy', { region: __(lab.region) })} />
                    <span>
                      {lab.sex === 'female' ? __('Human Reference Atlas · Female') : __('BodyParts3D · Male')}
                    </span>
                  </div>
                  <div className="unit-copy">
                    <button className="chapter-return" onClick={goToReading}>
                      <BookOpen />
                      {__('Block {ordinal} · {title}', { ordinal: ordinal(block.index), title: __(block.title) })}
                      <ChevronRight />
                    </button>
                    <h2 ref={title} tabIndex={-1}>{__(lab.title)}</h2>
                    <p>{__(lab.summary)}</p>
                    <dl className="study-modes">
                      <div>
                        <dt>{__('Lab')}</dt>
                        <dd>{__('{steps} guided steps on the 3D model, about {minutes} min.', { steps: lab.steps.length, minutes: lab.minutes })}</dd>
                      </div>
                      {practiceButton && (
                        <div>
                          <dt>{__('Practice')}</dt>
                          <dd>
                            {__('Not scored. Find landmarks without the highlight.')}
                            {practiceButton}
                          </dd>
                        </div>
                      )}
                      <div>
                        <dt>{__('Quiz')}</dt>
                        <dd>
                          {__('{count} questions, scored. Missed questions come back for review.', { count: lab.questions.length })}
                          {!labQuiz && status.score == null && lab.questions.some((q) => q.correctIds?.length) && (
                            <button className="mode-action" onClick={() => start(beginRecall(lab, status))}>
                              {__('Quiz by typing names')}
                            </button>
                          )}
                        </dd>
                      </div>
                    </dl>
                    <h3 className="lab-route">{__('Steps')}</h3>
                    <ol className="step-links">
                      {lab.steps.map((s, i) => (
                        <li key={s.title}>
                          <button onClick={() => start(begin(lab, 'learn', i))}>
                            <span>{i + 1}</span>
                            {__(s.title)}
                          </button>
                        </li>
                      ))}
                    </ol>
                    <h3 className="lab-route">{__('What you will learn')}</h3>
                    <ul className="objectives">
                      {lab.objectives.map((o) => (
                        <li key={o}>{__(o)}</li>
                      ))}
                    </ul>
                    <div className="case-scenario">
                      <strong>{__('Clinical question')}</strong>
                      <p>{connections[lab.id] ? __(connections[lab.id]) : ''}</p>
                    </div>
                    <References sources={lab.sources} />
                  </div>
                </>
              ) : (
                <article className="chapter-reading">
                  <div className="chapter-opener">
                    <div>
                      <div className="overline">
                        {__('Block {ordinal} · {minutes} min read', {
                          ordinal: ordinal(block.index),
                          minutes: Math.max(
                            1,
                            Math.ceil(
                              block.sections.reduce((sum, s) => sum + s.text.split(' ').length, 0) / 185,
                            ),
                          ),
                        })}
                      </div>
                      <h2 ref={title} tabIndex={-1}>{__(block.title)}</h2>
                      <p>{__(block.summary)}</p>
                    </div>
                    <img alt="" src={`./plates/${lead.id}.png`} />
                  </div>
                  <div className="chapter-systems">{block.systems.map((s) => __(s)).join('  ·  ')}</div>
                  {block.sections.map((section) => (
                    <section key={section.title}>
                      <h3>{__(section.title)}</h3>
                      <p>{__(section.text)}</p>
                    </section>
                  ))}
                  <References sources={block.sources} />
                  <div className="block-practice">
                    <h3>{__('Labs in this block')}</h3>
                    {shown?.labs.map((u) => (
                      <button key={u.id} onClick={() => choose(u.id)}>
                        {__('Lab {number} · {title}', { number: labNumber(u.id), title: __(u.title) })}
                        <ChevronRight />
                      </button>
                    ))}
                    {practiceButton && (
                      <p className="block-practice-note">
                        {__('Practice is not scored. Find this block’s landmarks without the highlight.')}
                        {practiceButton}
                      </p>
                    )}
                  </div>
                  {chapters[block.index + 1] && (
                    <button className="next-reading" onClick={() => choose(chapters[block.index + 1].id)}>
                      {__('Next reading · {title}', { title: __(chapters[block.index + 1].title) })}
                      <ArrowRight />
                    </button>
                  )}
                </article>
              )}
            </div>
            <div className="unit-actions">
              <div className={`next-action${labQuiz ? ' has-quiz' : ''}`}>
                <span>
                  <small>{lab && !labQuiz && status.score != null ? __('Your scores') : paneAction.kicker}</small>
                  {lab && !labQuiz && status.score != null ? (
                    <strong>
                      {__('Last {score} of {total} · Best {best} of {total}', {
                        score: status.score,
                        best: status.best ?? status.score,
                        total: lab.questions.length,
                      })}
                    </strong>
                  ) : (
                    <>
                      {!lab && <strong>{__(paneLab.title)}</strong>}
                      <small>{paneAction.hint}</small>
                    </>
                  )}
                </span>
                <div>
                  {labQuiz && (
                    <button className="outline" onClick={() => restart(labQuiz)}>
                      {__('Start over')}
                    </button>
                  )}
                  {lab && !labQuiz && status.score == null && !!status.step && !status.read && (
                    <button title={__('Restart lab')} aria-label={__('Restart lab')} className="outline" onClick={() => start(begin(lab))}>
                      <RotateCcw />
                    </button>
                  )}
                  {lab && (labQuiz || status.score != null || status.read) && (
                    <button className="outline" onClick={() => start(begin(lab, 'learn', status.read ? 0 : status.step))}>
                      {labQuiz && !status.read ? __('Open lab') : __('Revisit lab')}
                    </button>
                  )}
                  {lab && !labQuiz && status.score == null && !status.read && (
                    <button className="outline" onClick={() => start(begin(lab, 'quiz'))}>
                      {__('Skip to quiz')}
                    </button>
                  )}
                  {lab && !labQuiz && status.score != null && !!status.misses?.length && (
                    <button
                      className="outline"
                      title={__('All questions in a new order. You name the highlighted structures.')}
                      onClick={() => start(beginRecall(lab, status))}
                    >
                      {__('Retake quiz')}
                    </button>
                  )}
                  <button className="primary" onClick={paneAction.run}>
                    {paneAction.label}
                    <ArrowRight />
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <div className="course-zero">
            <GraduationCap />
            <h2>
              {retryMixed
                ? __('Missed course quiz questions')
                : filter === 'review' && !query
                  ? __('Nothing due for review')
                  : __('No labs to show')}
            </h2>
            <button className="outline" onClick={retryMixed ? () => start(retryMixed) : openMixed}>
              {retryMixed ? __('Retry {count} missed', { count: retryMixed.order.length }) : __('Start the course quiz')}
            </button>
          </div>
        )}
      </div>
      <div className="course-note">
        <span className="course-scope">
          <a
            href="https://github.com/anaba5is/anatomy-studio/blob/main/docs/course-map.md"
            target="_blank"
            rel="noopener noreferrer"
          >
            {__('Course map')}
          </a>
          <span>{__('Not faculty-reviewed.')}</span>
          <span>{__('Progress is saved in this browser only.')}</span>
        </span>
        <span className="course-backup">
          {backupNote && (
            <em role="status" className="backup-note">
              {backupNote}
            </em>
          )}
          <button type="button" aria-expanded={showBackup} onClick={() => setShowBackup(!showBackup)}>
            {__('Back up progress')}
            {showBackup ? <X /> : <ChevronDown />}
          </button>
          {showBackup && (
            <button type="button" onClick={exportProgress} title={__('Download study progress as JSON')}>
              <Download />
              {__('Download')}
            </button>
          )}
          {onRestore && showBackup && (
            <>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                title={__('Restore matching labs from JSON and keep other local progress')}
              >
                <Upload />
                {__('Restore')}
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={importProgress}
              />
            </>
          )}
        </span>
      </div>
    </Modal>
  );
}

function References({ sources }: { sources: { title: string; url: string }[] }) {
  useLanguage();
  const __ = useI18n();
  return (
    <div className="reading-references">
      <h3>{__('Further reading')}</h3>
      {sources.map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
          {s.title}
        </a>
      ))}
    </div>
  );
}
