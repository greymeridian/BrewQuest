const BREWERIES_URL = "https://api.openbrewerydb.org/v1/breweries";

export async function fetchBreweries(city) {
  const params = new URLSearchParams({
    by_city: city,
    by_country: "Canada",
    per_page: 200
  }).toString();

  const response = await fetch(`${BREWERIES_URL}?${params}`);

  if (!response.ok) {
    throw new Error(`Open Brewery DB returned HTTP ${response.status}`);
  }

  return response.json();
}