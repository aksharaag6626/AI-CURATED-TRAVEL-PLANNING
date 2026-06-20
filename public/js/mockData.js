const locationDB = {
    "ujjain": {
        cat: "Spiritual & Religious",
        ideal: "October to March",
        minBudget: 1750,
        travel: [
            { mode: "Train", route: "Bhopal Junction -> Ujjain Junction", details: "Panchvalley Exp (19344)", cost: 505, dur: "3h 15m" },
            { mode: "Bus", route: "Bhopal ISBT -> Ujjain Bus Stand", details: "Chartered Bus AC", cost: 350, dur: "4h" },
            { mode: "Taxi", route: "Bhopal -> Ujjain", details: "Private Cab via NH86", cost: 2500, dur: "3h 30m" }
        ],
        places: ["Mahakaleshwar Jyotirlinga", "Kal Bhairav Temple", "Ram Ghat (Kshipra River)", "Harsiddhi Temple", "Jantar Mantar (Vedh Shala)"],
        rests: [
            {name: "Shree Ganga Restaurant", dish: "Mahakal Thali", desc: "A top-rated vegetarian spot near the temple."}, 
            {name: "Sagar Gaire Fast Food", dish: "Veg Sandwich & Pasta", desc: "Popular fast food chain loved by locals and travelers."},
            {name: "Bholenath Bhojnalaya", dish: "Dal Bafla", desc: "Traditional Malwi cuisine served fresh and hot."}
        ],
        history: "Ujjain, situated on the banks of the Kshipra River, is one of the oldest cities in India..."
    }
};

window.generateMockResponse = function(startCity, city, days, purpose) {
    const cityKey = city.toLowerCase();
    const hasRealData = locationDB[cityKey];
    const numDays = Number(days);
    
    const places = hasRealData ? locationDB[cityKey].places : [`${purpose} Tour of ${city}`, `${city} Heritage Museum`, `Local Street Food Tour`];
    const rests = hasRealData ? locationDB[cityKey].rests : [
        {name: `Famous ${city} Diner`, dish: "Local Speciality Meal", desc: "A must-visit culinary staple based on top local reviews."}
    ];

    const hostelCostPerNight = 400; 
    const foodCostPerDay = 350; 
    const dailyTransport = 150; 
    const estimatedTravelFare = 800; 
    const calculatedRealisticBudget = ((hostelCostPerNight + foodCostPerDay + dailyTransport) * numDays) + estimatedTravelFare;

    const totalEst = hasRealData ? locationDB[cityKey].minBudget : calculatedRealisticBudget;

    let dayArray = [];
    for(let i=1; i<=days; i++) {
        let p1 = places[(i*2 - 2) % places.length];
        dayArray.push({
            day: i,
            title: i === 1 ? `Arrival & Primary ${purpose} Activity` : `Immersive Experience`,
            activities: [
                { time_schedule: "09:00 AM - 12:00 PM (Morning)", location: p1 || "City Center", desc: `Start your day exploring.`, why_famous: "Iconic landmark." }
            ]
        });
    }

    return {
        category: hasRealData ? locationDB[cityKey].cat : "Spiritual & Religious",
        ideal_time_to_visit: hasRealData ? locationDB[cityKey].ideal : "September to November",
        travel_options: hasRealData ? locationDB[cityKey].travel.map(t => ({mode: t.mode, route: t.route, details: t.details, est_cost: t.cost, duration: t.dur})) : [
            { mode: "Train", route: `${startCity} -> ${city}`, details: "Superfast Express", est_cost: 850, duration: "12h" }
        ],
        days: dayArray,
        restaurants: rests,
        minimum_budget: totalEst,
        city_history: hasRealData ? locationDB[cityKey].history : `The city of ${city} holds a rich and vibrant history.`
    };
}