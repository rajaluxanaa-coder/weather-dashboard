
// API URLs
const GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_API = "https://api.open-meteo.com/v1/forecast";

// HTML elements
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const statusMessage = document.getElementById("status");
const currentWeather = document.getElementById("current-weather");
const forecastSection = document.getElementById("forecast-section");
const forecastContainer = document.getElementById("forecast");

// Weather code descriptions
const weatherCodes = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Cloudy",
    45: "Fog",
    48: "Depositing Rime Fog",
    51: "Light Drizzle",
    53: "Moderate Drizzle",
    55: "Dense Drizzle",
    61: "Slight Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    71: "Slight Snow",
    73: "Moderate Snow",
    75: "Heavy Snow",
    80: "Rain Showers",
    81: "Moderate Rain Showers",
    82: "Violent Rain Showers",
    95: "Thunderstorm",
    96: "Thunderstorm with Hail",
    99: "Heavy Thunderstorm with Hail"
};

function getWeatherDescription(code) {
    return weatherCodes[code] || "Weather conditions unavailable";
}

// Find city coordinates
async function findCity(name) {
    const url = `${GEOCODING_API}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("network");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("notfound");
    }

    return data.results[0];
}

// Fetch current weather and forecast
async function getWeather(latitude, longitude) {
    const url = `${WEATHER_API}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("network");
    }

    return await response.json();
}

// Display current weather
function renderCurrent(city, weather) {
    currentWeather.textContent = "";

    const card = document.createElement("div");
    card.className = "current-card";

    const heading = document.createElement("h2");
    heading.textContent = `${city.name}, ${city.country}`;

    const temperature = document.createElement("p");
    temperature.className = "temperature";
    temperature.textContent =
        `${Math.round(weather.current.temperature_2m)}°C`;

    const condition = document.createElement("p");
    condition.textContent = getWeatherDescription(
        weather.current.weather_code
    );

    const label = document.createElement("p");
    label.textContent = "Current Temperature";

    card.append(heading, label, temperature, condition);
    currentWeather.appendChild(card);
}

// Display five-day forecast
function renderForecast(weather) {
    forecastContainer.textContent = "";

    // Skip today and show the next five days
    const dates = weather.daily.time.slice(1, 6);

    dates.forEach((date, index) => {
        const actualIndex = index + 1;

        const card = document.createElement("article");
        card.className = "forecast-card";

        const day = document.createElement("h3");
        day.textContent = new Date(date + "T12:00:00")
            .toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric"
            });

        const condition = document.createElement("p");
        condition.textContent = getWeatherDescription(
            weather.daily.weather_code[actualIndex]
        );

        const high = document.createElement("p");
        high.className = "high";
        high.textContent =
            `High: ${Math.round(weather.daily.temperature_2m_max[actualIndex])}°C`;

        const low = document.createElement("p");
        low.className = "low";
        low.textContent =
            `Low: ${Math.round(weather.daily.temperature_2m_min[actualIndex])}°C`;

        card.append(day, condition, high, low);
        forecastContainer.appendChild(card);
    });
}

// Search and display weather
async function searchWeather(cityName) {
    searchBtn.disabled = true;
    searchBtn.textContent = "Loading...";
    statusMessage.className = "";
    statusMessage.textContent = "Fetching weather information...";

    currentWeather.textContent = "";
    forecastContainer.textContent = "";
    forecastSection.hidden = true;

    try {
        const city = await findCity(cityName);
        const weather = await getWeather(city.latitude, city.longitude);

        renderCurrent(city, weather);
        renderForecast(weather);

        forecastSection.hidden = false;
        statusMessage.textContent =
            `Weather information for ${city.name} loaded successfully.`;

        try {
            localStorage.setItem("lastCity", cityName);
        } catch (storageError) {
            // App still works if storage is unavailable
        }

    } catch (error) {
        statusMessage.className = "error";

        if (error.message === "notfound") {
            statusMessage.textContent =
                "City not found. Please check the spelling and try again.";
        } else {
            statusMessage.textContent =
                "Network problem. Please check your internet connection and try again.";
        }

    } finally {
        searchBtn.disabled = false;
        searchBtn.textContent = "Search";
    }
}

// Handle search form
searchForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const cityName = cityInput.value.trim();

    if (!cityName) {
        statusMessage.className = "error";
        statusMessage.textContent = "Please enter a city name.";
        cityInput.focus();
        return;
    }

    searchWeather(cityName);
});

// Load last searched city
try {
    const lastCity = localStorage.getItem("lastCity");

    if (lastCity) {
        cityInput.value = lastCity;
        searchWeather(lastCity);
    }
} catch (error) {
    // App works even if LocalStorage is unavailable
              }
