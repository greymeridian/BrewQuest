const STORAGE_KEY = "brewquest.userData.v1";

function createDefaultData() {
  return {
    wishlist: [],
    visits: []
  };
}

export function loadUserData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultData();
    }

    const parsed = JSON.parse(raw);
    return {
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      visits: Array.isArray(parsed.visits) ? parsed.visits : []
    };
  } catch (error) {
    console.error("Failed to read localStorage:", error);
    return createDefaultData();
  }
}

export function saveUserData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Failed to save to localStorage:", error);
  }
}

export function isInWishlist(data, breweryId) {
  return data.wishlist.some(item => item.id === breweryId);
}

export function toggleWishlist(data, brewery) {
  if (isInWishlist(data, brewery.id)) {
    data.wishlist = data.wishlist.filter(item => item.id !== brewery.id);
  } else {
    data.wishlist.push({
      id: brewery.id,
      name: brewery.name,
      details: brewery.details || ""
    });
  }

  saveUserData(data);
  return data;
}

export function addVisitEntry(data, visit) {
  let rating = Number(visit.rating);
  if (Number.isNaN(rating) || rating < 1 || rating > 5) {
    rating = 3;
  }

  const entry = {
    id: String(Date.now()),
    breweryId: visit.breweryId,
    breweryName: visit.breweryName,
    date: visit.date || new Date().toISOString().slice(0, 10),
    rating: rating,
    notes: visit.notes.trim()
  };

  data.visits.unshift(entry);
  saveUserData(data);
  return data;
}

export function deleteVisitEntry(data, visitId) {
  data.visits = data.visits.filter(visit => visit.id !== visitId);
  saveUserData(data);
  return data;
}
