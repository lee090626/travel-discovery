/** [이름, 덧붙임, 주소]. 장소가 수천 곳이라 키 이름을 빼고 배열로 줄인다. */
export type Suggestion = [label: string, note: string, href: string];

const squash = (text: string) => text.toLocaleLowerCase("ko-KR").replace(/\s+/g, "");

/** 낱말이 모두 이름이나 덧붙임에 있는 곳을 고른다. 이름이 같은 곳, 이름이 그 말로 시작하는 곳, 이름에 든 곳 순이다. */
export function suggest(list: Suggestion[], input: string, limit = 5) {
  const query = squash(input);
  const words = input.split(/\s+/).map(squash).filter(Boolean);
  if (!query) return [];
  const rank = ([label, note]: Suggestion) => {
    const name = squash(label);
    if (name === query) return 0;
    if (name.startsWith(query)) return 1;
    if (name.includes(query) || words.every((word) => name.includes(word))) return 2;
    return words.every((word) => (name + squash(note)).includes(word)) ? 3 : 4;
  };
  const groups: Suggestion[][] = [[], [], [], [], []];
  for (const entry of list) groups[rank(entry)].push(entry);
  return groups.slice(0, 4).flat().slice(0, limit);
}
