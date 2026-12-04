import { copyFile } from "node:fs/promises";

await copyFile(new URL("./.build/cliente.js", import.meta.url), new URL("./cliente.js", import.meta.url));
await copyFile(new URL("./.build/style.css", import.meta.url), new URL("../css/style.css", import.meta.url));
