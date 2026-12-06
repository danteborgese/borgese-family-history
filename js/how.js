import { loadFamily, figureFor, showError } from "./common.js";

loadFamily().then((data) => {
  const host = document.querySelector("#gallery");
  for (const image of data.images) host.appendChild(figureFor(image, data));
}).catch(showError);
