import { listWisdomRows, setWisdomHidden } from "@/utils/wisdomPageRecord";
import { devBoardApi } from "@/utils/devBoardApi";

/** Dev only: the Wisdom page board's reads and "hidden" ticks. */
export const dynamic = "force-dynamic";

const board = devBoardApi({ list: listWisdomRows, set: setWisdomHidden });
export const GET = board.GET;
export const PATCH = board.PATCH;
