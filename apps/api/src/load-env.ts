import { config } from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.resolve(moduleDir, "../.env") });
