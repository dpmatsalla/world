import { formatPosition } from "./geo.js";

export class Hud {
  constructor() {
    this.positionText = document.querySelector("#positionText");
    this.speedText = document.querySelector("#speedText");
    this.optionsButton = document.querySelector("#optionsButton");
    this.optionsPanel = document.querySelector("#optionsPanel");
    this.sharePositionInput = document.querySelector("#sharePositionInput");

    this.optionsButton.addEventListener("click", () => {
      this.optionsPanel.hidden = !this.optionsPanel.hidden;
    });
  }

  setPosition(position) {
    this.positionText.textContent = formatPosition(position);
    this.speedText.textContent = `${(position?.speed || 0).toFixed(1)} m/s`;
  }

  onCameraModeChange(callback) {
    for (const button of document.querySelectorAll("[data-camera-mode]")) {
      button.addEventListener("click", () => {
        document.querySelectorAll("[data-camera-mode]").forEach((item) => item.classList.remove("active"));
        button.classList.add("active");
        callback(button.dataset.cameraMode);
      });
    }
  }

  onShareChange(callback) {
    this.sharePositionInput.addEventListener("change", () => callback(this.sharePositionInput.checked));
  }
}
