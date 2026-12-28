import { convertArticles } from "../lib/reader/convert-articles";
import { testStore } from "./lib";

const apply = process.argv.includes("--apply");
convertArticles(testStore(), new Date(), apply).then((slugs) => console.log(`${apply ? "Converted" : "Would convert (add --apply)"}: ${slugs.join(", ") || "nothing"}`));
