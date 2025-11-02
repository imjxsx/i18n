export function isRecord(arg: unknown): arg is Record<PropertyKey, unknown> {
  return Object.prototype.toString.call(arg) === "[object Object]";
}
export function isString(arg: unknown): arg is string {
  return typeof arg === "string";
}