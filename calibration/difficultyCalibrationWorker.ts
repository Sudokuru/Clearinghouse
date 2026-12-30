import { parentPort } from "node:worker_threads";
import { scorePuzzle } from "./difficultyCalibration";

// parentPort connects this worker to the main calibration script. The script
// sends a batch of puzzles and their source files. postMessage sends the scored
// results back to the script in the same order.
parentPort!.on("message", (entries: [string, string[]][]) => {
  parentPort!.postMessage(entries.map(([puzzle, sources]) => scorePuzzle(puzzle, sources)));
});
