import { gateway } from "./worker.mjs";
import desk from "./desk.generated.mjs";
export { JournalStore } from "./worker.mjs";
export default gateway(desk);
