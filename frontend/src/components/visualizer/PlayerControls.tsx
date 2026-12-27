import { SPEEDS, type usePlayer } from "../../hooks/usePlayer";

type Player = ReturnType<typeof usePlayer>;

interface Props {
  player: Player;
  total: number;
}

const btn =
  "rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800";

export default function PlayerControls({ player, total }: Props) {
  const { index, playing, speed, setSpeed, goTo, next, prev, first, end, toggle } = player;
  return (
    <div role="group" aria-label="Step controls" className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={first} disabled={index === 0} aria-label="First step">⏮</button>
        <button type="button" className={btn} onClick={prev} disabled={index === 0} aria-label="Previous step">◀</button>
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          {playing ? "⏸ Pause" : "▶ Play"}
        </button>
        <button type="button" className={btn} onClick={next} disabled={index >= total - 1} aria-label="Next step">▶</button>
        <button type="button" className={btn} onClick={end} disabled={index >= total - 1} aria-label="Last step">⏭</button>

        <label className="ml-auto flex items-center gap-2 text-sm">
          Speed
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900"
          >
            {SPEEDS.map((s, i) => (
              <option key={s.label} value={i}>{s.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={Math.max(0, total - 1)}
          value={index}
          onChange={(e) => goTo(Number(e.target.value))}
          aria-label="Step"
          aria-valuetext={`Step ${index + 1} of ${total}`}
          className="w-full accent-indigo-600"
        />
        <span className="shrink-0 text-sm font-medium tabular-nums" aria-hidden="true">
          {index + 1} / {total}
        </span>
      </div>
    </div>
  );
}
