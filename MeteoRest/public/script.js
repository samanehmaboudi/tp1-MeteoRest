(function () {
  const params = new URLSearchParams(location.search);
  const cityParam = params.get('city') || params.get('ticker'); // on accepte city OU ticker

  const help = document.getElementById('help');
  const error = document.getElementById('error');
  const card = document.getElementById('weatherCard');

  const iconEl = document.getElementById('icon');
  const cityEl = document.getElementById('cityName');
  const descEl = document.getElementById('desc');
  const tempEl = document.getElementById('temp');
  const feelsEl = document.getElementById('feels');
  const humEl = document.getElementById('humidity');
  const windEl = document.getElementById('wind');
  const pressEl = document.getElementById('pressure');
  const coordsEl = document.getElementById('coords');

  // Formulaire de recherche -> déclenche le fetch côté serveur
  const searchForm = document.getElementById('searchForm');
  const cityInput = document.getElementById('cityInput');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = (cityInput.value || '').trim();
      if (!v) return;
      // Appelle la route serveur qui crée le JSON puis redirige vers /view?... :
      location.href = `/fetch=${encodeURIComponent(v)}`;
    });
  }

  function showError(htmlMsg) {
    error.innerHTML = htmlMsg;
    error.classList.remove('d-none');
    card.classList.add('d-none');
  }

  if (!cityParam) {
    help.innerHTML = `Entrez une ville (ex. <code>Montreal,CA</code>) ou essayez
      <a href="/fetch=Montreal,CA" class="alert-link">/fetch=Montreal,CA</a> ou
      <a href="/ticker=Montreal,CA" class="alert-link">/ticker=Montreal,CA</a>.`;
    help.classList.remove('d-none');
    return;
  }

  fetch(`/data/${encodeURIComponent(cityParam)}`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((data) => {
      error.classList.add('d-none');
      help.classList.add('d-none');
      card.classList.remove('d-none');

      const name = `${data.name || ''}${data.sys?.country ? ', ' + data.sys.country : ''}`;
      const weather = (data.weather && data.weather[0]) || {};
      const main = data.main || {};
      const wind = data.wind || {};
      const iconCode = weather.icon;
      const iconUrl = iconCode ? `https://openweathermap.org/img/wn/${iconCode}@2x.png` : '';

      if (iconUrl) {
        iconEl.src = iconUrl;
        iconEl.alt = weather.description || 'Icône météo';
        iconEl.classList.remove('d-none');
      } else {
        iconEl.classList.add('d-none');
      }

      cityEl.textContent = name;
      descEl.textContent = weather.description ? weather.description[0].toUpperCase() + weather.description.slice(1) : '';
      tempEl.textContent = (Number.isFinite(main.temp) ? Math.round(main.temp) : '-') + '°C';
      feelsEl.textContent = 'Ressenti ' + (Number.isFinite(main.feels_like) ? Math.round(main.feels_like) : '-') + '°C';
      humEl.textContent = (main.humidity ?? 'N/A') + '%';
      windEl.textContent = (Number.isFinite(wind.speed) ? Math.round(wind.speed) : '-') + ' m/s';
      pressEl.textContent = (main.pressure ?? 'N/A') + ' hPa';
      coordsEl.textContent = `${data.coord?.lat ?? '?'}, ${data.coord?.lon ?? '?'}`;
    })
    .catch(() => {
      showError(
        `Data not found – <a href="/fetch=${encodeURIComponent(cityParam)}" class="alert-link">
         créer les données maintenant</a>`
      );
    });
})();
