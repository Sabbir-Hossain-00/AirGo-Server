require("dotenv").config();
const express = require('express');
const app = express();
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const port = 3000;

// middleware
app.use(cors());
app.use(express.json());

// --- Utility: Load city-to-IATA mapping ---
function loadCityToIata() {
  try {
    const filePath = path.join(__dirname, "public", "citytoIata.json");
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    console.error("Failed to load citytoIata.json:", e.message);
    return {};
  }
}

// --- Get access token from Amadeus ---
async function getAccessToken() {
  const response = await fetch("https://test.api.amadeus.com/v1/security/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.AMADEUS_API_KEY,
      client_secret: process.env.AMADEUS_API_SECRET,
    }),
  });
  const data = await response.json();
  return data.access_token;
}

// --- Flight search endpoint ---
app.post("/api/flights", async (req, res) => {
  const { from, to, departure, passengers, travelClass } = req.body;

  try {
    const token = await getAccessToken();
    const url = `https://test.api.amadeus.com/v2/shopping/flight-offers?originLocationCode=${from}&destinationLocationCode=${to}&departureDate=${departure}&adults=${passengers}&travelClass=${travelClass}&max=5`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await response.json();

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch flights" });
  }
});

// --- Popular Destinations endpoint ---
app.get("/api/popular-destinations", async (req, res) => {
  const { originCityCode, period } = req.query;

  if (!originCityCode || !period) {
    return res.status(400).json({ error: "Missing originCityCode or period" });
  }

  
  try {
    const token = await getAccessToken();
    const url = `https://test.api.amadeus.com/v1/travel/analytics/air-traffic/traveled?originCityCode=${originCityCode}&period=${period}`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();
    res.json(data);

  } catch (error) {
    res.status(500).json({ error: "Failed to fetch popular destinations" });
  }
});


app.get('/', (req, res) => {
  res.send('This is AirGo Server');
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
