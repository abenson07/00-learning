import { parseOffset, setClockOffset } from "../lib/scenarios";
import { testStore } from "./lib";

const offset = process.argv[2] === "reset" ? 0 : parseOffset(process.argv[2] ?? "");
setClockOffset(testStore(), offset).then(() => console.log(`Clock offset is now ${offset} ms.`));
