// --- Dark Mode Logic ---
const themeToggleBtn = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
 
function applyTheme(isDark) {
    if (isDark) {
        document.documentElement.classList.add('dark');
        themeIcon.classList.replace('fa-moon', 'fa-sun');
    } else {
        document.documentElement.classList.remove('dark');
        themeIcon.classList.replace('fa-sun', 'fa-moon');
    }
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
}

const savedTheme = localStorage.getItem('theme');
const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
applyTheme(savedTheme === 'dark' || (!savedTheme && prefersDark));

themeToggleBtn.addEventListener('click', () => applyTheme(!document.documentElement.classList.contains('dark')));

// --- Theme Colors ---
const themeColors = {
    "Spiritual & Religious": { dark: "#E65100", teal: "#FF9800", hover: "#F57C00" },
    "Adventure & Outdoor": { dark: "#3E2723", teal: "#D84315", hover: "#BF360C" },
    "Beach & Coastal": { dark: "#01579B", teal: "#00BCD4", hover: "#00ACC1" },
    "Mountains & Hill Stations": { dark: "#263238", teal: "#10B981", hover: "#059669" },
    "City & Urban Exploration": { dark: "#311B92", teal: "#6366F1", hover: "#4F46E5" },
    "Cultural & Heritage": { dark: "#4A0404", teal: "#D4AF37", hover: "#B8860B" },
    "Wildlife & Nature": { dark: "#1B5E20", teal: "#4CAF50", hover: "#43A047" },
    "Food & Culinary": { dark: "#B71C1C", teal: "#FF5252", hover: "#FF1744" },
    "Luxury & Honeymoon": { dark: "#4A148C", teal: "#E91E63", hover: "#D81B60" },
    "Budget & Backpacking": { dark: "#0A2540", teal: "#009688", hover: "#007A6E" },
    "Error": { dark: "#450a0a", teal: "#dc2626", hover: "#b91c1c" } 
};

function setDynamicTheme(category) {
    const colors = themeColors[category] || themeColors["Budget & Backpacking"];
    document.documentElement.style.setProperty('--brand-dark', colors.dark);
    document.documentElement.style.setProperty('--brand-teal', colors.teal);
    document.documentElement.style.setProperty('--brand-teal-hover', colors.hover);
}

// --- Autocomplete Logic ---
const popularCities = ["Agra", "Ahmedabad", "Amsterdam", "Bali", "Bangkok", "Barcelona", "Berlin", "Bhopal", "Cape Town", "Chennai", "Delhi", "Dubai", "Goa", "Hyderabad", "Indore", "Istanbul", "Jaipur", "Kerala", "Kolkata", "London", "Maldives", "Manali", "Mumbai", "New York", "Paris", "Pune", "Rome", "Seoul", "Singapore", "Sydney", "Tokyo", "Udaipur", "Ujjain", "Varanasi", "Venice"];

function setupAutocomplete(inputId, boxId) {
    const input = document.getElementById(inputId);
    const box = document.getElementById(boxId);
    if(!input || !box) return;

    input.addEventListener('input', function() {
        const val = this.value.toLowerCase().trim();
        box.innerHTML = '';
        if (!val) { box.classList.add('hidden'); return; }

        const matches = popularCities.filter(c => c.toLowerCase().startsWith(val) || c.toLowerCase().includes(val));
        if (matches.length > 0) {
            matches.forEach(match => {
                const div = document.createElement('div');
                div.className = 'px-5 py-3 hover:bg-gray-50 dark:hover:bg-slate-700 cursor-pointer text-gray-700 dark:text-gray-200 font-medium border-b border-gray-100 dark:border-slate-700 last:border-0 flex items-center gap-3';
                div.innerHTML = `<i class="fa-solid fa-location-dot text-brandTeal opacity-50"></i> ${match}`;
                div.onclick = () => { input.value = match; box.classList.add('hidden'); };
                box.appendChild(div);
            });
            box.classList.remove('hidden');
        } else {
            box.classList.add('hidden');
        }
    });

    document.addEventListener('click', (e) => {
        if(!input.contains(e.target) && !box.contains(e.target)) box.classList.add('hidden');
    });
}

