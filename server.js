const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
const { OAuth2Client } = require('google-auth-library');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// MONGODB CONNECTION & SCHEMAS
// ==========================================
if (!process.env.MONGO_URI) {
    console.error("[!] Missing MONGO_URI in .env file!");
} else {
    mongoose.connect(process.env.MONGO_URI)
        .then(() => console.log('✅ Connected to MongoDB Atlas'))
        .catch(err => console.error('❌ MongoDB Connection Error:', err));
}

const tripSchema = new mongoose.Schema({
    startCity: { type: String, lowercase: true, trim: true },
    city: { type: String, lowercase: true, trim: true },
    days: Number,
    purpose: { type: String, lowercase: true, trim: true },
    data: Object
});
const Trip = mongoose.model('Trip', tripSchema);

const userSchema = new mongoose.Schema({
    googleId: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    name: String,
    picture: String,
    createdAt: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

app.post('/api/auth/google', async (req, res) => {
    const { credential } = req.body;
    try {
        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();

        let user = await User.findOne({ googleId: payload.sub });
        if (!user) {
            user = await User.create({
                googleId: payload.sub,
                email: payload.email,
                name: payload.name,
                picture: payload.picture
            });
            console.log("👤 New user registered:", user.name);
        } else {
            console.log("👋 Returning user logged in:", user.name);
        }

        res.json({ success: true, user });
    } catch (err) {
        console.error("Auth Error:", err);
        res.status(401).json({ success: false, error: "Invalid Google Token" });
    }
});

// ==========================================
// PREMIUM IMAGE FETCHER (UNSPLASH / PEXELS / WIKI / FALLBACK)
// ==========================================
const fallbacks = [
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1504150558240-0b4fd8946624?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1530789253388-582c481c54b0?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1473625247510-8ceb1760943f?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1519451241324-20b4ea2c4220?q=80&w=800&auto=format&fit=crop'
];

async function fetchLocationImage(location, cityName, usedImages) {
    // 1. Clean Place Name (removes AI brackets if any slipped through)
    let cleanLocation = location.replace(/\s*\(.*?\)\s*/g, '').split(',')[0].trim();
    
    // Structured Context Query
    const query = encodeURIComponent(`${cleanLocation} landmark`);

    const getFallback = () => {
        let available = fallbacks.filter(f => !usedImages.has(f));
        if (available.length === 0) available = fallbacks; 
        const chosen = available[Math.floor(Math.random() * available.length)];
        usedImages.add(chosen);
        return chosen;
    };

    // 2. PREMIUM API: Unsplash
    if (process.env.UNSPLASH_API_KEY) {
        try {
            const res = await fetch(`https://api.unsplash.com/search/photos?query=${query}&orientation=landscape&per_page=3`, {
                headers: { 'Authorization': `Client-ID ${process.env.UNSPLASH_API_KEY}` }
            });
            const data = await res.json();
            if (data.results && data.results.length > 0) {
                for (let img of data.results) {
                    if (!usedImages.has(img.urls.regular)) {
                        usedImages.add(img.urls.regular);
                        return img.urls.regular;
                    }
                }
            }
        } catch (e) { console.log("Unsplash fetch failed, trying next..."); }
    }

    // 3. PREMIUM API: Pexels
    if (process.env.PEXELS_API_KEY) {
        try {
            const res = await fetch(`https://api.pexels.com/v1/search?query=${query}&orientation=landscape&per_page=3`, {
                headers: { 'Authorization': process.env.PEXELS_API_KEY }
            });
            const data = await res.json();
            if (data.photos && data.photos.length > 0) {
                for (let photo of data.photos) {
                    if (!usedImages.has(photo.src.large)) {
                        usedImages.add(photo.src.large);
                        return photo.src.large;
                    }
                }
            }
        } catch (e) { console.log("Pexels fetch failed, trying next..."); }
    }

    // 4. IMPROVED FREE API: Wikipedia PageImages + Extracts
    const lowerLoc = cleanLocation.toLowerCase();
    const skipWords = ['check-in', 'travel', 'lunch', 'dinner', 'breakfast', 'airport', 'hotel', 'restaurant', 'cafe', 'point', 'view', 'ride', 'tour', 'train', 'station', 'eatery', 'relax'];
    
    if (!skipWords.some(word => lowerLoc.includes(word))) {
        try {
            const wikiQuery = encodeURIComponent(`${cleanLocation}`);
            const wikiRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${wikiQuery}&gsrlimit=3&prop=pageimages|extracts&exintro=1&explaintext=1&pithumbsize=800&format=json&origin=*`);
            const wikiData = await wikiRes.json();

            if (wikiData.query && wikiData.query.pages) {
                const pages = Object.values(wikiData.query.pages);
                for (let page of pages) {
                    if (page.thumbnail && page.thumbnail.source) {
                        const imgUrl = page.thumbnail.source;
                        const lowerImg = imgUrl.toLowerCase();
                        const summary = (page.extract || "").toLowerCase();
                        
                        // Strict check for biographies, artists, movies, and weapons
                        const isPerson = summary.includes('born') || summary.includes('politician') || summary.includes('painter') || summary.includes('artist') || summary.includes('minister') || summary.includes('actor') || summary.includes('scientist') || summary.match(/\b(he|she) was\b/);
                        const isMediaOrWeapon = summary.includes('film') || summary.includes('movie') || summary.includes('album') || summary.includes('cartridge') || summary.includes('weapon');
                        
                        if (!lowerImg.endsWith('.svg') && !lowerImg.includes('logo') && !lowerImg.includes('map') && !lowerImg.includes('flag') && !isPerson && !isMediaOrWeapon && !usedImages.has(imgUrl)) {
                            usedImages.add(imgUrl);
                            return imgUrl;
                        }
                    }
                }
            }
        } catch (e) { console.log("Wiki fetch failed."); }
    }

    // 5. Ultimate Fallback System
    return getFallback();
}

async function enrichDataWithImages(parsedData, city) {
    if (!parsedData || !parsedData.days) return parsedData;
    
    console.log("📸 Fetching structured images...");
    const promises = [];
    const usedImages = new Set(); 
    
    parsedData.days.forEach(day => {
        if (day.activities) {
            day.activities.forEach(act => {
                const promise = fetchLocationImage(act.location, city, usedImages).then(url => {
                    act.image_url = url; 
                });
                promises.push(promise);
            });
        }
    });
    
    await Promise.all(promises); 
    console.log("🖼️ All images fetched and embedded into JSON!");
    return parsedData;
}

// ==========================================
// TRIP GENERATOR ENDPOINT
// ==========================================
app.post('/api/generate-itinerary', async (req, res) => {
    const { startCity, city, days, purpose } = req.body;
    
    const geminiKey1 = process.env.GEMINI_API_KEY;
    const geminiKey2 = process.env.GEMINI_API_KEY_2;
    const geminiKey3 = process.env.GEMINI_API_KEY_3;
    const groqKey1 = process.env.GROQ_API_KEY;
    const groqKey2 = process.env.GROQ_API_KEY_2;
    const groqKey3 = process.env.GROQ_API_KEY_3;

    if (!geminiKey1 || !geminiKey2 || !geminiKey3 || !groqKey1 || !groqKey2 || !groqKey3) {
        console.error("[!] Missing API Keys in .env file! Ensure you have all 6 keys defined.");
        return res.status(500).json({ error: "API Keys missing. Please check .env file." });
    }

    const normStart = startCity.toLowerCase().trim();
    const normCity = city.toLowerCase().trim();
    const normPurpose = purpose.toLowerCase().trim();
    const numDays = parseInt(days);

    try {
        console.log(`\n🔍 Checking DB for: ${startCity} to ${city} for ${days} days (${purpose})`);
        
        const startRegex = new RegExp('^' + normStart.substring(0, 3), 'i');
        const cityRegex = new RegExp('^' + normCity.substring(0, 3), 'i');
        
        const cachedTrip = await Trip.findOne({ 
            startCity: { $regex: startRegex }, 
            city: { $regex: cityRegex }, 
            days: numDays, 
            purpose: normPurpose 
        });

        if (cachedTrip) {
            console.log("⚡ Match found! Serving lightning-fast cached data from MongoDB.");
            return res.json(cachedTrip.data);
        }
    } catch (dbError) {
        console.error("⚠️ Database check failed:", dbError.message);
    }

    const promptText = `
    You are a STRICT JSON-ONLY travel planning API. 
    Return ONLY valid JSON. No explanation, no markdown, no extra text.

    TASK:
    Generate a ${days}-day travel itinerary from "${startCity}" to "${city}" for purpose: "${purpose}".

    =====================
    1. CITY VALIDATION (HIGHEST PRIORITY)
    =====================
    - If "${city}" or "${startCity}" is invalid or fictional → return EXACTLY:
    {"is_valid":false,"error":"invalid_city"}
    - Auto-correct minor spelling mistakes (e.g., "Pachmari" -> "Pachmarhi").

    =====================
    2. ZERO HALLUCINATION POLICY
    =====================
    - ALL locations and restaurants MUST physically exist strictly within "${city}".
    - NEVER include places from neighboring cities or states.
    - If you cannot find enough real places for ${days} days, space them out evenly rather than inventing fake places.

    =====================
    3. LOCATION NAMING (CRITICAL FOR IMAGE APIs)
    =====================
    - "location" MUST be the exact, widely recognized Wikipedia or Google Maps title.
    - ❌ STRICTLY FORBIDDEN: Parentheses, hyphens, or descriptive suffixes.
    - ❌ STRICTLY FORBIDDEN GENERIC WORDS: "Check-in", "Hotel", "Shopping", "Relax", "Stroll", "Departure", "Local Market", "Viewpoint", "Sunset Point".
    - ✔️ STRICT CITY SUFFIX (MANDATORY): You MUST prepend "${city}" to the Ending of EVERY SINGLE "location" and "name" to guarantee exact image API matches. 
      * Example 1: Output "Mall Road ${city}" (NOT "Mall Road") . 
      * Example 2: Output "Bee Falls ${city}" (NOT "Bee Falls").
      * Example 3: Output "Hadimba Temple ${city}" (NOT "Hadimba Temple").
    - ONLY include specific, named monuments, temples, waterfalls, lakes, museums, peaks, or parks.

    =====================
    4. DYNAMIC ACTIVITY PLANNING
    =====================
    - Provide 3 to 5 activities per day depending on the size of "${city}" and travel distances.
    - Activities on the same day MUST be geographically clustered to minimize driving.
    - Time labels MUST be chosen from: "Morning", "Late Morning", "Afternoon", "Evening", "Night".
    - "Night" activities MUST be real evening attractions or specific illuminated landmarks, NOT generic dinners.

    =====================
    5. RESTAURANTS (STRICT)
    =====================
    - Provide EXACTLY 3 authentic, real-world restaurants located in "${city}".
    - ❌ Forbidden: Generic names ("Top Restaurant", "Local Dhaba", "Famous Food Place").
    - ✔️ MUST use the strict city suffix rule here as well (e.g., " Cafe Under Tree ${city}").
    - "must_try_dish" MUST be a real, specific dish actually served there or famous in that specific region.

    =====================
    6. TRANSPORT RULES
    =====================
    - Provide EXACTLY 3 transport options: "Train", "Bus", "Flight".
    - If no direct connection exists, calculate the nearest hub (e.g., "Flight to Bhopal + Cab to Pachmarhi").
    - "est_cost" MUST be realistic Indian Rupees (INR).

    =====================
    7. BUDGET & COORDINATES (CRITICAL)
    =====================
    - "minimum_budget": Calculate (Cheapest transport cost * 2) + (1500 * ${days}). Return ONLY the final integer.
    - "coordinates": Every location and restaurant MUST have realistic latitude and longitude.
    - ❌ NEVER USE 0.0, 0.0 (This points to the ocean). If exact coordinates are unknown, use the general coordinates of "${city}".

    =====================
    EXPECTED JSON SCHEMA
    =====================
    {
      "is_valid": true,
      "corrected_start_city": "",
      "corrected_destination_city": "",
      "category": "",
      "ideal_time_to_visit": "",
      "travel_options": [
        {"mode": "Train","route": "","details": "","est_cost": 0,"duration": ""},
        {"mode": "Bus","route": "","details": "","est_cost": 0,"duration": ""},
        {"mode": "Flight","route": "","details": "","est_cost": 0,"duration": ""}
      ],
      "days": [
        {
          "day": 1,
          "title": "",
          "activities": [
            {"time_schedule": "Morning","location": "","desc": "","why_famous": "","coordinates": {"lat": 22.4674,"lng": 78.4346}},
            {"time_schedule": "Afternoon","location": "","desc": "","why_famous": "","coordinates": {"lat": 22.4674,"lng": 78.4346}},
            {"time_schedule": "Evening","location": "","desc": "","why_famous": "","coordinates": {"lat": 22.4674,"lng": 78.4346}}
          ]
        }
      ],
      "restaurants": [
        {"name": "","must_try_dish": "","neighborhood": "","price_estimate": 0,"desc": "","coordinates": {"lat": 22.4674,"lng": 78.4346}},
        {"name": "","must_try_dish": "","neighborhood": "","price_estimate": 0,"desc": "","coordinates": {"lat": 22.4674,"lng": 78.4346}},
        {"name": "","must_try_dish": "","neighborhood": "","price_estimate": 0,"desc": "","coordinates": {"lat": 22.4674,"lng": 78.4346}}
      ],
      "city_history": "",
      "minimum_budget": 0,
      "reality_check": {
        "passed": true,
        "validation_notes": ""
      }
    }
    `;

    const cleanJSON = (rawText) => {
        let cleaned = rawText.trim();
        if (cleaned.startsWith('```')) {
            cleaned = cleaned.replace(/^```(json)?\n?/, '').replace(/\n?```$/, '');
        }
        cleaned = cleaned.replace(/,\s*([\]}])/g, '$1');
        return JSON.parse(cleaned);
    };

    const processAndSend = async (parsedData, resObj) => {
        if (!parsedData.is_valid) return resObj.json(parsedData);
        
        const finalStart = (parsedData.corrected_start_city || startCity).toLowerCase().trim();
        const finalDest = (parsedData.corrected_destination_city || city).toLowerCase().trim();
        
        try {
            const cachedTrip = await Trip.findOne({ 
                startCity: finalStart, 
                city: finalDest, 
                days: numDays, 
                purpose: normPurpose 
            });
            
            if (cachedTrip) {
                console.log(`⚡ AI Corrected typo to "${finalDest}". Match found in DB!`);
                return resObj.json(cachedTrip.data);
            }
        } catch (e) {}

        const enrichedData = await enrichDataWithImages(parsedData, finalDest);
        
        try {
            await Trip.updateOne(
                { startCity: finalStart, city: finalDest, days: numDays, purpose: normPurpose }, 
                { $set: { data: enrichedData } }, 
                { upsert: true }
            );
            console.log(`💾 Saved AI data in MongoDB under corrected names: ${finalStart} to ${finalDest}`);
        } catch (saveErr) {}
        
        return resObj.json(enrichedData);
    };

    let rateLimitHit = false;

    // STAGE 1: GEMINI 1
    try {
        console.log("\n[1/6] Attempting to fetch from Gemini (Account 1)...");
        const geminiUrl1 = ['http', 's://', 'generativelanguage.', 'googleapis.', 'com/v1beta/models/gemini-2.5-flash:generateContent?key=', geminiKey1].join('');
        const res1 = await fetch(geminiUrl1, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.2 } })
        });

        if (!res1.ok) { if (res1.status === 429) rateLimitHit = true; throw new Error(`Status ${res1.status}`); }
        
        let parsedData = cleanJSON((await res1.json()).candidates[0].content.parts[0].text);
        console.log("✅ Success with Gemini (Account 1)!");
        return await processAndSend(parsedData, res);

    } catch (err1) {
        console.error(`❌ Gemini (Account 1) Failed!`);

        // STAGE 2: GEMINI 2
        try {
            console.log("\n[2/6] Attempting to fetch from Gemini (Account 2)...");
            const geminiUrl2 = ['http', 's://', 'generativelanguage.', 'googleapis.', 'com/v1beta/models/gemini-2.5-flash:generateContent?key=', geminiKey2].join('');
            const res2 = await fetch(geminiUrl2, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.2 } })
            });

            if (!res2.ok) { if (res2.status === 429) rateLimitHit = true; throw new Error(`Status ${res2.status}`); }
            
            let parsedData2 = cleanJSON((await res2.json()).candidates[0].content.parts[0].text);
            console.log("✅ Success with Gemini (Account 2)!");
            return await processAndSend(parsedData2, res);

        } catch (err2) {
            console.error(`❌ Gemini (Account 2) Failed!`);

            // STAGE 3: GEMINI 3
            try {
                console.log("\n[3/6] Attempting to fetch from Gemini (Account 3)...");
                const geminiUrl3 = ['http', 's://', 'generativelanguage.', 'googleapis.', 'com/v1beta/models/gemini-2.5-flash:generateContent?key=', geminiKey3].join('');
                const res3 = await fetch(geminiUrl3, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.2 } })
                });

                if (!res3.ok) { if (res3.status === 429) rateLimitHit = true; throw new Error(`Status ${res3.status}`); }
                
                let parsedData3 = cleanJSON((await res3.json()).candidates[0].content.parts[0].text);
                console.log("✅ Success with Gemini (Account 3)!");
                return await processAndSend(parsedData3, res);

            } catch (err3) {
                console.error(`❌ Gemini (Account 3) Failed!`);

                // STAGE 4: GROQ 1
                try {
                    console.log("\n[4/6] Attempting to fetch from Groq (Account 1)...");
                    const groqUrl = ['http', 's://', 'api.', 'groq.', 'com/openai/v1/chat/completions'].join('');
                    const res4 = await fetch(groqUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey1}` },
                        body: JSON.stringify({ model: 'llama-3.3-70b-versatile', response_format: { type: "json_object" }, messages: [{ role: 'user', content: promptText }], temperature: 0.2 })
                    });

                    if (!res4.ok) { if (res4.status === 429) rateLimitHit = true; throw new Error(`Status ${res4.status}`); }
                    
                    let parsedData4 = cleanJSON((await res4.json()).choices[0].message.content);
                    console.log("✅ Success with Groq (Account 1)!");
                    return await processAndSend(parsedData4, res);

                } catch (err4) {
                    console.error(`❌ Groq (Account 1) Failed!`);

                    // STAGE 5: GROQ 2
                    try {
                        console.log("\n[5/6] Attempting to fetch from Groq (Account 2)...");
                        const groqUrl = ['http', 's://', 'api.', 'groq.', 'com/openai/v1/chat/completions'].join('');
                        const res5 = await fetch(groqUrl, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey2}` },
                            body: JSON.stringify({ model: 'llama-3.3-70b-versatile', response_format: { type: "json_object" }, messages: [{ role: 'user', content: promptText }], temperature: 0.2 })
                        });

                        if (!res5.ok) { if (res5.status === 429) rateLimitHit = true; throw new Error(`Status ${res5.status}`); }
                        
                        let parsedData5 = cleanJSON((await res5.json()).choices[0].message.content);
                        console.log("✅ Success with Groq (Account 2)!");
                        return await processAndSend(parsedData5, res);

                    } catch (err5) {
                        console.error(`❌ Groq (Account 2) Failed!`);
                        
                        // STAGE 6: GROQ 3
                        try {
                            console.log("\n[6/6] Attempting to fetch from Groq (Account 3)...");
                            const groqUrl = ['http', 's://', 'api.', 'groq.', 'com/openai/v1/chat/completions'].join('');
                            const res6 = await fetch(groqUrl, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey3}` },
                                body: JSON.stringify({ model: 'llama-3.3-70b-versatile', response_format: { type: "json_object" }, messages: [{ role: 'user', content: promptText }], temperature: 0.2 })
                            });

                            if (!res6.ok) { if (res6.status === 429) rateLimitHit = true; throw new Error(`Status ${res6.status}`); }
                            
                            let parsedData6 = cleanJSON((await res6.json()).choices[0].message.content);
                            console.log("✅ Success with Groq (Account 3)!");
                            return await processAndSend(parsedData6, res);

                        } catch (err6) {
                            console.error(`❌ Groq (Account 3) Failed!`);
                            console.error("\n🚨 ALL SIX API KEYS FAILED 🚨");
                            
                            if (rateLimitHit) return res.status(429).json({ is_valid: false, error: "rate_limit" });
                            return res.status(500).json({ is_valid: false, error: "server_error" });
                        }
                    }
                }
            }
        }
    }
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));