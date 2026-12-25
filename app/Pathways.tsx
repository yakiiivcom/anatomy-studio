import { Picker } from './Picker';
import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";
import type { Atlas, Concept } from "./anatomy";
import { useI18n, useLanguage } from "./i18n/index";
import { pathwaysFor, routeIds } from "./pathways-data";
import "./pathways.css";

type Props = {
  atlas: Atlas;
  concept: Concept;
  onShow: (ids: string[], highlight: string[]) => void;
  onRestore: () => void;
};

export function Pathways({ atlas, concept, onShow, onRestore }: Props) {
  useLanguage();
  const __ = useI18n();
  const routes = useMemo(() => pathwaysFor(atlas, concept), [atlas, concept]);
  const [choice, setChoice] = useState(0);
  const [index, setIndex] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const route = routes[choice] ?? routes[0];
  if (!route) return null;
  const stage = index === null ? undefined : route.stages[index];
  const restore = () => {
    if (index !== null) onRestore();
    setIndex(null);
    setRevealed(false);
  };
  const show = (step: number, option = choice) => {
    const target = routes[option];
    if (!target?.stages[step]) return;
    setChoice(option);
    setIndex(step);
    setRevealed(false);
    onShow(routeIds(target), target.stages[step].ids);
  };
  const compareOnly = routes.length === 1 && route.kind === "Compare";
  return (
    <details
      className="pathways"
      onToggle={(e) => {
        if (!e.currentTarget.open) restore();
      }}
    >
      <summary>
        {compareOnly ? __("Compare left and right") : __("Explore connections")}
        {routes.length > 1 && <span>{__("{count} views", { count: routes.length })}</span>}
        <ChevronDown aria-hidden="true" />
      </summary>
      {routes.length > 1 && (
        <Picker
          label={__("Anatomy view")}
          value={String(choice)}
          onChange={value => show(0, Number(value))}
          options={routes.map((route, i) => ({ value: String(i), label: __(route.kind) + " · " + __(route.name) }))}
        />
      )}
      {routes.length === 1 && !compareOnly && (
        <strong>
          {__(route.kind)} · {__(route.name)}
        </strong>
      )}
      <p className="pathways-note">
        {route.kind === "Attachments"
          ? __("Select a stage to highlight the whole attachment bone or muscle. Exact footprints are not mapped.")
          : route.kind === "Compare"
            ? __("Select a side to highlight it in the pair. Mirrored anatomy may repeat the same shape.")
            : route.kind === "Nerve"
              ? __("Select a stage to follow the nerve and its targets. Small connecting branches may be absent.")
              : __("Select a stage to trace the direction of blood flow through these vessels.")}
      </p>
      <div className="pathways-steps">
        {route.stages.map((s, i) => (
          <button
            type="button"
            key={s.name}
            aria-pressed={index === i && !revealed}
            onClick={() => show(i)}
          >
            <span>{i + 1}</span>
            {__(s.name)}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {stage && !revealed && <p>{__(stage.text)}</p>}
        {route.lesion && (
          <div className="pathways-lesion">
            <strong>{__("Localize the lesion")}</strong>
            <p>{__(route.lesion.question)}</p>
            {revealed && <p>{__(route.lesion.result)}</p>}
            <button
              type="button"
              aria-expanded={revealed}
              onClick={() => {
                if (revealed) {
                  show(0);
                  return;
                }
                setRevealed(true);
                setIndex(0);
                onShow(routeIds(route), route.lesion!.ids);
              }}
            >
              {revealed ? __("Return to route") : __("Reveal muscle targets")}
            </button>
          </div>
        )}
      </div>
      {index !== null && (
        <button className="pathways-return" type="button" onClick={restore}>
          {__("Show all")}
        </button>
      )}
      {route.source && (
        <a
          className="ref-link"
          href={"https://teachmeanatomy.info/" + route.source}
          target="_blank"
          rel="noopener noreferrer"
        >
          TeachMeAnatomy
        </a>
      )}
    </details>
  );
}
