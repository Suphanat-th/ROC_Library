import { HUNT, HUNT_COUNT, MAPS } from "@/data/awakening";
import MonsterPicture from "@/app/monsters/components/MonsterPicture";
import QuestMap from "./QuestMap";

/** Pictures the site has for the old monster list (the others are drawn from their sprite or left blank). */
const GIFS = new Set([1754]);

/** The Stone of Darkness Monster Hunt: what to hunt and where. The game counts the kills itself. */
export default function HuntList() {
  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {HUNT.map((m) => (
          <li key={m.id} className="flex flex-col items-center gap-1 rounded-xl bg-base-200 p-3 text-center">
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg bg-base-100">
              <MonsterPicture
                sprite={m.sprite}
                size={null}
                gif={GIFS.has(m.id) ? `/assets/images/monsterDb/${m.id}.gif` : null}
                effects={[]}
                pose={0}
                direction={0}
                alt={m.name}
                box={64}
                lazy
              />
            </div>
            <p className="text-sm font-bold text-base-content">{m.name}</p>
            <p className="text-2xl font-black tabular-nums leading-none text-primary">×{HUNT_COUNT}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm text-base-content/70">พบได้ใน Odin Shrine ทั้ง 3 แผนที่ เกมนับจำนวนให้เองในหน้าเควส</p>
      <div className="grid max-w-xl grid-cols-3 gap-2">
        {[MAPS.odin1, MAPS.odin2, MAPS.odin3].map((map) => (
          <QuestMap key={map.code} map={map} pins={[]} />
        ))}
      </div>
    </div>
  );
}
