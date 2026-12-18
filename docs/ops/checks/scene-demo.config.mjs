// Run the same shots against two source trees with identical Happy clouds.
// Only the demo module in memory changes. Leave other random draws alone.
import demo from "../../../vite.demo.config.ts";
import { resolve } from "node:path";

const seed = Number(process.env.SHOTS_SCENE_SEED);
if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error("Expected a uint32 scene seed");
export default {
  ...demo,
  root: resolve(process.env.SHOTS_DEMO_ROOT || "."),
  // Concurrent comparisons must not overwrite each other's dependency cache.
  cacheDir: resolve("node_modules/.vite-scenes", process.argv[process.argv.indexOf("--port") + 1] ?? "default"),
  plugins: [...demo.plugins, {
    name: "shots-scene-seed",
    enforce: "pre",
    transform(code, id) {
      if (!id.endsWith("/src/scene.ts")) return;
      const draw = "let seed = (Math.random() * 2 ** 32) >>> 0;";
      if (!code.includes(draw)) throw Error("Update the Happy seed fixture");
      return code.replace(draw, `let seed = ${seed};`);
    },
  }],
};
