import { SCENARIOS } from "../lib/scenarios";
import { testStore } from "./lib";

const name = process.argv[2];
if (!SCENARIOS[name]) {
  console.error(`Choose one of: ${Object.keys(SCENARIOS).join(", ")}`);
  process.exit(1);
}
SCENARIOS[name](testStore(), new Date()).then(() => console.log(`Done: ${name}`));