setupAutocomplete('startCityInput', 'suggestionsStart');
setupAutocomplete('cityInput', 'suggestionsDest');

window.navigate = function(pageId, pushToHistory = true) {
    document.querySelectorAll('.page-section').forEach(sec => sec.classList.remove('active'));
    const target = document.getElementById(pageId);
    if (target) target.classList.add('active');
    window.scrollTo(0, 0);
    
    const nav = document.querySelector('nav');
    if(pageId === 'home') {
        nav.classList.remove('bg-brandDark', 'shadow-lg');
        setDynamicTheme("Budget & Backpacking"); 
    } else {
        nav.classList.add('bg-brandDark', 'shadow-lg');
    }
    if (pushToHistory) history.pushState({ page: pageId }, '', `#${pageId}`);
}

window.addEventListener('load', () => {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'itinerary') {
        const savedSession = sessionStorage.getItem('savedTrip');
        if (savedSession) {
            const parsedData = JSON.parse(savedSession);
            renderResultsToUI(parsedData.data, parsedData.startCity, parsedData.city, parsedData.days, parsedData.purpose);
            navigate('itinerary', false);
        } else {
            navigate('home', false); 
        }
    } else {
        navigate(hash || 'home', false);
    }
});

window.addEventListener('popstate', (e) => {
    if (e.state && e.state.page) navigate(e.state.page, false);
    else navigate('home', false);
});

window.toggleDay = function(dayIndex) {
    const content = document.getElementById(`content-day-${dayIndex}`);
    const icon = document.getElementById(`icon-day-${dayIndex}`);
    const wrapper = document.getElementById(`wrapper-day-${dayIndex}`);
    
    if (content.classList.contains('open')) {
        content.classList.remove('open');
        icon.classList.remove('rotate-180');
        wrapper.style.borderColor = 'transparent';
    } else {
        content.classList.add('open');
        icon.classList.add('rotate-180');
        wrapper.style.borderColor = 'var(--brand-teal)';
    }
};

window.presetSearch = function(start, dest, days, purpose) {
    document.getElementById('startCityInput').value = start;
    document.getElementById('cityInput').value = dest;
    document.getElementById('daysInput').value = days;
    document.getElementById('purposeInput').value = purpose;
    generateItinerary();
}

window.generateItinerary = async function() {
    const startCity = document.getElementById('startCityInput').value;
    const city = document.getElementById('cityInput').value;
    const days = document.getElementById('daysInput').value;
    const purpose = document.getElementById('purposeInput').value || "Famous For";

    if(!city || !days || !startCity) {
        alert("Please enter Origin, Destination, and Number of Days.");
        return;
    }

    navigate('itinerary', true);
    document.getElementById('results-screen').classList.add('hidden');
    document.getElementById('loading-screen').classList.remove('hidden');
    const statusText = document.getElementById('loading-status');

    statusText.innerText = "AI is curating your trip...";
    try {
        const response = await fetch('/api/generate-itinerary', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ startCity, city, days, purpose })
        });

        const apiData = await response.json();
        
        if (!response.ok || apiData.error) {
            renderResultsToUI({ is_valid: false, error: apiData.error || "server_error" }, startCity, city, days, purpose);
            return;
        }

        renderResultsToUI(apiData, startCity, city, days, purpose);
    } catch (error) {
        console.error("Fetch Error:", error);
        renderResultsToUI({ is_valid: false, error: "server_error" }, startCity, city, days, purpose);
    }
}

