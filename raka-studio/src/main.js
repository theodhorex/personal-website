import "./style.css";
import { projects } from "./content.js";
import { startFrames, reduced } from "./frames.js";
import { wipe, revealText } from "./feedback.js";
import { initStage } from "./stage.js";
import { initJourney } from "./journey.js";
import { initUI } from "./ui.js";

const grid = document.querySelector("#project-grid");
for (const project of projects) {
  const link = document.createElement("a");
  link.className = "project-card";
  link.href = "#karya/" + project.slug;
  link.setAttribute(
    "aria-label",
    project.name + ", " + project.field + ", " + project.year,
  );

  const cover = document.createElement("span");
  cover.className = "cover";
  cover.style.setProperty("--ratio", project.ratio);
  for (const [kind, source] of [
    ["cover-image", project.cover],
    ["cover-alt", project.alternate],
  ]) {
    const image = document.createElement("img");
    image.className = kind;
    image.src = source;
    image.alt = kind === "cover-image" ? project.alt : "";
    image.loading = "lazy";
    image.decoding = "async";
    cover.append(image);
  }
  if (project.tag) {
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = project.tag;
    cover.append(tag);
  }

  const caption = document.createElement("div");
  caption.className = "caption";
  const title = document.createElement("h3");
  title.textContent = project.name;
  const year = document.createElement("p");
  year.textContent = project.year;
  caption.append(title, year);
  link.append(cover, caption);
  grid.append(link);
}

initUI(projects);
initStage();
initJourney();
startFrames();

const portrait = document.querySelector(".portrait");
const signature = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) {
    portrait.classList.add("visible");
    signature.disconnect();
  }
});
signature.observe(portrait);

const boot = document.querySelector("#boot");
const shortPause = new Promise((resolve) =>
  setTimeout(resolve, reduced.matches ? 0 : 350),
);
const maxWait = new Promise((resolve) => setTimeout(resolve, 1400));
Promise.race([Promise.all([document.fonts.ready, shortPause]), maxWait]).then(
  () => {
    if (!location.hash.startsWith("#karya/")) wipe(null, { opening: true });
    boot.remove();
    revealText();
  },
);
