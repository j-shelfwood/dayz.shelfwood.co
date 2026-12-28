/** The search box of a full-screen map. The world says what can be found; before you type, it offers its suggestions. */
import { byId } from "../dom";

export type Result = { name: string; kind: string; open: () => void };
type Options = {
  places: Result[];
  /** Shown while the box is still empty. */
  suggestions?: Result[];
  /** Reads a typed position, such as metres or a GPS reading. */
  position: (text: string) => Result | undefined;
};

export function searchBox({ places, suggestions = [], position }: Options) {
  const field = byId<HTMLInputElement>("q");
  const list = byId("qr");
  let results: Result[] = [];
  let selected = 0;

  function find(text: string): Result[] {
    if (!text) return suggestions;
    const named = places.filter((p) => `${p.name} ${p.kind}`.toLowerCase().includes(text.toLowerCase())).slice(0, 12);
    const typed = position(text);
    return typed ? [typed, ...named] : named;
  }
  function mark(next: number) {
    selected = next;
    [...list.children].forEach((row, i) => row.setAttribute("aria-selected", String(i === selected)));
    if (results.length) field.setAttribute("aria-activedescendant", `qr-${selected}`);
    else field.removeAttribute("aria-activedescendant");
    list.children[selected]?.scrollIntoView({ block: "nearest" });
  }
  function close() {
    list.hidden = true;
    field.setAttribute("aria-expanded", "false");
  }
  function render() {
    const text = field.value.trim();
    results = find(text);
    list.innerHTML = results
      .map(({ name, kind }, i) => `<div class="res" role="option" id="qr-${i}"><b>${name}</b> <span class="note">${kind}</span></div>`)
      .join("");
    if (text && !results.length) list.innerHTML = '<p class="res note">Nothing found</p>';
    list.hidden = !list.childElementCount;
    field.setAttribute("aria-expanded", String(!list.hidden));
    mark(0);
    results.forEach((result, i) => {
      // mousedown comes before the field loses focus and closes the list
      list.children[i].addEventListener("mousedown", (e) => e.preventDefault());
      list.children[i].addEventListener("click", () => open(result));
    });
  }
  function open(result?: Result) {
    if (!result) return;
    close();
    field.blur();
    result.open();
  }

  field.oninput = render;
  field.onfocus = render;
  field.onblur = close;
  field.onkeydown = (e) => {
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && results.length) {
      e.preventDefault();
      mark((selected + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
    }
    if (e.key === "Enter") open(results[selected]);
    if (e.key === "Escape") field.blur();
  };
  return { focus: () => field.focus() };
}
