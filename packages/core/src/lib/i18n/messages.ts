import coreMessages from "../../../messages/en.json";

type Json = { [key: string]: string | Json };

function merge(base: Json, extra: Json): Json {
  const result: Json = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    const existing = result[key];
    result[key] =
      typeof value === "object" && typeof existing === "object" ? merge(existing, value) : value;
  }
  return result;
}

/** The shared messages (forms, consent, errors…) with an app's own messages on top. */
export function withCoreMessages<AppMessages extends object>(appMessages: AppMessages) {
  return merge(coreMessages as Json, appMessages as Json) as typeof coreMessages & AppMessages;
}

export { coreMessages };
