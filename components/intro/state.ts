import { useSyncExternalStore } from "react";

/**
 * The loading screen's state lives in `data-intro` on <html>, so CSS can react to it before React loads:
 *   "on"    set by INTRO_SCRIPT while the HTML is parsed
 *   "live"  the component has taken over
 *   "open"  the site is being revealed (its entrance animations start)
 *   absent  no loading screen
 */
export type IntroState = "on" | "live" | "open";

const SEEN = "eutopia-intro";
const BAIL_MS = 12_000; // if the JS bundle never arrives, show the site anyway
const POPUP_DELAY_MS = 1400; // let the site be seen before a popup covers it

/** Plays once per browser tab session. `/?intro` always plays it. */
export const INTRO_SCRIPT = `(function(){try{var d=document.documentElement,s=sessionStorage;if(/[?&]intro\\b/.test(location.search)||!s.getItem("${SEEN}")){s.setItem("${SEEN}","1");d.dataset.intro="on";setTimeout(function(){if(d.dataset.intro==="on")delete d.dataset.intro},${BAIL_MS})}}catch(e){}})()`;

let settling = false;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export const introActive = () => "intro" in document.documentElement.dataset;

export function setIntro(state: IntroState) {
  document.documentElement.dataset.intro = state;
}

export function endIntro() {
  delete document.documentElement.dataset.intro;
  settling = true;
  window.setTimeout(() => {
    settling = false;
    listeners.forEach((fn) => fn());
  }, POPUP_DELAY_MS);
}

/** False while the loading screen plays and for a beat after it. Popups wait for this. */
export const useIntroDone = () =>
  useSyncExternalStore(
    subscribe,
    () => !settling && !introActive(),
    () => true,
  );
