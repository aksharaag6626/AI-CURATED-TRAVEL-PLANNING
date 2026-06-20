async function fetchItineraryFromBackend(startCity, city, days, purpose) {
    try {
        const response = await fetch('/api/generate-itinerary', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ startCity, city, days, purpose })
        });

        if (!response.ok) {
            throw new Error('Backend failed to return data');
        }

        return await response.json();
    } catch (error) {
        console.error("Failed to fetch from backend:", error);
        throw error;
    }
}