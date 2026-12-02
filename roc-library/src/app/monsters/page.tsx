import MonsterGate from "./MonsterGate";

// The Member check runs in the browser (see MonsterGate), so this page has no server code and can be a static file.
export default function MonstersPage() {
  return <MonsterGate />;
}