function getTimeBadgeStyles(timeStr) {
    const t = timeStr.toLowerCase();
    if(t.includes('morning')) return 'bg-gradient-to-r from-amber-100 to-orange-100 text-orange-600 border-orange-200 dark:from-orange-900/40 dark:to-amber-900/40 dark:text-orange-400 dark:border-orange-800/50';
    if(t.includes('afternoon')) return 'bg-gradient-to-r from-sky-100 to-blue-100 text-blue-600 border-blue-200 dark:from-blue-900/40 dark:to-sky-900/40 dark:text-blue-400 dark:border-blue-800/50';
    if(t.includes('evening')) return 'bg-gradient-to-r from-purple-100 to-fuchsia-100 text-purple-600 border-purple-200 dark:from-purple-900/40 dark:to-fuchsia-900/40 dark:text-purple-400 dark:border-purple-800/50';
    if(t.includes('night')) return 'bg-gradient-to-r from-indigo-100 to-slate-100 text-indigo-600 border-indigo-200 dark:from-indigo-900/40 dark:to-slate-900/40 dark:text-indigo-400 dark:border-indigo-800/50';
    return 'bg-gradient-to-r from-gray-100 to-slate-100 text-gray-600 border-gray-200 dark:from-slate-800/60 dark:to-gray-800/60 dark:text-gray-400 dark:border-slate-700';
}

