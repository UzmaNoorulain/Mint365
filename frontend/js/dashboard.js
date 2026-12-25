(() => {
  const { api, toast, formatMoney, sessionReady } = window.Save365;
  const grid = document.querySelector("#challenge-grid");
  const modal = document.querySelector("#confirm-modal");
  const modalMessage = document.querySelector("#modal-message");
  const modalTitle = document.querySelector("#modal-title");
  const confirmButton = document.querySelector("#modal-confirm");
  let completed = new Map();
  let selectedDay = null;
  let confirmationAction = null;

  function openModal(day, isSaved) {
    selectedDay = day;
    grid
      .querySelectorAll(".day-cell")
      .forEach((cell) =>
        cell.classList.toggle("selected", Number(cell.dataset.day) === day),
      );
    modalTitle.textContent = isSaved
      ? "A day you already saved"
      : "A lovely little step";
    modalMessage.textContent = isSaved
      ? `Day ${day} is saved as ₹${day}. Would you like to undo this day?`
      : `Have you saved ₹${day}? Confirm to mark Day ${day} complete and add it to your challenge.`;
    confirmButton.innerHTML = isSaved
      ? 'Undo this day <i class="fa-solid fa-rotate-left"></i>'
      : 'Yes, I did it <i class="fa-solid fa-heart"></i>';
    confirmationAction = isSaved ? "undo" : "complete";
    modal.hidden = false;
    confirmButton.focus();
  }
  function closeModal() {
    modal.hidden = true;
    confirmationAction = null;
    grid
      .querySelectorAll(".day-cell")
      .forEach((cell) => cell.classList.remove("selected"));
  }
  modal
    .querySelectorAll("[data-modal-close]")
    .forEach((button) => button.addEventListener("click", closeModal));
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });

  function renderStats(stats) {
    const values = {
      totalSaved: formatMoney(stats.totalSaved),
      completedDaysCount: String(stats.completedDaysCount),
      remainingDays: String(stats.remainingDays),
      progressPercentage: `${stats.progressPercentage}%`,
      remainingAmount: formatMoney(stats.remainingAmount),
    };
    Object.entries(values).forEach(([key, value]) => {
      document.querySelectorAll(`[data-stat="${key}"]`).forEach((element) => {
        if (
          key === "completedDaysCount" &&
          element.querySelector(".stat-suffix")
        ) {
          element.firstChild.textContent = `${value} `;
        } else {
          element.textContent = value;
        }
      });
    });
    const pct = Number(stats.progressPercentage);
    const bar = document.querySelector("[data-progress-bar]");
    bar.style.width = `${pct}%`;
    const track = bar.parentElement;
    track.setAttribute("aria-valuenow", String(pct));
    const ring = document.querySelector("[data-ring]");
    ring.style.strokeDashoffset = String(308 - (308 * pct) / 100);
    ring.parentElement.parentElement.setAttribute(
      "aria-label",
      `${pct}% complete`,
    );
    const count = stats.completedDaysCount;
    const milestones = [
      [365, "You did it! You completed the entire 365-day challenge!"],
      [250, "250 days — what a wonderful commitment to your future."],
      [180, "Halfway there! Your consistency is building a beautiful future."],
      [100, "100 days of showing up for yourself. Keep going!"],
      [50, "50 days in — look at the progress you’re making!"],
      [25, "25 days saved. Consistency is building your future."],
      [10, "You’re making progress! Ten days, one lovely habit."],
    ];
    const message =
      milestones.find(([threshold]) => count >= threshold)?.[1] ||
      "Every rupee saved is a promise to your future self.";
    document.querySelector("[data-milestone]").textContent = message;
  }

  function renderGrid() {
    grid.replaceChildren();
    const fragment = document.createDocumentFragment();
    for (let day = 1; day <= 365; day += 1) {
      const button = document.createElement("button");
      const isSaved = completed.has(day);
      button.type = "button";
      button.className = `day-cell${isSaved ? " saved" : ""}`;
      button.dataset.day = String(day);
      button.title = `Day ${day} — ₹${day}${isSaved ? ", saved" : ", pending"}`;
      button.setAttribute(
        "aria-label",
        `Day ${day}, ₹${day}, ${isSaved ? "saved" : "pending"}`,
      );
      if (isSaved) {
        const icon = document.createElement("i");
        icon.className = "fa-solid fa-check";
        icon.setAttribute("aria-hidden", "true");
        button.append(icon);
        button.append(document.createTextNode(` ${day}`));
      } else {
        button.textContent = String(day);
      }
      button.addEventListener("click", () =>
        openModal(day, completed.has(day)),
      );
      fragment.append(button);
    }
    grid.append(fragment);
  }

  async function refresh() {
    const result = await api("/api/savings");
    completed = new Map(result.completedDays.map((item) => [item.day, item]));
    renderStats(result.stats);
    renderGrid();
  }

  async function saveDay(day, action) {
    confirmButton.disabled = true;
    try {
      const result =
        action === "complete"
          ? await api("/api/savings/complete-day", {
              method: "POST",
              body: { day },
            })
          : await api(`/api/savings/undo-day/${day}`, { method: "DELETE" });
      completed = new Map(result.completedDays.map((item) => [item.day, item]));
      renderStats(result.stats);
      renderGrid();
      closeModal();
      toast(
        action === "complete"
          ? `Day ${day} saved — a little more for your future!`
          : `Day ${day} has been removed from your savings.`,
      );
      if (action === "complete") {
        const milestoneDays = [10, 25, 50, 100, 180, 250, 365];
        if (milestoneDays.includes(result.stats.completedDaysCount))
          toast(document.querySelector("[data-milestone]").textContent);
      }
    } catch (error) {
      toast(error.message, "error");
    } finally {
      confirmButton.disabled = false;
    }
  }

  confirmButton.addEventListener("click", () => {
    if (selectedDay && confirmationAction)
      saveDay(selectedDay, confirmationAction);
  });

  document
    .querySelector("#save-amount-form")
    .addEventListener("submit", (event) => {
      event.preventDefault();
      const input = document.querySelector("#save-amount");
      const day = Number(input.value);
      if (!Number.isInteger(day) || day < 1 || day > 365) {
        toast("Enter a whole-number amount between ₹1 and ₹365.", "error");
        return;
      }
      if (completed.has(day)) {
        toast(
          `Day ${day} is already saved. You can find it in your history.`,
          "error",
        );
        return;
      }
      openModal(day, false);
      input.value = "";
    });

  document.querySelector("#reset-challenge").addEventListener("click", () => {
    modalTitle.textContent = "Begin again, if you wish";
    modalMessage.textContent =
      "This will remove all completed days from your challenge. This can’t be undone. Are you sure?";
    confirmButton.innerHTML =
      'Reset my challenge <i class="fa-solid fa-rotate-left"></i>';
    confirmationAction = "reset";
    selectedDay = null;
    modal.hidden = false;
    confirmButton.focus();
  });
  confirmButton.addEventListener("click", async () => {
    if (confirmationAction !== "reset") return;
    confirmButton.disabled = true;
    try {
      const result = await api("/api/savings/reset", { method: "DELETE" });
      completed.clear();
      renderStats(result.stats);
      renderGrid();
      closeModal();
      toast("Your challenge has been reset. Every journey can begin again.");
    } catch (error) {
      toast(error.message, "error");
    } finally {
      confirmButton.disabled = false;
    }
  });

  sessionReady.then((user) => {
    if (!user) return;
    grid.classList.add("is-loading");
    refresh()
      .catch((error) => toast(error.message, "error"))
      .finally(() => grid.classList.remove("is-loading"));
  });
})();
