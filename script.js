const API_KEY = "zpka_fbc16b6480d54b3b80b56fda853c0969_f82f523e";
const BASE_URL = "https://dataservice.accuweather.com";



const form = document.getElementById("weatherForm");
const cityInput = document.getElementById("cityInput");
const locationBtn = document.getElementById("locationBtn");

const card = document.getElementById("weatherCard");
const errorBox = document.getElementById("error");
const loadingOverlay = document.getElementById("loadingOverlay");

const cityName = document.getElementById("cityName");
const weatherText = document.getElementById("weatherText");
const weatherIcon = document.getElementById("weatherIcon");
const tempEl = document.getElementById("temp");

const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");
const aqiEl = document.getElementById("aqi");
const uvEl = document.getElementById("uv");

const feelsLikeEl = document.getElementById("feelsLike");
const feelsReasonEl = document.getElementById("feelsReason");
const windDirEl = document.getElementById("windDir");
const windGustEl = document.getElementById("windGust");

const hourlyBox = document.getElementById("hourly");
const dailyBox = document.getElementById("daily");

const alertsBox = document.getElementById("alerts");
const minuteBox = document.getElementById("minuteCast");


function showError(msg) {
  errorBox.textContent = msg;
}

function clearError() {
  errorBox.textContent = "";
}

function showCard() {
  card.classList.remove("hidden");
}


let loadingStart = 0;
let loadingTimer = null;

function showLoading() {
  loadingStart = Date.now();
  loadingOverlay.classList.remove("hidden");
  clearError();
}

function hideLoading() {
  const elapsed = Date.now() - loadingStart;
  const wait = Math.max(0, 4000 - elapsed);

  clearTimeout(loadingTimer);
  loadingTimer = setTimeout(() => {
    loadingOverlay.classList.add("hidden");
  }, wait);
}

  
async function getCityLocation(city) {
  const res = await fetch(
    `${BASE_URL}/locations/v1/cities/search?apikey=${API_KEY}&q=${city}`
  );
  const data = await res.json();
  if (!data.length) throw "City not found";
  return data[0];
}

async function getGeoLocation(lat, lon) {
  const res = await fetch(
    `${BASE_URL}/locations/v1/cities/geoposition/search?apikey=${API_KEY}&q=${lat},${lon}`
  );
  return await res.json();
}

async function getCurrentWeather(key) {
  const res = await fetch(
    `${BASE_URL}/currentconditions/v1/${key}?apikey=${API_KEY}&details=true`
  );
  const data = await res.json();
  return data[0];
}

async function getHourlyWeather(key) {
  const res = await fetch(
    `${BASE_URL}/forecasts/v1/hourly/12hour/${key}?apikey=${API_KEY}&metric=true`
  );
  return await res.json();
}

async function getDailyWeather(key) {
  const res = await fetch(
    `${BASE_URL}/forecasts/v1/daily/5day/${key}?apikey=${API_KEY}&metric=true`
  );
  const data = await res.json();
  return data.DailyForecasts;
}

/* ================= RENDER ================= */
function renderCurrent(loc, cur) {
  showCard();

  cityName.textContent = loc.EnglishName + ", " + (loc.Country?.ID || "");
  weatherText.textContent = cur.WeatherText;
  tempEl.textContent = Math.round(cur.Temperature.Metric.Value);

  humidityEl.textContent = cur.RelativeHumidity + "%";
  windEl.textContent = Math.round(cur.Wind.Speed.Metric.Value) + " km/h";
  aqiEl.textContent = "N/A";
  uvEl.textContent = cur.UVIndex ?? "N/A";

  weatherIcon.src =
    "icons/" + String(cur.WeatherIcon).padStart(2, "0") + ".svg";
}

function renderHourly(hours) {
  hourlyBox.innerHTML = "";
  hours.forEach(h => {
    hourlyBox.innerHTML += `
      <div class="hour-card">
        <p>${new Date(h.DateTime).getHours()}:00</p>
        <img src="icons/${String(h.WeatherIcon).padStart(2,"0")}.svg">
        <b>${Math.round(h.Temperature.Value)}°</b>
      </div>
    `;
  });
}

function renderDaily(days) {
  dailyBox.innerHTML = "";
  days.slice(0, 5).forEach(d => {
    dailyBox.innerHTML += `
      <div class="day-card">
        <p>${new Date(d.Date).toLocaleDateString("en",{weekday:"short"})}</p>
        <img src="icons/${String(d.Day.Icon).padStart(2,"0")}.svg">
        <b>${Math.round(d.Temperature.Maximum.Value)}°</b>
      </div>
    `;
  });
}

function renderExtras(cur) {
  feelsLikeEl.textContent =
    Math.round(cur.RealFeelTemperature.Metric.Value) + "°C";

  if (cur.RelativeHumidity > 70) {
    feelsReasonEl.textContent = "High humidity";
  } else if (cur.Wind.Speed.Metric.Value > 20) {
    feelsReasonEl.textContent = "Strong winds";
  } else {
    feelsReasonEl.textContent = "Normal conditions";
  }

  windDirEl.textContent = "Direction: " + cur.Wind.Direction.English;
  windGustEl.textContent =
    "Gusts: " + (cur.WindGust?.Speed?.Metric?.Value ?? "N/A") + " km/h";
}

/* ================= MAIN FLOW ================= */
async function loadWeather(location) {
  try {
    clearError();

    const current = await getCurrentWeather(location.Key);
    renderCurrent(location, current);
    renderExtras(current);

    getHourlyWeather(location.Key).then(renderHourly);
    getDailyWeather(location.Key).then(renderDaily);

    hideLoading();
  } catch {
    showError("Failed to load weather data");
    hideLoading();
  }
}

/* ================= EVENTS ================= */
form.onsubmit = async function (e) {
  e.preventDefault();
  if (!cityInput.value.trim()) return;

  showLoading();
  try {
    const location = await getCityLocation(cityInput.value.trim());
    loadWeather(location);
  } catch {
    showError("City not found");
    hideLoading();
  }
};

locationBtn.onclick = function () {
  showLoading();
  navigator.geolocation.getCurrentPosition(
    async function (pos) {
      const loc = await getGeoLocation(
        pos.coords.latitude,
        pos.coords.longitude
      );
      loadWeather(loc);
    },
    function () {
      showError("Location access denied");
      hideLoading();
    }
  );
};