
const express = require('express');
const app = express();
const fs = require('fs');
const request = require('request');
const config = require('./config.js');
const path = require('path');

app.use(express.static(path.join(__dirname, 'public')));

// Dossier de données (cache JSON)
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// Handler commun pour /fetch=:city et /ticker=:city
function makeFetchHandler(paramForView) {
  return (req, res) => {
    const cityRaw = req.params.city || '';
    const city = decodeURIComponent(cityRaw).trim(); // gère New%20York,US
    if (!city) return res.status(400).send('City is required, e.g. /fetch=Montreal,CA');

    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${config.API_KEY}&units=metric&lang=fr`;

    request.get({ url, json: true }, (err, response, data) => {
      if (err || response.statusCode !== 200) {
        return res.status(500).send('Error fetching data');
      }

      const filePath = path.join(DATA_DIR, `${city}.json`);
      console.log('Écriture dans :', filePath);

      fs.writeFile(filePath, JSON.stringify(data), (err) => {
        if (err) return res.status(500).send('Error saving file');
        res.redirect(`/view?${paramForView}=${encodeURIComponent(city)}`);
      });
    });
  };
}

// Les deux styles sont supportés
app.get('/fetch=:city',  makeFetchHandler('city'));    // conformité TP
app.get('/ticker=:city', makeFetchHandler('ticker'));  // style du prof

// Page HTML
app.get('/view', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Données JSON pour le frontend
app.get('/data/:city', (req, res) => {
  const city = decodeURIComponent(req.params.city || '');
  const filePath = path.join(DATA_DIR, `${city}.json`);
  fs.readFile(filePath, 'utf8', (err, content) => {
    if (err) return res.status(404).send({ error: 'Data not found' });
    try {
      res.json(JSON.parse(content));
    } catch (e) {
      res.status(500).send({ error: 'Invalid JSON file' });
    }
  });
});

const PORT = config.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on PORT ${PORT}`);
});
