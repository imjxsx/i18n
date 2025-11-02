import fs from "node:fs";
import path from "node:path";
import json from "./utils/json.js";
import { isRecord, isString } from "./utils/helpers.js";
import Logger from "@imjxsx/logger";
import object from "./utils/object.js";

class I18n {
  public cache = new Map<string, Map<string, string>>();
  public logger: Logger;
  private callback: string;
  private directory: string;
  constructor(directory: string, callback: string, logger?: Optional<Logger>) {
    this.directory = path.isAbsolute(directory) ? directory : path.resolve(directory);
    this.callback = callback;
    this.logger = logger ?? new Logger({
      name: "I18n",
      colorize: process.env["NODE_ENV"] !== "production",
      level: process.env["NODE_ENV"] !== "production" ? "DEBUG" : "INFO",
    });
  }
  public async load(): Promise<void> {
    try {
      const before = Date.now();
      if (!(await fs.promises.stat(this.directory)).isDirectory()) {
        this.logger.warn(`The path '${this.directory}' is not a valid directory.`);
        return;
      }
      const files = (await fs.promises.readdir(this.directory)).filter((v) => /\.json$/.test(v));
      if (!files.length) {
        this.logger.warn(`There are no JSON files to load in '${this.directory}'`);
        return;
      }
      this.logger.info(`Loading ${files.length} JSON files.`);
      for (const file of files) {
        const raw = await fs.promises.readFile(path.join(this.directory, file), "utf8");
        if (!isString(raw) || !raw.length) {
          this.logger.warn(`The file '${file}' could not be loaded.`);
          continue;
        }
        const parsed = json.parse<Record<string, string>>(raw);
        if (!parsed || !isRecord(parsed)) {
          this.logger.warn(`Failed to parse '${file}', skipping.`);
          continue;
        }
        const locale = path.basename(file, ".json");
        if (!this.cache.has(locale)) {
          this.cache.set(locale, new Map());
        }
        const cache = this.cache.get(locale)!;
        const entries = Object.entries(parsed);
        let loaded = 0;
        let skipped = 0;
        let duplicates = 0;
        for (const [key, value] of entries) {
          if (!isString(value)) {
            this.logger.debug(`Key '${key}' in '${file}' has invalid type.`);
            skipped++;
            continue;
          }
          if (cache.has(key)) {
            this.logger.debug(`Duplicate key '${key}' in '${file}'`);
            duplicates++;
          }
          cache.set(key, value);
          loaded++;
        }
        this.logger.info(`Loaded '${locale}', ${loaded} of ${entries.length} keys, ${skipped} skipped and ${duplicates} duplicates.`);
      }
      const after = Date.now();
      this.logger.info(`Loaded ${this.cache.size} locale(s) in ${after - before} ms.`);
    } catch (e) {
      this.logger.error(e);
    }
  }
  public t(key: string, locale: string, vars?: Optional<Record<string, string>>): string {
    this.logger.trace(`Translating '${key}' for locale '${locale}'`);
    const cache = this.cache.get(locale) ?? this.cache.get(this.callback);
    let text = cache?.get(key) ?? key;
    if (text === key) {
      this.logger.warn(`Missing translation, '${key}' for locale '${locale}'`);
    }
    if (isRecord(vars) && object.size(vars)) {
      Object.entries(vars).forEach(([variable, value]) => {
        text = text.replaceAll(`%${variable}%`, value);
      });
    }
    return text;
  }
}
export default I18n;
export { I18n };