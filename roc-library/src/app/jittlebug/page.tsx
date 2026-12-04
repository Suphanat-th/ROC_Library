import MapOnDemand from "@/components/MapViewer/MapOnDemand";
import { jittlebugGuide } from "@/services/mapData/jittlebugData";
import DungeonGuide from "./components/DungeonGuide";

export default function JittlebugPage() {
  return (
    <>
      <MapOnDemand name="1@jtb" title="Jittlebug" size="2 MB" />
      <DungeonGuide guide={jittlebugGuide} />
    </>
  );
}
