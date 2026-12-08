import RefineGate from "./RefineGate";

// The Member check runs in the browser (see RefineGate), so this page has no server code and can be a static file.
export default function RefinePage() {
  return <RefineGate />;
}
