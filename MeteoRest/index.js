
const express = require('express');
const app = express();
const fs = require('fs');
const path = require('path');
const request = require('request');         
const config = require('./config.js');

app.use(express.static(path.join(__dirname, 'public')));

// Dossier de données (cache JSON)
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);


const sanitize = (name) =>
  name
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();

function makeFetchHandler(paramForView) {
  return (req, res) => {
    const cityRaw = req.params.city || '';
    const city = decodeURIComponent(cityRaw).trim();
    if (!city) return res.status(400).send('City is required, e.g. /fetch=Montreal,CA');

    if (!config.API_KEY) {
      return res.status(500).send('API key missing. Set API_KEY in .env or config.js');
    }

    const url = `https://api.openweathermap.org/data/2.5/weather?q=${
      encodeURIComponent(city)
    }&appid=${config.API_KEY}&units=metric&lang=fr`;

    // ----- appel API avec request -----
    request.get({ url, json: true, timeout: 10000 }, (err, response, data) => {
      if (err) {
        console.error('request error:', err);
        return res.status(500).send('Error fetching data');
      }
      if (!response || response.statusCode !== 200) {
        const status = response ? response.statusCode : 500;
        // un message d’erreur d’OpenWeather
        const msg = data && (data.message || data.cod) ? ` ${data.cod} ${data.message}` : '';
        return res.status(status).send(`Error from API: ${status}${msg}`);
      }

      const safe = sanitize(city);
      const filePath = path.join(DATA_DIR, `${safe}.json`);

      console.log('Écriture dans :', filePath);
      fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8', (werr) => {
        if (werr) {
          console.error('write error:', werr);
          return res.status(500).send('Error saving file');
        }
        // Redirige vers /view?city=... ( ?ticker=...)
        res.redirect(`/view?${paramForView}=${encodeURIComponent(city)}`);
      });
    });
  };
}

// Les deux styles sont supportés
app.get('/fetch=:city',  makeFetchHandler('city'));    
app.get('/ticker=:city', makeFetchHandler('ticker'));  

// Page HTML
app.get('/view', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Lister les villes disponibles (basé sur les fichiers du cache)
app.get('/api/cities', (req, res) => {
  fs.readdir(DATA_DIR, (err, files = []) => {
    if (err) return res.json([]);
    const list = files
      .filter(f => f.endsWith('.json'))
      .map(f => f.replace(/\.json$/, ''));
    res.json(list);
  });
});


app.get('/data/:city', (req, res) => {
  const city = decodeURIComponent(req.params.city || '');
  const safe = sanitize(city);
  const filePath = path.join(DATA_DIR, `${safe}.json`);

  fs.readFile(filePath, 'utf-8', (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') return res.status(404).json({ error: 'Data not found' });
      return res.status(500).json({ error: 'Read error' });
    }
    try {
      res.json(JSON.parse(content));
    } catch {
      res.status(500).json({ error: 'Invalid JSON file' });
    }
  });
});

const PORT = config.PORT; 
app.listen(PORT, () => {
  console.log(`Server running on PORT ${PORT}`);
});
