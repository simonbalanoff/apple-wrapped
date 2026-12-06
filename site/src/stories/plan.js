import { STORY_VERSION } from "./facts.js";
export const MAX_HIGHLIGHTS = 5;
export function fallbackPlan(facts) {
  const groups = new Set();
  const stories = [...facts.candidates]
    .sort((a, b) => b.score - a.score)
    .filter((story) => {
      if (groups.has(story.group)) return false;
      groups.add(story.group);
      return true;
    })
    .slice(0, MAX_HIGHLIGHTS)
    .map(({ id, title, body }) => ({ id, title, body }));
  return { version: STORY_VERSION, source: "local", stories };
}
export function renderCopy(template, tokens) {
  return template.replace(/\{([a-z]+)\}/g, (_, name) =>
    String(tokens[name] ?? ""),
  );
}
function safeCopy(value, tokens, maxLength) {
  if (
    typeof value !== "string" ||
    value.length < 3 ||
    value.length > maxLength ||
    /[<>\n\r]|https?:|www\./i.test(value)
  )
    return false;
  const stripped = value.replace(/\{([a-z]+)\}/g, (_, name) =>
    Object.hasOwn(tokens, name) ? "" : "{invalid}",
  );
  if (/[{}\d]/.test(stripped)) return false;
  if (
    /first.ever|discovered|top\s*percent|percentile|depress|bipolar|your\s+age|your\s+mood|sleep\s+habits/i.test(
      stripped,
    )
  )
    return false;
  return renderCopy(value, tokens).length <= maxLength * 2;
}
// Validate references and copy even for cached results. Numeric claims can only
// use supplied placeholders; all displayed metrics and evidence stay in code.
export function validatePlan(value, facts) {
  if (
    !value ||
    !Array.isArray(value.stories) ||
    value.stories.length > MAX_HIGHLIGHTS
  )
    return null;
  const available = new Map(facts.candidates.map((story) => [story.id, story]));
  const groups = new Set(),
    ids = new Set();
  if (
    value.stories.length !==
    Math.min(
      MAX_HIGHLIGHTS,
      new Set(facts.candidates.map((story) => story.group)).size,
    )
  )
    return null;
  for (const story of value.stories) {
    const fact = available.get(story?.id);
    if (
      !fact ||
      ids.has(story.id) ||
      groups.has(fact.group) ||
      !safeCopy(story.title, fact.tokens, 100) ||
      !safeCopy(story.body, fact.tokens, 320) ||
      !/\{[a-z]+\}/.test(story.body)
    )
      return null;
    ids.add(story.id);
    groups.add(fact.group);
  }
  return {
    version: STORY_VERSION,
    source: value.source === "ai" ? "ai" : "local",
    stories: value.stories.map(({ id, title, body }) => ({ id, title, body })),
  };
}
