import { isString } from "./helpers.js";

export default {
  parse<T>(raw: string, reviver?: Optional<(key: string, value: unknown) => unknown>): Nullable<T> {
    try {
      if (!isString(raw)) {
        return null;
      }
      return JSON.parse(raw, reviver);
    }
    catch {
      return null;
    }
  },
};