import { Bone, Panel, bones as times } from "./Bone";

/* The Skeletons shown while moving to another Tool. Every page carries them, so there are only a few shapes, one for
   each kind of Tool, rather than one drawing for each. */

export type Shape = "calc" | "cards" | "map" | "list" | "form";

const SHAPES: Record<string, Shape> = {
  "/": "list",
  "/aspd-calc": "calc",
  "/calc-bp": "calc",
  "/cast-calc": "calc",
  "/status": "calc",
  "/skill": "calc",
  "/refine": "calc",
  "/monsters": "cards",
  "/monsterx3": "cards",
  "/mvp": "cards",
  "/patch-convert": "cards",
  "/5thAnvs/rewards": "cards",
  "/5thAnvs/guarantee": "cards",
  "/muad": "cards",
  "/facewormnest-guide": "map",
  "/jittlebug": "map",
  "/toyfactory-guide": "map",
  "/costume": "map",
  "/endless-tower": "list",
  "/central-lab": "list",
  "/lumina": "list",
  "/lumina/shop": "list",
  "/awakening": "list",
  "/5thAnvs": "list",
  "/random-scroll": "list",
  "/donate": "form",
  "/say-something": "form",
  "/member/login": "form",
  "/member/forgot": "form",
  "/member/set-password": "form",
};

export const shapeOf = (path: string): Shape => SHAPES[path] ?? "list";

/** The Tools that have an Arrival effect: those players reach, except Home and MUAD, which have entrances of their own. */
export const hasArrival = (path: string) => path in SHAPES && path !== "/" && path !== "/muad";

const BODY: Record<Shape, React.ReactNode> = {
  calc: (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <div className="space-y-5">
        {times(3, (i) => (
          <Panel key={i}>
            <Bone className="h-6 w-40" />
            <div className="grid gap-3 sm:grid-cols-2">
              <Bone className="h-12" />
              <Bone className="h-12" />
            </div>
          </Panel>
        ))}
      </div>
      <Panel className="self-start">
        <Bone className="h-5 w-24" />
        <Bone className="h-24 w-52 max-w-full" />
        <Bone className="h-3" />
        <Bone className="h-10" />
      </Panel>
    </div>
  ),
  cards: (
    <>
      <Panel className="mb-5">
        <Bone className="h-11" />
        <Bone className="h-8 w-72 max-w-full" />
      </Panel>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {times(8, (i) => (
          <Panel key={i}>
            <Bone className="h-24" />
            <Bone className="h-5 w-3/4" />
            <Bone className="h-4 w-1/2" />
          </Panel>
        ))}
      </div>
    </>
  ),
  map: (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <Bone className="h-[60svh] min-h-80" />
      <Panel className="self-start">
        <Bone className="h-5 w-28" />
        {times(6, (i) => (
          <Bone key={i} className="h-8" />
        ))}
      </Panel>
    </div>
  ),
  list: (
    <div className="space-y-4">
      <Bone className="h-44 sm:h-56" />
      {times(4, (i) => (
        <Panel key={i}>
          <Bone className="h-5 w-1/3" />
          <Bone className="h-4" />
          <Bone className="h-4 w-4/5" />
        </Panel>
      ))}
    </div>
  ),
  form: (
    <Panel className="mx-auto max-w-lg">
      <Bone className="h-12" />
      <Bone className="h-12" />
      <Bone className="h-28" />
      <Bone className="mx-auto h-11 w-40" />
    </Panel>
  ),
};

export default function PageShape({ shape }: { shape: Shape }) {
  return (
    <div aria-hidden className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <Bone className="h-9 w-60 max-w-full" />
      <Bone className="mb-6 mt-3 h-4 w-96 max-w-full" />
      {BODY[shape]}
    </div>
  );
}
