import { fetchBreweries } from "./api.js";
import {
  loadUserData,
  isInWishlist,
  toggleWishlist,
  addVisitEntry,
  deleteVisitEntry
} from "./storage.js";

const typeSelect = document.querySelector("#brewery-type");
const status = document.querySelector("#status");
const list = document.querySelector("#breweries");

const wishlistCount = document.querySelector("#wishlist-count");
const wishlistList = document.querySelector("#wishlist");

const visitForm = document.querySelector("#visit-form");
const visitBrewerySelect = document.querySelector("#visit-brewery");
const visitDateInput = document.querySelector("#visit-date");
const visitRatingSelect = document.querySelector("#visit-rating");
const visitNotesInput = document.querySelector("#visit-notes");
const journalStatus = document.querySelector("#journal-status");
const visitLog = document.querySelector("#visit-log");

let breweries = [];
let userData = loadUserData();

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

function formatBreweryDetails(brewery) {
  return [
    brewery.brewery_type,
    brewery.city,
    brewery.state_province
  ].filter(part => part).join(" · ");
}

function createButton(label, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function createEmptyMessage(text) {
  const item = document.createElement("li");
  item.className = "empty-item";
  item.textContent = text;
  return item;
}

function renderBreweries() {
  const selectedType = typeSelect.value;
  const visibleBreweries = selectedType
    ? breweries.filter(brewery => brewery.brewery_type === selectedType)
    : breweries;

  const items = visibleBreweries.map(brewery => {
    const item = document.createElement("li");
    item.className = "card-item";

    const info = document.createElement("div");
    info.className = "item-info";

    const name = document.createElement("strong");
    name.textContent = brewery.name;

    const detailsText = formatBreweryDetails(brewery);
    const details = document.createElement("span");
    details.className = "item-meta";
    details.textContent = detailsText;

    info.append(name, details);

    const saved = isInWishlist(userData, brewery.id);
    const wishlistBtn = createButton(
      saved ? "Saved in wishlist" : "Add to wishlist",
      saved ? "btn btn-saved" : "btn btn-secondary",
      () => {
        userData = toggleWishlist(userData, {
          id: brewery.id,
          name: brewery.name,
          details: detailsText
        });
        renderBreweries();
        renderWishlist();
      }
    );
    wishlistBtn.setAttribute("aria-pressed", String(saved));

    item.append(info, wishlistBtn);
    return item;
  });

  list.replaceChildren(...items);
  status.textContent = items.length
    ? `Showing ${items.length} of ${breweries.length} breweries.`
    : "No breweries found.";
}

function renderWishlist() {
  const count = userData.wishlist.length;
  wishlistCount.textContent = count === 1
    ? "1 saved brewery"
    : `${count} saved breweries`;

  if (count === 0) {
    wishlistList.replaceChildren(
      createEmptyMessage("No saved breweries yet. Add one from the list.")
    );
    return;
  }

  const items = userData.wishlist.map(brewery => {
    const item = document.createElement("li");
    item.className = "card-item";

    const info = document.createElement("div");
    info.className = "item-info";

    const name = document.createElement("strong");
    name.textContent = brewery.name;
    info.append(name);

    if (brewery.details) {
      const details = document.createElement("span");
      details.className = "item-meta";
      details.textContent = brewery.details;
      info.append(details);
    }

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const logBtn = createButton("Log visit", "btn btn-secondary", () => {
      if (!visitBrewerySelect.disabled) {
        visitBrewerySelect.value = brewery.id;
        visitBrewerySelect.focus();
      }
    });

    const removeBtn = createButton("Remove", "btn btn-danger", () => {
      userData = toggleWishlist(userData, brewery);
      renderBreweries();
      renderWishlist();
    });

    actions.append(logBtn, removeBtn);
    item.append(info, actions);
    return item;
  });

  wishlistList.replaceChildren(...items);
}

function renderVisitLog() {
  if (userData.visits.length === 0) {
    visitLog.replaceChildren(
      createEmptyMessage("No visits recorded yet. Use the form above to log your first visit.")
    );
    return;
  }

  const sortedVisits = [...userData.visits].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const items = sortedVisits.map(visit => {
    const item = document.createElement("li");
    item.className = "card-item visit-item";

    const info = document.createElement("div");
    info.className = "item-info";

    const header = document.createElement("div");
    header.className = "visit-header";

    const name = document.createElement("strong");
    name.textContent = visit.breweryName;

    const meta = document.createElement("span");
    meta.className = "item-meta";
    meta.textContent = `${visit.date} · Rating: ${visit.rating}/5`;

    header.append(name, meta);
    info.append(header);

    if (visit.notes) {
      const notes = document.createElement("p");
      notes.className = "visit-notes";
      notes.textContent = visit.notes;
      info.append(notes);
    }

    const deleteBtn = createButton("Delete", "btn btn-danger", () => {
      userData = deleteVisitEntry(userData, visit.id);
      journalStatus.textContent = "Visit deleted.";
      renderVisitLog();
    });

    item.append(info, deleteBtn);
    return item;
  });

  visitLog.replaceChildren(...items);
}

function populateVisitBrewerySelect() {
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Select a brewery";

  const sortedBreweries = [...breweries].sort((a, b) =>
    a.name.localeCompare(b.name)
  );

  const options = sortedBreweries.map(brewery => {
    const option = document.createElement("option");
    option.value = brewery.id;
    option.textContent = brewery.name;
    return option;
  });

  visitBrewerySelect.replaceChildren(placeholder, ...options);
  visitBrewerySelect.disabled = sortedBreweries.length === 0;
}

function handleVisitSubmit(event) {
  event.preventDefault();

  const breweryId = visitBrewerySelect.value;
  if (!breweryId) {
    journalStatus.textContent = "Please select a brewery before saving.";
    visitBrewerySelect.focus();
    return;
  }

  const selectedOption = visitBrewerySelect.options[visitBrewerySelect.selectedIndex];
  const breweryName = selectedOption ? selectedOption.textContent : breweryId;

  userData = addVisitEntry(userData, {
    breweryId: breweryId,
    breweryName: breweryName,
    date: visitDateInput.value,
    rating: visitRatingSelect.value,
    notes: visitNotesInput.value
  });

  visitNotesInput.value = "";
  visitRatingSelect.value = "3";
  visitDateInput.value = getTodayDate();
  journalStatus.textContent = `Saved visit to ${breweryName}.`;
  renderVisitLog();
}

async function loadBreweries() {
  status.textContent = "Loading Kelowna breweries…";

  try {
    breweries = await fetchBreweries("kelowna");
  } catch (error) {
    status.textContent = "Could not load breweries. Reload the page to try again.";
    console.error(error);
    return;
  }

  const types = [];

  breweries.forEach(brewery => {
    const type = brewery.brewery_type;

    if (type && !types.includes(type)) {
      types.push(type);
    }
  });

  types.sort();

  types.forEach(type => {
    const option = document.createElement("option");
    option.value = type;
    option.textContent = type;
    typeSelect.append(option);
  });

  typeSelect.disabled = types.length === 0;
  populateVisitBrewerySelect();
  renderBreweries();
}

visitDateInput.value = getTodayDate();
typeSelect.addEventListener("change", renderBreweries);
visitForm.addEventListener("submit", handleVisitSubmit);

renderWishlist();
renderVisitLog();
loadBreweries();
