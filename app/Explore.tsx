import { guides, isComparison, isGuide } from './guides';
import { isThoraxFit } from './thorax-fit';
import { isEstimatedThoraxNerve } from './male-thorax-nerves';
import { earMatches } from './ear-views';
import { thoraxTopics } from './thorax-topics';
import { familiar } from './common-names';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Info,
  Mars,
  PanelLeftClose,
  Scan,
  Search,
  Undo2,
  Venus,
} from 'lucide-react';
import {
  type Atlas,
  type Concept,
  type SceneState,
  type Sex,
  SYSTEMS,
  type SystemId,
  systemName,
  edition,
} from './anatomy';
import { displayName, nearMatches, searchBySource, type SearchSource } from './discovery';
import { useElsewhere } from './search-elsewhere';
import './search.css';
import { Close, IconButton, Modal, SystemGlyph } from './controls';
import { Picker } from './Picker';
import { resolvePin } from './explorer-state';
import { boneSource } from './osteology';
import type { Region } from './studio';
import { abdomenLayers } from './abdomen-layers';
import { lowerLimbLayers, upperLimbLayers } from './limb-layers';
import { backLayers, neckLayers, pelvisLayers } from './region-layers';
import { thoraxLayers } from './thorax-layers';
import { localeFor, useI18n, useLanguage } from './i18n/index';

export type PeelRegion = 'thorax' | 'abdomen' | 'upper-limb' | 'lower-limb' | 'neck' | 'back' | 'pelvis';

export type RegionDepthState = {
  region: PeelRegion;
  depth: number;
} | null;

type PeelLayer = { title: string; summary: string };

const PEEL_CONFIG: Record<
  PeelRegion,
  { heading: string; nextTitle: string; sliderLabel: string; defaultText: string }
> = {
  thorax: {
    heading: 'Thoracic layers',
    nextTitle: 'Advance to next thoracic layer',
    sliderLabel: 'Thoracic dissection depth',
    defaultText: 'Default thorax view',
  },
  abdomen: {
    heading: 'Abdominal layers',
    nextTitle: 'Advance to next abdominal layer',
    sliderLabel: 'Abdominal dissection depth',
    defaultText: 'Default abdomen view',
  },
  'upper-limb': {
    heading: 'Upper limb layers',
    nextTitle: 'Advance to next upper limb layer',
    sliderLabel: 'Upper limb dissection depth',
    defaultText: 'Default upper limb view',
  },
  'lower-limb': {
    heading: 'Lower limb layers',
    nextTitle: 'Advance to next lower limb layer',
    sliderLabel: 'Lower limb dissection depth',
    defaultText: 'Default lower limb view',
  },
  neck: {
    heading: 'Neck layers',
    nextTitle: 'Advance to next neck layer',
    sliderLabel: 'Neck dissection depth',
    defaultText: 'Default neck view',
  },
  back: {
    heading: 'Back layers',
    nextTitle: 'Advance to next back layer',
    sliderLabel: 'Back dissection depth',
    defaultText: 'Default back view',
  },
  pelvis: {
    heading: 'Pelvic layers',
    nextTitle: 'Advance to next pelvic layer',
    sliderLabel: 'Pelvic dissection depth',
    defaultText: 'Default pelvis view',
  },
};

