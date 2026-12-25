import { Picker } from './Picker';
import { useState } from "react";
import { useI18n, useLanguage } from "./i18n/index";
import models from "./sparc.json";

export function SparcView({ cardiac, right }: { cardiac: boolean; right: boolean }) {
  useLanguage();
  const __ = useI18n();
  const [side, setSide] = useState<"left" | "right">(right ? "right" : "left");
  const [donor, setDonor] = useState(false);
  const [angle, setAngle] = useState(35);
  const [subject, setSubject] = useState("male");
  const options = [
    {
      key: "male",
      name: side === "left" ? __("Male · f001") : __("Male · f010"),
      data: side === "left" ? models.f001.left : models.f010.right,
    },
    { key: "f007", name: __("Male · f007"), data: models.f007[side] },
    { key: "f018", name: __("Female · f018"), data: models.f018[side] },
    ...(side === "left" ? [{ key: "f006", name: __("Female · f006"), data: models.f006.left }] : []),
  ];
  const current = options.find((o) => o.key === subject) ?? options[0];
  const sample = donor ? current.data : models.M000[side];
  const { trunk, branch } = cardiac ? models.M000[side].cardiac : sample.recurrent;
  const points: Record<string, number[]> = sample.points;
  const origin = points[branch[0]];
  const radians = (angle * Math.PI) / 180;
  const radius = Math.max(
    ...[...trunk, ...branch].map((i) => Math.hypot(...points[i].map((v, j) => v - origin[j]))),
  );
  function project(i: number) {
    const [x, y, z] = points[i].map((v, j) => ((v - origin[j]) * 119) / radius);
    return [130 + x * Math.cos(radians) - y * Math.sin(radians), 130 - z];
  }
  const line = (ids: number[]) => ids.map((i) => project(i).join(",")).join(" ");
  const target = cardiac ? __("Cardiac branch") : __("Recurrent laryngeal nerve");
  return (
    <details className="members sparc">
      <summary>
        {cardiac ? __("Explore SPARC · Deep cardiac branches") : __("Explore SPARC · Recurrent laryngeal nerves")}
      </summary>
      <div className="sparc-options">
        {(["left", "right"] as const).map((s) => (
          <button
            key={s}
            aria-pressed={side === s}
            onClick={() => {
              if (s === "right" && subject === "f006") setSubject("f018");
              setSide(s);
            }}
          >
            {s === "left" ? __("Left") : __("Right")}
          </button>
        ))}
      </div>
      {!cardiac && (
        <div className="sparc-options">
          <button aria-pressed={!donor} onClick={() => setDonor(false)}>
            {__("Virtual path")}
          </button>
          <button aria-pressed={donor} onClick={() => setDonor(true)}>
            {__("Donor segment")}
          </button>
        </div>
      )}
      {donor && (
        <label>
          {__("Source · {count} points", { count: branch.length })}
          <Picker
            label={__("Donor source")}
            value={current.key}
            onChange={setSubject}
            options={options.map(o => ({ value: o.key, label: o.name }))}
          />
        </label>
      )}
      <svg
        viewBox="0 0 260 260"
        role="img"
        aria-label={__("{side} {target} and adjacent vagus trunk, {kind}", {
          side: __(side),
          target,
          kind: donor ? __("donor segment") : __("virtual model"),
        })}
      >
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline stroke="#8ac4ed" strokeWidth="5" points={line(trunk)} />
          <polyline stroke="#ffb568" strokeWidth="3" points={line(branch)} />
        </g>
        {(donor ? [branch[0]] : branch).map((i) => (
          <circle
            key={i}
            cx={project(i)[0]}
            cy={project(i)[1]}
            r={i === branch[0] ? 4 : 2.5}
            fill={i === branch[0] ? "white" : "#ffb568"}
          />
        ))}
      </svg>
      <label>
        {__("Rotate view · {angle}°", { angle })}
        <input
          type="range"
          min="0"
          max="360"
          value={angle}
          onChange={(e) => setAngle(e.currentTarget.valueAsNumber)}
        />
      </label>
      <p>
        {cardiac
          ? __("Blue shows the vagus trunk. Orange traces the cardiac branch from the white junction.")
          : __("Blue shows the vagus trunk. Orange traces the recurrent laryngeal nerve from the white junction.")}
      </p>
      <p>
        {donor
          ? subject === "male"
            ? __("{name}. This segment ends where the source labeling stops. It cannot establish the full route to the larynx. Switching sides also switches donors.", { name: current.name })
            : __("{name}. This segment ends where the source labeling stops. It cannot establish the full route to the larynx.", { name: current.name })
          : cardiac
            ? __("Virtual model M000. This branch leads toward the deep cardiac plexus. The network itself is omitted.")
            : __("Virtual model M000. The branch follows a literature-based route. Compare the turn on each side.")}
      </p>
      <p>
        {__("Each view fits its own source coordinates. Lines connect source points and do not show nerve thickness.")}
      </p>
      <a
        className="ref-link"
        href="https://doi.org/10.26275/tjzi-muqm"
        target="_blank"
        rel="noopener noreferrer"
      >
        {__("Lin et al. · SPARC 426 v7 · CC BY 4.0")}
      </a>
    </details>
  );
}
