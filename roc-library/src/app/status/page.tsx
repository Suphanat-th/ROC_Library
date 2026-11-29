import StatusSkillGate from "./StatusSkillGate";

// The Member check runs in the browser (see StatusSkillGate), so this page has no server code and can be a static file.
// /skill is the same page opened on the Skill tree part.
export default function StatusPage() {
  return <StatusSkillGate part="status" />;
}