function RegionLayerPeel({
  region,
  layers,
  depth,
  onChange,
}: {
  region: PeelRegion;
  layers: readonly PeelLayer[];
  depth?: number;
  onChange: (depth?: number) => void;
}) {
  const __ = useI18n();
  if (!layers.length) return null;
  const cfg = PEEL_CONFIG[region];
  return (
    <div className="thorax-peel" role="group" aria-label={__(cfg.heading)}>
      <div className="thorax-peel-head">
        <span>{__(cfg.heading)}</span>
        <span>{depth === undefined ? 0 : depth + 1} / {layers.length}</span>
      </div>
      <span className="thorax-peel-name" aria-live="polite">
        {depth === undefined ? __(cfg.defaultText) : layers[depth].title}
      </span>
      <input
        type="range"
        min={0}
        max={layers.length}
        step={1}
        value={depth === undefined ? 0 : depth + 1}
        aria-label={__(cfg.sliderLabel)}
        aria-valuetext={
          depth !== undefined
            ? __('{current} of {total}, {title}', { current: depth + 1, total: layers.length, title: layers[depth].title })
            : __(cfg.defaultText)
        }
        onChange={(e) =>
          onChange(e.currentTarget.value === '0' ? undefined : Number(e.currentTarget.value) - 1)
        }
      />
      {depth !== undefined && <small>{layers[depth]?.summary}</small>}
      <div className="thorax-peel-actions">
        <button
          type="button"
          disabled={depth === undefined}
          onClick={() => onChange(depth ? depth - 1 : undefined)}
        >
          {__('Back')}
        </button>
        <button
          type="button"
          disabled={depth === layers.length - 1}
          onClick={() => onChange(depth === undefined ? 0 : Math.min(layers.length - 1, depth + 1))}
        >
          {depth === undefined ? __('Start') : __('Deeper')}
        </button>
        <button type="button" disabled={depth === undefined} onClick={() => onChange(undefined)}>
          {__('Restore')}
        </button>
      </div>
    </div>
  );
}

type LayerProps = {
  atlas: Atlas;
  sex: Sex;
  bones: boolean;
  switchBones: (value: boolean) => void;
  systems: SystemId[];
  regions: Region[];
  activeRegion?: string;
  thoraxTarget?: string;
  onThoraxTarget: (id: string) => void;
  openEar: () => void;
  lungLayer: NonNullable<SceneState['lungLayer']>;
  setLungLayer: (layer: NonNullable<SceneState['lungLayer']>) => void;
  regionDepth: RegionDepthState;
  setRegionDepth: (region: PeelRegion, depth?: number) => void;
  collapsed: boolean;
  setSex: (s: Sex) => void;
  toggle: (id: SystemId, solo: boolean) => void;
  setRegion: (r?: Region) => void;
  preset: (id: string) => void;
  selectedPreset: string;
  onClose: () => void;
  onInfo: () => void;
  soloSystem?: SystemId;
  altered: boolean;
  showAll: () => void;
  hidden: number;
  restore: () => void;
  visibleCount: number;
  skinOpacity: number;
  setSkinOpacity: (value: number) => void;
  regionTab: boolean;
  setTab: (tab: boolean) => void;
  modal?: boolean;
};

export function ModelPicker({ sex, setSex }: { sex: Sex; setSex: (model: Sex) => void }) {
  const __ = useI18n();
  return (
    <div className="body-picker" role="group" aria-label={__('Anatomy model')}>
      {(['male', 'female'] as const).map((s) => (
        <button
          key={s}
          aria-pressed={s === sex}
          aria-label={edition(s).label}
          title={edition(s).label}
          onClick={() => setSex(s)}
        >
          {s === 'male' ? <Mars aria-hidden="true" /> : <Venus aria-hidden="true" />}
          <span className="body-label">{edition(s).label}</span>
        </button>
      ))}
    </div>
  );
}