function renderResultsToUI(data, startCity, city, days, purpose) {
    sessionStorage.setItem('savedTrip', JSON.stringify({ data, startCity, city, days, purpose }));
    const formatRs = (num) => '₹' + Number(num).toLocaleString('en-IN');
    
    const imgEl = document.getElementById('res-hero-bg-img');
    const idealTimeContainer = document.getElementById('res-ideal-time')?.closest('.inline-flex');

    imgEl.style.display = 'block';

    if (data.is_valid === false || data.error) {
        setDynamicTheme("Error");
        
        imgEl.src = "https://images.unsplash.com/photo-1500835556837-99ac94a94552?q=80&w=1200&auto=format&fit=crop";
        imgEl.onerror = null; 
        
        if (data.error === "rate_limit") {
            document.getElementById('res-title').innerText = "Limit Reached";
            document.getElementById('res-subtitle').innerHTML = `API limits reached. Please wait 60 seconds before generating again.`;
            document.getElementById('res-theme-badge').innerHTML = `<i class="fa-solid fa-clock mr-1"></i> Rate Limit`;
        } else if (data.error === "invalid_city") {
            document.getElementById('res-title').innerText = "Location Not Found";
            document.getElementById('res-subtitle').innerHTML = `We couldn't verify "<b>${city}</b>" or "<b>${startCity}</b>".`;
            document.getElementById('res-theme-badge').innerHTML = `<i class="fa-solid fa-triangle-exclamation mr-1"></i> Invalid Search`;
        } else {
            document.getElementById('res-title').innerText = "Server Error";
            document.getElementById('res-subtitle').innerHTML = `Failed to connect to the AI.`;
            document.getElementById('res-theme-badge').innerHTML = `<i class="fa-solid fa-bug mr-1"></i> Error`;
        }

        document.getElementById('res-total-cost').innerText = "N/A";
        
        if (idealTimeContainer) idealTimeContainer.style.display = 'none';
        document.getElementById('res-travel-options-container').parentElement.style.display = 'none';
        document.getElementById('res-days-container').parentElement.style.display = 'none';
        document.getElementById('res-restaurants-container').parentElement.style.display = 'none';
        document.getElementById('res-history-city').parentElement.parentElement.style.display = 'none';
        document.getElementById('itinerary-map').parentElement.style.display = 'none';

        document.getElementById('loading-screen').classList.add('hidden');
        document.getElementById('results-screen').classList.remove('hidden');
        return; 
    }

    const finalDestCity = data.corrected_destination_city || city;
    const finalStartCity = data.corrected_start_city || startCity;

    // FRONTEND HACK: Clean the city name out of the display strings dynamically
    const stripCitySuffix = (nameStr) => {
    if (!nameStr) return "";
    // Removes the city name from the end of the string (case insensitive) allowing for commas/hyphens
    const regex = new RegExp(`\\s*[,:-]?\\s*${finalDestCity}$`, 'i');
    return nameStr.replace(regex, '').trim();
    };

    setDynamicTheme(purpose === "Famous For" ? data.category : purpose);
    
    if (idealTimeContainer) idealTimeContainer.style.display = 'inline-flex';
    document.getElementById('res-travel-options-container').parentElement.style.display = 'block';
    document.getElementById('res-days-container').parentElement.style.display = 'block';
    document.getElementById('res-restaurants-container').parentElement.style.display = 'block';
    document.getElementById('res-history-city').parentElement.parentElement.style.display = 'block';
    document.getElementById('itinerary-map').parentElement.style.display = 'block';

    const idealTimeSpan = document.getElementById('res-ideal-time');
    if (idealTimeSpan && idealTimeSpan.parentNode) {
        idealTimeSpan.parentNode.className = "flex flex-col justify-center text-left";
        idealTimeSpan.parentNode.innerHTML = `<span class="text-[10px] uppercase tracking-widest opacity-70 font-bold mb-0.5">Ideal time to visit</span><span id="res-ideal-time" class="text-white font-black text-lg leading-none">${data.ideal_time_to_visit || "Year-round"}</span>`;
    }

    document.getElementById('res-title').innerText = finalDestCity;
    document.getElementById('res-start-city-display').innerText = finalStartCity;
    document.getElementById('res-days-text').innerText = `${days} Days Trip`;
    document.getElementById('res-purpose-text').innerText = purpose || "Famous For";
    document.getElementById('res-total-cost').innerText = formatRs(data.minimum_budget || 0);
    document.getElementById('res-theme-badge').innerHTML = `<i class="fa-solid fa-star mr-1"></i> ${data.category || purpose}`;

    const travelContainer = document.getElementById('res-travel-options-container');
    let travelHTML = '';
    if(data.travel_options && data.travel_options.length > 0) {
        data.travel_options.forEach(opt => {
            let icon = "fa-route";
            const modeLower = opt.mode.toLowerCase();
            if(modeLower.includes('flight') || modeLower.includes('plane')) icon = "fa-plane";
            if(modeLower.includes('train')) icon = "fa-train";
            if(modeLower.includes('bus')) icon = "fa-bus";
            if(modeLower.includes('taxi') || modeLower.includes('cab') || modeLower.includes('car')) icon = "fa-taxi";

            const isTrain = modeLower.includes('train');
            const detailsHtml = opt.details ? `<p class="text-[13px] text-brandTeal font-bold mt-1.5">${opt.details}</p>` : '';
            const routeHtml = opt.route ? `<p class="text-[11px] text-gray-500 dark:text-gray-400 font-semibold tracking-wide uppercase mt-1 leading-snug"><i class="fa-solid fa-arrow-progress mr-1"></i> ${opt.route}</p>` : '';

            travelHTML += `
                <div class="bg-white dark:bg-darkCard p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700 hover:shadow-md hover:border-brandTeal dark:hover:border-brandTeal transition flex flex-col justify-between transform-gpu will-change-transform">
                    <div class="flex items-start gap-4 mb-4 pb-4 border-b border-gray-100 dark:border-slate-700">
                        <div class="w-12 h-12 rounded-full bg-brandTeal/10 flex items-center justify-center text-brandTeal shrink-0 mt-0.5">
                            <i class="fa-solid ${icon} text-xl"></i>
                        </div>
                        <div class="overflow-hidden flex-1">
                            <h4 class="font-bold text-brandDark dark:text-white truncate text-lg">${opt.mode}</h4>
                            ${routeHtml}
                            ${detailsHtml}
                        </div>
                    </div>
                    <div class="flex justify-between items-end">
                        <p class="text-sm text-gray-500 dark:text-gray-400 font-medium"><i class="fa-regular fa-clock text-brandTeal mr-1"></i> ${opt.duration}</p>
                        <div class="text-right">
                            <span class="font-black text-2xl text-brandDark dark:text-gray-200">${formatRs(opt.est_cost)}</span>
                            ${isTrain ? `<div class="text-[10px] text-gray-400 uppercase tracking-widest font-bold mt-0.5">3AC Price</div>` : ''}
                            ${modeLower.includes('bus') || modeLower.includes('taxi') ? `<div class="text-[10px] text-gray-400 uppercase tracking-widest font-bold mt-0.5">Est. Price</div>` : ''}
                        </div>
                    </div>
                </div>
            `;
        });
    }
    travelContainer.innerHTML = travelHTML;

    const daysContainer = document.getElementById('res-days-container');
    daysContainer.className = "max-w-5xl mx-auto space-y-8"; 
    
    let daysHTML = '';

    const imageFallbacks = [
        'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=800&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=800&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1504150558240-0b4fd8946624?q=80&w=800&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1503220317375-aaad61436b1b?q=80&w=800&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1473625247510-8ceb1760943f?q=80&w=800&auto=format&fit=crop'
    ];

    if (data.days && data.days.length > 0) {
        data.days.forEach((d, index) => {
            const isOpen = index === 0 ? 'open' : '';
            const isRotated = index === 0 ? 'rotate-180' : '';
            const borderStyle = index === 0 ? 'border-color: var(--brand-teal);' : 'border-color: transparent;';

            let actsHTML = '';
            if (d.activities && d.activities.length > 0) {
                actsHTML = d.activities.map((act, actIndex) => {
                    // Use the FULL name for Google Maps routing to ensure accuracy
                    const searchLocation = encodeURIComponent(act.location);
                    const mapUrl = `https://maps.google.com/?q=${searchLocation}`;
                    
                    // Use the STRIPPED name for the UI rendering to keep it clean
                    const displayLocationName = stripCitySuffix(act.location);
                    
                    const fallbackImg = imageFallbacks[actIndex % imageFallbacks.length];
                    const imgUrl = (act.image_url && act.image_url.trim() !== "") ? act.image_url : fallbackImg;
                    const skeletonId = `skeleton-act-${d.day}-${actIndex}`;
                    const timeBadgeStyle = getTimeBadgeStyles(act.time_schedule);
                    
                    return `
                    <div class="relative flex flex-col md:flex-row gap-6 p-5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-[2rem] shadow-sm hover:shadow-lg transition-all duration-300 group overflow-hidden mb-8 last:mb-0 hover:-translate-y-1 transform-gpu will-change-transform">
                        
                        <div id="${skeletonId}" class="w-full md:w-64 h-60 md:h-auto shrink-0 rounded-2xl overflow-hidden relative bg-gray-200 dark:bg-slate-700 animate-pulse border border-black/5 dark:border-white/5">
                            <img src="${imgUrl}" 
                                 loading="lazy" decoding="async"
                                 class="w-full h-full object-cover transition-all duration-700 opacity-0 group-hover:scale-105 transform-gpu" 
                                 alt="${displayLocationName}" 
                                 onload="this.classList.remove('opacity-0'); document.getElementById('${skeletonId}').classList.remove('animate-pulse');"
                                 onerror="this.onerror=null; this.src='${fallbackImg}'; this.classList.remove('opacity-0'); document.getElementById('${skeletonId}').classList.remove('animate-pulse');">
                            
                            <div class="absolute top-4 left-4 md:hidden">
                                <span class="${timeBadgeStyle} px-3 py-1.5 rounded-full border text-[10px] font-black tracking-widest uppercase shadow-sm flex items-center gap-1.5">
                                    <i class="fa-solid fa-clock"></i> ${act.time_schedule}
                                </span>
                            </div>
                        </div>

                        <div class="flex-1 py-1 flex flex-col justify-center">
                            
                            <div class="hidden md:flex mb-4">
                                <span class="${timeBadgeStyle} px-3 py-1.5 rounded-xl border text-[11px] font-black tracking-widest uppercase shadow-sm flex items-center gap-1.5">
                                    <i class="fa-solid fa-clock"></i> ${act.time_schedule}
                                </span>
                            </div>
                            
                            <a href="${mapUrl}" target="_blank" class="text-2xl md:text-3xl font-extrabold text-brandDark dark:text-white hover:text-brandTeal flex items-start md:items-center gap-3 transition-colors mb-4 w-fit">
                                <span class="leading-tight decoration-brandTeal decoration-2 underline-offset-4 hover:underline">${displayLocationName}</span> 
                                <div class="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-700 flex items-center justify-center shrink-0 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-300 mt-1 md:mt-0 shadow-sm border border-gray-200 dark:border-slate-600 transform-gpu">
                                    <i class="fa-solid fa-arrow-up-right-from-square text-xs text-brandTeal"></i>
                                </div>
                            </a>
                            
                            <div class="flex items-start gap-3 mb-5 text-gray-700 dark:text-gray-300 text-sm bg-gray-50 dark:bg-slate-900/50 p-3.5 rounded-2xl border border-gray-100 dark:border-slate-700/50 shadow-inner">
                                <div class="w-8 h-8 rounded-full bg-brandYellow/15 text-brandYellow flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                                    <i class="fa-solid fa-star text-sm"></i>
                                </div>
                                <div class="flex-1">
                                    <span class="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Famous For</span>
                                    <p class="leading-relaxed font-medium">${act.why_famous}</p>
                                </div>
                            </div>
                            
                            <p class="text-gray-600 dark:text-gray-400 text-sm md:text-base leading-relaxed">${act.desc}</p>
                        </div>
                    </div>
                    `;
                }).join('');
            }

            daysHTML += `
                <div id="wrapper-day-${d.day}" class="bg-white dark:bg-darkCard rounded-[2.5rem] overflow-hidden transition-all duration-300 border-2 border-gray-200 dark:border-slate-700 shadow-md group transform-gpu will-change-transform" style="${borderStyle}">
                    <div onclick="toggleDay(${d.day})" class="cursor-pointer bg-gray-50 dark:bg-slate-800/80 p-6 md:p-8 flex justify-between items-center transition select-none">
                        <div>
                            <span class="text-xs font-extrabold text-brandTeal tracking-widest uppercase bg-brandTeal/10 px-3 py-1 rounded-lg mb-2 inline-block">Day ${d.day}</span>
                            <h4 class="text-2xl md:text-4xl font-bold text-brandDark dark:text-white mt-1">${d.title}</h4>
                        </div>
                        <div class="bg-white dark:bg-slate-700 p-3 md:p-4 rounded-full shadow-sm border border-gray-200 dark:border-slate-600 shrink-0 ml-4 group-hover:scale-110 transition-transform transform-gpu">
                            <i class="fa-solid fa-chevron-down text-brandTeal transition-transform duration-300 text-lg md:text-xl ${isRotated}" id="icon-day-${d.day}"></i>
                        </div>
                    </div>
                    
                    <div id="content-day-${d.day}" class="accordion-content ${isOpen}">
                        <div class="accordion-inner">
                            <div class="p-4 md:p-8 bg-transparent mt-2 border-t border-gray-100 dark:border-slate-700">
                                ${actsHTML}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
    }
    daysContainer.innerHTML = daysHTML;

    const restsContainer = document.getElementById('res-restaurants-container');
    let restsHTML = '';
    
    if(data.restaurants && data.restaurants.length > 0) {
        data.restaurants.slice(0, 3).forEach(rest => {
            // Full name for maps
            const searchLoc = encodeURIComponent(rest.name);
            const mapUrl = `https://maps.google.com/?q=${searchLoc}`;
            
            // Stripped name for UI
            const displayRestName = stripCitySuffix(rest.name);

            const dish = rest.must_try_dish || rest.famous_dish || "Local Speciality";
            const neighborhood = rest.neighborhood || "Local Area";
            const price = (rest.price_estimate && rest.price_estimate > 0) ? `₹${rest.price_estimate} for two` : "Price varies";

            restsHTML += `
                <a href="${mapUrl}" target="_blank" class="block bg-white dark:bg-darkCard p-6 rounded-[2rem] shadow-sm border border-gray-200 dark:border-slate-700 hover:shadow-lg hover:-translate-y-2 hover:border-brandTeal transition-all duration-300 group flex flex-col h-full text-center cursor-pointer relative overflow-hidden transform-gpu will-change-transform">
                    <div class="absolute inset-0 bg-gradient-to-b from-brandTeal/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    <div class="relative z-10 flex flex-col h-full">
                        <div class="w-16 h-16 mx-auto rounded-2xl bg-brandTeal/10 text-brandTeal flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300 mb-5 shadow-inner border border-brandTeal/20 transform-gpu">
                            <i class="fa-solid fa-utensils text-2xl"></i>
                        </div>
                        <h5 class="font-bold text-brandDark dark:text-white text-xl mb-2">${displayRestName}</h5>
                        
                        <div class="flex justify-center items-center gap-4 text-xs font-bold text-gray-500 dark:text-gray-400 mb-4">
                            <span class="flex items-center"><i class="fa-solid fa-location-dot text-brandTeal mr-1.5"></i> ${neighborhood}</span>
                            <span class="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600"></span>
                            <span class="flex items-center"><i class="fa-solid fa-wallet text-brandTeal mr-1.5"></i> ${price}</span>
                        </div>

                        <div class="bg-brandTeal/10 text-brandTeal font-bold text-xs px-4 py-2.5 rounded-xl mb-4 shadow-sm border border-brandTeal/20 inline-block mx-auto max-w-full">
                            <i class="fa-solid fa-star mr-1"></i> <span class="break-words">Must-Try: ${dish}</span>
                        </div>
                        
                        <p class="text-sm text-gray-600 dark:text-gray-400 mt-auto font-medium leading-relaxed">${rest.desc}</p>
                    </div>
                </a>
            `;
        });
    }
    restsContainer.innerHTML = restsHTML;

    document.getElementById('res-history-city').innerText = finalDestCity;
    document.getElementById('res-history-text').innerText = data.city_history || `The city of ${finalDestCity} holds a rich and vibrant history.`;

    const fallbackImage = 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=1200&auto=format&fit=crop';
    
    async function fetchRealCityImage(cityName) {
        try {
            let res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cityName)}`);
            let wikiData = await res.json();
            if (wikiData && wikiData.originalimage && wikiData.originalimage.source) return wikiData.originalimage.source;

            let searchRes = await fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cityName + ' city')}&utf8=&format=json&origin=*`);
            let searchData = await searchRes.json();
            if (searchData.query && searchData.query.search.length > 0) {
                let deepRes = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(searchData.query.search[0].title)}`);
                let deepData = await deepRes.json();
                if (deepData && deepData.originalimage && deepData.originalimage.source) return deepData.originalimage.source;
            }
        } catch (error) {
            console.log("Using default image.");
        }
        return fallbackImage;
    }

    fetchRealCityImage(finalDestCity).then(imageUrl => {
        const tempImg = new Image(); 
        
        tempImg.onload = () => {
            imgEl.src = imageUrl; 
            document.getElementById('loading-screen').classList.add('hidden');
            document.getElementById('results-screen').classList.remove('hidden');
            if(data.days) renderMap(data); 
        };
        
        tempImg.onerror = () => {
            imgEl.src = fallbackImage; 
            document.getElementById('loading-screen').classList.add('hidden');
            document.getElementById('results-screen').classList.remove('hidden');
            if(data.days) renderMap(data); 
        };
        
        tempImg.src = imageUrl; 
    });
}

let mapInstance = null;

function renderMap(data) {
    if (mapInstance) {
        mapInstance.remove();
    }

    mapInstance = L.map('itinerary-map');
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(mapInstance);

    const boundsArray = []; 
    const activityCoordinates = []; 
    let markerCount = 0;
    
    const finalDestCity = data.corrected_destination_city || "Destination";
    const stripCityPrefixMap = (nameStr) => {
        if (!nameStr) return "";
        const regex = new RegExp(`^${finalDestCity}\\s*[:-]?\\s*`, 'i');
        return nameStr.replace(regex, '').trim();
    };

    if (data.days) {
        data.days.forEach((day) => {
            if (day.activities) {
                day.activities.forEach((act) => {
                    if (act.coordinates && typeof act.coordinates.lat === 'number' && typeof act.coordinates.lng === 'number') {
                        const latLng = [act.coordinates.lat, act.coordinates.lng];
                        activityCoordinates.push(latLng);
                        boundsArray.push(latLng); 
                        
                        const displayLocationNameMap = stripCityPrefixMap(act.location);

                        const marker = L.marker(latLng).addTo(mapInstance);
                        marker.bindPopup(`
                            <div class="font-sans">
                                <b class="text-brandDark text-sm">Day ${day.day}: ${displayLocationNameMap}</b><br>
                                <span class="text-brandTeal text-xs font-bold">${act.time_schedule}</span>
                            </div>
                        `);
                        markerCount++;
                    }
                });
            }
        });
    }

    if (data.restaurants) {
        data.restaurants.forEach((rest) => {
            if (rest.coordinates && typeof rest.coordinates.lat === 'number' && typeof rest.coordinates.lng === 'number') {
                const latLng = [rest.coordinates.lat, rest.coordinates.lng];
                boundsArray.push(latLng); 
                
                const displayRestNameMap = stripCityPrefixMap(rest.name);

                const restIcon = L.divIcon({
                    html: '<div style="background-color: #F9A826; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"><i class="fa-solid fa-utensils" style="font-size: 12px;"></i></div>',
                    className: 'custom-rest-icon',
                    iconSize: [28, 28],
                    iconAnchor: [14, 14],
                    popupAnchor: [0, -14]
                });

                const marker = L.marker(latLng, {icon: restIcon}).addTo(mapInstance);
                marker.bindPopup(`
                    <div class="font-sans text-center">
                        <b class="text-brandDark text-sm">${displayRestNameMap}</b><br>
                        <span class="text-xs text-gray-500">${rest.neighborhood}</span><br>
                        <div class="mt-1 bg-brandTeal/10 text-brandTeal text-[10px] font-bold px-2 py-1 rounded-full inline-block">
                            <i class="fa-solid fa-star"></i> ${rest.must_try_dish}
                        </div>
                    </div>
                `);
                markerCount++;
            }
        });
    }

    if (activityCoordinates.length > 1) {
        L.polyline(activityCoordinates, {
            color: '#009688', 
            weight: 3,
            opacity: 0.8,
            dashArray: '8, 8', 
            lineJoin: 'round'
        }).addTo(mapInstance);
    }

    if (boundsArray.length > 1) {
        mapInstance.fitBounds(L.latLngBounds(boundsArray), { padding: [50, 50] });
    } else if (boundsArray.length === 1) {
        mapInstance.setView(boundsArray[0], 13);
    } else {
        mapInstance.setView([20.5937, 78.9629], 5); 
    }

    setTimeout(() => { mapInstance.invalidateSize(); }, 100);
}

// ==========================================
// GOOGLE AUTHENTICATION LOGIC
// ==========================================

window.handleGoogleLogin = async function(response) {
    try {
        const res = await fetch('/api/auth/google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential: response.credential })
        });
        
        const data = await res.json();
        
        if(data.success) {
            localStorage.setItem('tripPlannerUser', JSON.stringify(data.user));
            updateAuthUI(data.user);
        } else {
            alert("Login failed. Please try again.");
        }
    } catch (err) {
        console.error("Auth API Error:", err);
    }
}

function updateAuthUI(user) {
    const authWrapper = document.getElementById('auth-wrapper');
    const userProfile = document.getElementById('user-profile');
    
    if (user) {
        if(authWrapper) authWrapper.style.display = 'none';
        
        if(userProfile) {
            userProfile.classList.remove('hidden');
            userProfile.classList.add('flex');
            document.getElementById('user-avatar').src = user.picture;
            document.getElementById('user-name').innerText = user.name.split(' ')[0];
        }
    } else {
        if(authWrapper) authWrapper.style.display = 'flex';
        
        if(userProfile) {
            userProfile.classList.add('hidden');
            userProfile.classList.remove('flex');
        }
    }
}

window.logout = function() {
    localStorage.removeItem('tripPlannerUser');
    updateAuthUI(null);
}

window.addEventListener('DOMContentLoaded', () => {
    const savedUser = localStorage.getItem('tripPlannerUser');
    if (savedUser) {
        updateAuthUI(JSON.parse(savedUser));
    }
});

// ==========================================
// PRIVACY MODAL LOGIC
// ==========================================

window.openPrivacyPolicy = function(e) {
    if(e) e.preventDefault();
    const modal = document.getElementById('privacy-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        modal.children[0].classList.remove('scale-95');
        modal.children[0].classList.add('scale-100');
    }, 10);
};

window.closePrivacyPolicy = function() {
    const modal = document.getElementById('privacy-modal');
    modal.classList.add('opacity-0');
    modal.children[0].classList.remove('scale-100');
    modal.children[0].classList.add('scale-95');
    setTimeout(() => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }, 300);
};