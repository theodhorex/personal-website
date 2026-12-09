import { projects } from "../content";
import { startFrames } from "./frames.js";
import { revealText } from "./feedback.js";
import { initStage } from "./stage.js";
import { initJourney } from "./journey.js";
import { initUI } from "./ui.js";

export function startPortfolio() {
  const stage = document.querySelector("#stage");
  if (stage.dataset.ready) return;

  initUI(projects);
  const stageReady = initStage();
  initJourney();
  startFrames();
  stage.dataset.ready = "true";

  revealText();
  return stageReady;
}
