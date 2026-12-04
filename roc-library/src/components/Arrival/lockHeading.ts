/* The heading of an arriving page "locks in": an English one runs through characters, left to right; a Thai one slides
   in (running its characters would tear vowels and tone marks off their letters). Only the text of the nodes React
   already holds is changed, so nothing is added to or taken from the page. */

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const pick = (from: string) => from[Math.floor(Math.random() * from.length)];
const scrambled = (char: string) => (/[0-9]/.test(char) ? pick(DIGITS) : /[A-Za-z]/.test(char) ? pick(LETTERS) : char);
const THAI = /[฀-๿]/;
const DURATION = 520;

export function lockHeading(heading: HTMLElement, mayHide: boolean, duration = DURATION): () => void {
  if (THAI.test(heading.textContent ?? "")) {
    if (mayHide) heading.animate([{ opacity: 0, translate: "-26px 0" }, { opacity: 1, translate: "0 0" }], { duration: 380, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" });
    return () => {};
  }

  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
  const texts: { node: Node; text: string }[] = [];
  while (walker.nextNode()) texts.push({ node: walker.currentNode, text: walker.currentNode.nodeValue ?? "" });
  const total = texts.reduce((sum, t) => sum + t.text.length, 0);
  const written = new Map(texts.map(({ node, text }) => [node, text]));
  // a node whose text is no longer what was last written has been given new text by the page: it is left alone
  const write = (node: Node, text: string) => {
    if (node.nodeValue !== written.get(node)) return;
    node.nodeValue = text;
    written.set(node, text);
  };
  const restore = () => texts.forEach(({ node, text }) => write(node, text));

  let frame = 0;
  let began = 0;
  const tick = (now: number) => {
    began ||= now;
    const locked = ((now - began) / duration) * total;
    if (locked >= total) return restore();
    let at = 0;
    texts.forEach(({ node, text }) => {
      write(
        node,
        Array.from(text, (char) => (at++ < locked ? char : scrambled(char))).join(""),
      );
    });
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    restore();
  };
}
