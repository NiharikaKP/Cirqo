// A short blue glow on a message we jumped to (index.css: .flash). The class is removed when the
// animation ends, so jumping to the same message again glows again.
export function flash(element) {
  element.classList.remove("flash");
  void element.offsetWidth; // makes the browser notice the removal before the class comes back
  element.classList.add("flash");
  element.addEventListener("animationend", () => element.classList.remove("flash"), { once: true });
}
