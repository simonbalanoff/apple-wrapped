import { STORY_VERSION } from "./facts.js";
export const MAX_HIGHLIGHTS = 3;
export function buildStoryPlan(facts) {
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
  return { version: STORY_VERSION, stories };
}
export function renderCopy(
  template,
  tokens,
  { maxNameLength = Infinity } = {},
) {
  return template.replace(/\{([a-z]+)\}/g, (_, name) => {
    const value = String(tokens[name] ?? "");
    if (["artist", "song", "runnerup", "composer"].includes(name)) {
      const letters = Array.from(value);
      if (letters.length > maxNameLength)
        return (
          letters
            .slice(0, maxNameLength - 1)
            .join("")
            .trimEnd() + "…"
        );
    }
    return value;
  });
}