export function Layers({
  atlas,
  sex,
  bones,
  switchBones,
  systems,
  regions,
  activeRegion,
  thoraxTarget,
  onThoraxTarget,
  openEar,
  lungLayer,
  setLungLayer,
  regionDepth,
  setRegionDepth,
  collapsed,
  setSex,
  toggle,
  setRegion,
  preset,
  selectedPreset,
  onClose,
  onInfo,
  soloSystem,
  altered,
  showAll,
  hidden,
  restore,
  visibleCount,
  skinOpacity,
  setSkinOpacity,
  regionTab,
  setTab,
  modal,
}: LayerProps) {
  const lang = useLanguage();
  const __ = useI18n();
  const counts = useMemo(() => {
    const c = new Map<SystemId, number>();
    for (const p of atlas.parts) if (!isGuide(p.id)) c.set(p.system, (c.get(p.system) ?? 0) + 1);
    return c;
  }, [atlas]);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = list.current;
    if (!el || collapsed) return;
    const current = el.querySelector('.region-row[aria-pressed="true"]');
    if (current) current.parentElement?.scrollIntoView({ block: 'nearest' });
    else el.scrollTop = 0;
  }, [sex, regionTab, collapsed, activeRegion, regionDepth?.depth]);
  const fitted = selectedPreset !== 'native';
  const guideActive = !!activeRegion?.startsWith('guide-');
  // Specialist choices stay folded away until one of them shapes the view.
  const special = bones || guideActive;
  const [more, setMore] = useState(special);
  useEffect(() => {
    if (special) setMore(true);
  }, [special]);
  const regionTitle = guides.find((g) => g.id === activeRegion)?.title ?? regions.find((r) => r.id === activeRegion)?.title;
  const showing = soloSystem ? __('{name} only', { name: systemName(soloSystem) })
    : regionTitle ? __('{name} only', { name: regionTitle })
    : visibleCount === 0 ? __('Every system is hidden.')
      : sex === 'female' && selectedPreset === 'organs' ? __('Skull and teeth hidden.')
      : sex === 'female' && selectedPreset === 'native' ? __('No fitted jaws or gums.')
      : altered ? __('Some systems are hidden.') : __('Choose a system to see it alone.');
  const peelLayers: Record<PeelRegion, readonly PeelLayer[]> = {
    thorax: thoraxLayers(sex),
    abdomen: abdomenLayers(sex),
    'upper-limb': upperLimbLayers(sex),
    'lower-limb': lowerLimbLayers(sex),
    neck: neckLayers(sex),
    back: backLayers(sex),
    pelvis: pelvisLayers(sex),
  };
  return (
    <aside
      className={`layers panel ${collapsed ? 'collapsed' : ''}`}
      role={modal ? 'dialog' : undefined}
      aria-modal={modal || undefined}
      aria-label={__('Anatomical layers')}
    >
      <div className="model-row">
        <ModelPicker sex={sex} setSex={setSex} />
        <IconButton title={__('Close layers')} className="collapse" onClick={onClose}>
          <PanelLeftClose />
        </IconButton>
      </div>
      {bones ? (
        <>
          <button className="bone-note" onClick={onInfo}>
            <Info />
            <span>
              Visible Human Female <small>{__('143 structures · Incomplete elbows')}</small>
            </span>
          </button>
          <div className="system-list bone-list" tabIndex={0} aria-label={__('Skeletal regions')}>
            <button onClick={() => setRegion()} aria-pressed={!activeRegion}>
              <Scan />
              {__('Entire skeleton')} <small>{atlas.parts.length}</small>
            </button>
            {regions.map((r) => (
              <button key={r.id} aria-pressed={r.id === activeRegion} onClick={() => setRegion(r)}>
                <SystemGlyph id="skeletal" />
                {r.title}
                <small>{r.elements.length}</small>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="tabs">
            <button aria-pressed={!regionTab} onClick={() => setTab(false)}>
              {__('Systems')}
            </button>
            <button aria-pressed={regionTab} onClick={() => setTab(true)}>
              {__('Regions')}
            </button>
          </div>
          {!regionTab && (
            <div className="presets">
              <span>{__('Preset')}</span>
              <label>
                <Picker
                  label={__('Layer preset')}
                  value={selectedPreset}
                  onChange={preset}
                  options={[
                    { value: 'default', label: __('Standard view') },
                    { value: 'all', label: __('Every system') },
                    { value: 'organs', label: __('Internal organs') },
                    { value: 'skeleton', label: __('Skeleton') },
                    { value: 'vascular', label: __('Blood vessels') },
                    { value: 'native', label: __('Native only') },
                    ...(selectedPreset === 'custom' ? [{ value: 'custom', label: __('Custom layers'), disabled: true }] : []),
                    ...(selectedPreset === 'region' ? [{
                      value: 'region', label: regions.find((r) => r.id === activeRegion)?.title ?? __('3D diagram'), disabled: true,
                    }] : []),
                  ]}
                />
                <ChevronDown aria-hidden="true" />
              </label>
              <IconButton
                title={visibleCount > 0 ? __('Hide all') : __('Show all')}
                onClick={() => preset(visibleCount > 0 ? 'none' : 'all')}
              >
                {visibleCount > 0 ? <EyeOff /> : <Eye />}
              </IconButton>
            </div>
          )}
          {regionTab ? (
            <button className={`region-all ${!activeRegion ? 'selected' : ''}`} onClick={() => setRegion()}>
              <Scan />
              {__('Whole body')}
              {!activeRegion && <Check />}
            </button>
          ) : (
            <div className="systems-hint">
              <span role="status">{showing}</span>
              {altered && (
                <button onClick={showAll} title={__('Return to whole body')}>{__('Show all')}</button>
              )}
            </div>
          )}
          <div className="system-list" ref={list} tabIndex={0} aria-label={regionTab ? __('Regions') : __('Systems')}>
            {regionTab
              ? regions.map((r) => (
                  <div key={r.id}>
                    <button
                      className="region-row"
                      aria-pressed={activeRegion === r.id}
                      onClick={() => setRegion(r)}
                    >
                      <img src={`./plates/${sex}-${r.id}.png`} alt="" loading="lazy" />
                      <span>
                        <strong>{r.title}</strong>
                        <small>{fitted ? r.description : __('Native only · {count} source structures', { count: r.elements.length })}</small>
                      </span>
                      <ChevronRight />
                    </button>
                    {activeRegion === 'thorax' && r.id === 'thorax' && sex === 'male' && fitted && (
                      <div className="thorax-topics">
                        <label>{__('Inspect in thorax')}
                          <Picker
                            label={__('Inspect in thorax')}
                            value={thoraxTarget ?? ''}
                            onChange={onThoraxTarget}
                            options={[
                              { value: '', label: __('Choose a structure') },
                              ...thoraxTopics.map(t => ({
                                value: t.id,
                                label: t.title,
                                group: t.modeled ? __('Reconstructed surfaces') : __('Illustrative overlays'),
                              })),
                            ]}
                          />
                        </label>
                        <small>{__('{modeled} reconstructed topics and {diagram} diagram-only topics. Positions are approximate.', { modeled: thoraxTopics.filter(t => t.modeled).length, diagram: thoraxTopics.filter(t => !t.modeled).length })}</small>
                      </div>
                    )}
                    {!bones && activeRegion === r.id && r.id in peelLayers && (
                      <RegionLayerPeel
                        region={r.id as PeelRegion}
                        layers={peelLayers[r.id as PeelRegion]}
                        depth={regionDepth?.region === r.id ? regionDepth.depth : undefined}
                        onChange={(depth) => setRegionDepth(r.id as PeelRegion, depth)}
                      />
                    )}
                  </div>
                ))
              : SYSTEMS.map(({ id }) => {
                    const count = counts.get(id);
                    if (!count) return null;
                    const name = systemName(id),
                      on = systems.includes(id);
                    return (
                      <div className={`system-row ${on ? 'enabled' : ''}`} key={id}>
                        <button
                          className="system-name"
                          onClick={() => toggle(id, true)}
                          aria-pressed={soloSystem === id}
                          title={soloSystem === id ? __('Show all systems') : __('Show only {name} ({count} {unit})', { name, count, unit: count === 1 ? __('part') : __('parts') })}
                        >
                          <SystemGlyph id={id} />
                          <span>{name}</span>
                        </button>
                        <IconButton title={on ? __('Hide {name}', { name }) : __('Show {name}', { name })} active={on} onClick={() => toggle(id, false)}>
                          {on ? <Eye /> : <EyeOff />}
                        </IconButton>
                      </div>
                    );
                  })}
          </div>
        </>
      )}
      {!bones && fitted && activeRegion === 'lungs' && (
        <div className="organ-shortcuts" role="group" aria-label={__('Lung layers')}>
          {(['Surfaces', 'Branches', 'Both'] as const).map((layer) => (
            <button key={layer} aria-pressed={layer === lungLayer} onClick={() => setLungLayer(layer)}>
              {__(layer)}
            </button>
          ))}
        </div>
      )}
      {hidden > 0 && (
        <footer className="layer-foot">
          <button className="restore" onClick={restore}>
            <Undo2 />
            {__('Show all ({count} hidden)', { count: hidden })}
          </button>
        </footer>
      )}
      <div className="layer-more">
        <button
          type="button"
          className="layer-more-toggle"
          aria-expanded={more}
          aria-controls="layer-more"
          onClick={() => setMore(!more)}
        >
          {__('More layer options')} <ChevronDown aria-hidden="true" />
        </button>
        {more && (
          <div id="layer-more" className="layer-more-body">
            {sex === 'female' && (
              <div className="female-mode" role="group" aria-label={__('Female data source')}>
                <button onClick={() => switchBones(false)} aria-pressed={!bones}>
                  {__('Full atlas')}
                </button>
                <button onClick={() => switchBones(true)} aria-pressed={bones}>
                  {__('CT skeleton')}
                </button>
              </div>
            )}
            {sex === 'male' && selectedPreset !== 'native' && (
              <label className="guide-choice">
                <span>{__('3D diagrams')}</span>
                <Picker
                  label={__('Anatomy diagrams and source comparisons')}
                  value={activeRegion?.startsWith('guide-') ? activeRegion : ''}
                  onChange={value => value === 'ear' ? openEar() : setRegion(guides.find(g => g.id === value))}
                  options={[
                    { value: '', label: __('Choose a topic') },
                    { value: 'ear', label: __('Middle and inner ear'), group: __('Focused anatomy') },
                    ...guides.map(g => ({
                      value: g.id,
                      label: g.title,
                      group: isComparison(g.target.id) ? __('BodyParts3D 4.3 comparisons') : __('Teaching diagrams'),
                    })),
                  ]}
                />
              </label>
            )}
            {!bones && systems.includes('integumentary') && systems.length > 1 && (
              <label className="opacity-control">
                {__('Skin')}
                <input
                  type="range"
                  min="0"
                  max="45"
                  value={Math.round(100 * skinOpacity)}
                  aria-label={__('Body surface opacity')}
                  onChange={(e) => setSkinOpacity(Number(e.currentTarget.value) / 100)}
                />
                <output>{Math.round(100 * skinOpacity)}%</output>
              </label>
            )}
            <p className="layer-count">
              {__('{count} {unit} visible', {
                count: visibleCount.toLocaleString(localeFor(lang)),
                unit: visibleCount === 1 ? __('part') : __('parts'),
              })}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}

export function SearchDialog({
  atlas,
  pins,
  history,
  includeEar,
  filtered,
  onSelect,
  onOpenElsewhere,
  onQuizPins,
  onCopySpotter,
  onClose,
}: {
  atlas: Atlas;
  pins: Concept[];
  history: Concept[];
  includeEar: boolean;
  /** The catalogue is limited to native structures. */
  filtered?: boolean;
  onSelect: (c: Concept) => void;
  /** Open a structure in a full model, given by its shared-link key. */
  onOpenElsewhere: (sex: Sex, key: string) => void;
  onQuizPins?: () => void;
  onCopySpotter?: () => void;
  onClose: () => void;
}) {
  const lang = useLanguage();
  const __ = useI18n();
  const [query, setQuery] = useState('');
  const [row, setRow] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<SearchSource>('all');
  const [filtering, setFiltering] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const recent = useMemo(() => {
    const items: Concept[] = [];
    for (let i = history.length - 1; i >= 0 && items.length < 3; i--) {
      const item = history[i];
      if (item.id.startsWith('SYS:') || items.some(c => c.id === item.id)) continue;
      const current = resolvePin(atlas, item);
      if (current && !items.some(c => c.id === current.id)) items.push(current);
    }
    return items;
  }, [atlas, history]);
  const matches = useMemo(() => {
    const found = searchBySource(atlas, query, sourceFilter, bookmarked ? pins : undefined);
    if (!query.trim() && !bookmarked && sourceFilter === 'all' && recent.length) {
      return [...recent, ...found.filter(c => !recent.some(item => item.id === c.id))];
    }
    return includeEar && !bookmarked && (sourceFilter === 'all' || sourceFilter === 'registered')
      ? [...earMatches(query), ...found]
      : found;
  }, [atlas, query, bookmarked, pins, includeEar, sourceFilter, recent]);
  useEffect(() => {
    list.current?.children[row]?.scrollIntoView({ block: 'nearest' });
  }, [row, query, bookmarked, sourceFilter]);
  const skeleton = atlas.version === boneSource.dataset;
  const here: Sex = atlas.sex ?? (skeleton ? 'female' : 'male');
  const other: Sex = here === 'male' ? 'female' : 'male';
  const missed = !matches.length && !bookmarked && sourceFilter === 'all' && query.trim().length > 2 ? query.trim() : null;
  const ear = useMemo(() => missed && !includeEar ? earMatches(missed)[0] : undefined, [missed, includeEar]);
  const elsewhere = useElsewhere(ear ? null : missed, skeleton || filtered ? here + ',' + other : other);
  const near = useMemo(
    () => missed && elsewhere?.status === 'absent' ? nearMatches(atlas, missed) : [],
    [atlas, missed, elsewhere?.status],
  );
  const partOf = useMemo(() => new Map(atlas.parts.map(p => [p.id, p])), [atlas]);
  // The system of the largest piece. An organ can contain a long vessel tree, so
  // a vessel only counts when the structure also starts with one.
  const mainSystem = (c: Concept): SystemId | undefined => {
    const size = (id: string) => {
      const [low, high] = partOf.get(id)?.bounds ?? [[0, 0, 0], [0, 0, 0]];
      return Math.hypot(...low.map((v, i) => high[i] - v));
    };
    const largest = partOf.get(c.elements.reduce((best, id) => (size(id) > size(best) ? id : best), c.elements[0]));
    const part = largest?.system === 'arterial' || largest?.system === 'venous' ? partOf.get(c.elements[0]) : largest;
    return part?.system;
  };
  const label = (c: Concept) => displayName(c.name) + '|' + (familiar(c.name, c.id).label ?? '');
  const repeated = useMemo(() => {
    const seen = new Set<string>(), twice = new Set<string>();
    for (const c of matches) (seen.has(label(c)) ? twice : seen).add(label(c));
    return twice;
  }, [matches, lang]);
  // Codes help only a reader who typed one, or two results with the same name.
  const byCode = /^(?:fma|fj|hra|bh|vhf|bp43|za|fit)[\s:_]*\w*\d|:/i.test(query.trim());
  const kind = (c: Concept) => {
    if (c.id.startsWith('ZA:ear-')) return __('Ear study');
    if (isThoraxFit(c.id) || isEstimatedThoraxNerve(c.id)) return __('Reconstructed · Approximate');
    if (isComparison(c.id)) return __('Source comparison');
    if (isGuide(c.id)) return __('Illustrative 3D guide');
    const system = mainSystem(c);
    return system ? systemName(system) : '';
  };
  // One everyday name is enough. The sides and parts below it would only repeat it.
  const named = useMemo(() => {
    const seen = new Set<string>();
    return new Set(matches.filter((c) => {
      const common = familiar(c.name, c.id).label;
      if (!common || (seen.has(common) && !common.startsWith('Part of'))) return false;
      seen.add(common);
      return true;
    }));
  }, [matches, lang]);
  const detail = (c: Concept) => [
    named.has(c) && familiar(c.name, c.id).label,
    c.id.startsWith('MUSCLE:') && __('Both heads'),
    (byCode || repeated.has(label(c))) && (c.id.startsWith('GROUP:') ? __('{count} parts', { count: c.elements.length }) : c.id),
  ].filter(Boolean).join(' · ');
  const found = elsewhere?.status === 'found' ? elsewhere : undefined;
  const filterable = matches.length > 0 || filtering || sourceFilter !== 'all';
  const openMiss = () => {
    if (ear) onSelect(ear);
    else if (elsewhere?.status === 'found') onOpenElsewhere(elsewhere.sex, elsewhere.key);
  };
  return (
    <Modal kind="search-modal" label={__('Find anatomy')} onClose={onClose}>
      <div className="search-input">
        <Search />
        <input
          type="search"
          ref={input}
          data-autofocus
          placeholder={bookmarked ? __('Search saved structures') : __('Try kneecap or ACL')}
          value={query}
          aria-label={__('Search named anatomical structures')}
          autoComplete="off"
          role="combobox"
          aria-expanded="true"
          aria-controls="suggestions"
          aria-activedescendant={matches.length ? `suggestion-${row}` : undefined}
          onChange={(e) => {
            setQuery(e.target.value);
            setRow(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              if (matches.length)
                setRow((row + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
            }
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && matches[row]) {
              e.preventDefault();
              onSelect(matches[row]);
            } else if (e.key === 'Enter' && !e.nativeEvent.isComposing && !matches.length) {
              e.preventDefault();
              openMiss();
            }
          }}
        />
        {query && (
          <button type="button" className="quiet search-clear" onClick={() => {
            setQuery('');
            setRow(0);
            input.current?.focus();
          }}>{__('Clear')}</button>
        )}
        <Close onClick={onClose} label={__('Close search')} />
      </div>
      {(filterable || pins.length > 0) && (
        <div className="search-subhead">
          {filterable && (!filtering && sourceFilter === 'all' ? (
            <button type="button" className="search-source" onClick={() => setFiltering(true)}>{__('Filter by source')}</button>
          ) : <Picker
            label={__('Filter by source')}
            value={sourceFilter}
            onChange={(value) => {
              setSourceFilter(value as SearchSource);
              setRow(0);
            }}
            options={[
              { value: 'all', label: __('All sources') },
              { value: 'native', label: __('Native and mirrored') },
              { value: 'registered', label: __('Registered') },
              { value: 'approximate', label: __('Approximate') },
              ...(includeEar ? [{ value: 'diagrams', label: __('Diagrams') }] : []),
            ]}
          />)}
          {pins.length > 0 && (
            <button
              type="button"
              className="search-saved"
              aria-pressed={bookmarked}
              onClick={() => {
                setRow(0);
                setBookmarked(!bookmarked);
              }}
            >
              <Bookmark aria-hidden="true" /> {__('Saved · {count}', { count: pins.length })}
            </button>
          )}
        </div>
      )}
      {bookmarked && pins.length > 0 && (onQuizPins || onCopySpotter) && (
        <div className="saved-spotter-bar">
          {onQuizPins && (
            <button type="button" className="primary" onClick={onQuizPins}>
              {__('Quiz saved ({count})', { count: pins.length })}
            </button>
          )}
          {onCopySpotter && (
            <button type="button" className="outline" onClick={onCopySpotter}>
              {__('Copy spotter link')}
            </button>
          )}
        </div>
      )}
      {!matches.length && missed && (
        <div className="search-miss">
          {ear ? <>
            <p role="status">{__('Not in this view. The ear study has it, on a separate male reference.')}</p>
            <div className="results">
              <button type="button" data-active onClick={openMiss}>
                <SystemGlyph id="sensory" />
                <span className="result-name">{displayName(ear.name)}</span>
                <span className="result-kind">{__('Open ear study')}</span>
              </button>
            </div>
          </> : found ? <>
            <p role="status">{found.sex !== here
              ? __('Not on the {here} model. The {found} model has it.', {
                  here: edition(here).label.toLowerCase(),
                  found: edition(found.sex).label.toLowerCase(),
                })
              : skeleton ? __('The CT skeleton has bones only. The full atlas has it.')
                : __('Hidden in this view. Native only shows a single source.')}</p>
            <div className="results">
              <button type="button" data-active onClick={openMiss}>
                {found.system ? <SystemGlyph id={found.system} /> : <Search aria-hidden="true" />}
                <span className="result-name">{displayName(found.concept.name)}</span>
                <span className="result-kind">
                  {found.sex !== here ? __('Switch to {label}', { label: edition(found.sex).label }) : skeleton ? __('Switch to full atlas') : __('Show all')}
                </span>
              </button>
            </div>
          </> : elsewhere?.status === 'absent' ? <>
            <p role="status">{__('Not in this atlas yet.')} {near.length ? __('These are close:') : __('Check the spelling, or try another name.')}</p>
            {near.length > 0 && <div className="results">
              {near.map(c => {
                const system = mainSystem(c);
                return (
                  <button type="button" key={c.id} onClick={() => onSelect(c)}>
                    {system && <SystemGlyph id={system} />}
                    <span className="result-name">{displayName(c.name)}</span>
                    <span className="result-kind">{kind(c)}</span>
                  </button>
                );
              })}
            </div>}
          </> : <p role="status">{elsewhere?.status === 'unknown'
            ? __('Not on the {here} model. The {other} model could not be checked.', {
                here: edition(here).label.toLowerCase(),
                other: edition(other).label.toLowerCase(),
              })
            : __('Checking the {other} model.', { other: edition(other).label.toLowerCase() })}</p>}
        </div>
      )}
      {!matches.length && !missed && (
        <div className="empty">
          <p role="status">{bookmarked ? __('No saved structures match.')
              : sourceFilter !== 'all' ? __('No matches in this source.')
                : __('No structures match your search.')}</p>
          {(bookmarked || sourceFilter !== 'all') && (
            <button className="search-all" onClick={() => {
              setBookmarked(false);
              setSourceFilter('all');
              setRow(0);
              input.current?.focus();
            }}>{__('Search all structures')}</button>
          )}
        </div>
      )}
      <div className="results" id="suggestions" role="listbox" ref={list}>
        {matches.map((c, i) => (
          <button
            role="option"
            tabIndex={-1}
            aria-selected={row === i}
            id={`suggestion-${i}`}
            key={c.id + '-' + i}
            onClick={() => onSelect(c)}
          >
            <SystemGlyph id={c.id.startsWith('ZA:ear-') ? 'sensory' : mainSystem(c) ?? 'connective'} />
            <span className="result-name">
              {displayName(c.name)}
              {detail(c) && ' '}
              {detail(c) && <small>{detail(c)}</small>}
            </span>
            <span className="result-kind">
              {recent.includes(c) && !bookmarked && !query.trim() && sourceFilter === 'all'
                ? __('Recent') : kind(c)}
            </span>
          </button>
        ))}
      </div>
      <div className="dialog-foot">
        <span>
          {atlas.version === boneSource.dataset ? boneSource.dataset : edition(atlas.sex ?? 'male').dataset}
        </span>
        {(matches.length > 0 || ear || found) && (
          <span className="search-keys">
            {matches.length > 1 && <><kbd>↑</kbd><kbd>↓</kbd> {__('Navigate')}</>}
            <kbd>↵</kbd> {__('Open')}
          </span>
        )}
      </div>
    </Modal>
  );
}
