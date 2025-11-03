// Weather API Configuration
// Option 1: OpenWeatherMap (requires API key from https://openweathermap.org/api)
const API_KEY = '9742a31c361b2334d6899226ddc8650f';
const USE_OPENWEATHER = false; // Set to true when you have an API key

// Option 2: wttr.in (free, no API key needed, works without CORS issues)
const USE_WTTR = true; // Set to true for instant testing without API key
const WTTR_URL = 'https://wttr.in';

// DOM Elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const loading = document.getElementById('loading');
const weatherContent = document.getElementById('weatherContent');
const errorMessage = document.getElementById('errorMessage');

// Update weather display elements
const locationNameEl = document.getElementById('locationName');
const currentTimeEl = document.getElementById('currentTime');
const weatherIconEl = document.getElementById('weatherIcon');
const temperatureEl = document.getElementById('temperature');
const conditionEl = document.getElementById('condition');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('windSpeed');
const feelsLikeEl = document.getElementById('feelsLike');

// Event Listeners
searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) {
        fetchWeatherData({ q: city });
    } else {
        showError('Please enter a city name');
    }
});

locationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                fetchWeatherData({ lat: latitude, lon: longitude });
            },
            (error) => {
                showError('Unable to get your location. Please enter a city name.');
            }
        );
    } else {
        showError('Geolocation is not supported by your browser');
    }
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchBtn.click();
    }
});

// Fetch weather data from API
async function fetchWeatherData(params) {
    showLoading();
    
    try {
        let data;
        
        if (USE_WTTR) {
            // Use wttr.in (free, no API key needed)
            data = await fetchWeatherFromWttr(params);
        } else if (USE_OPENWEATHER) {
            // Use OpenWeatherMap
            if (API_KEY === 'demo_key_replace_me') {
                showError('Please add your OpenWeatherMap API key to script.js. Get it from: https://openweathermap.org/api');
                return;
            }
            data = await fetchWeatherFromOpenWeather(params);
        } else {
            showError('Please enable USE_WTTR or get an OpenWeatherMap API key');
            return;
        }
        
        displayWeatherData(data);
        hideError();
    } catch (error) {
        console.error('Error fetching weather data:', error);
        showError(error.message || 'Failed to fetch weather data. Please try again.');
        hideLoading();
    }
}

// Fetch from wttr.in (free API, no CORS issues)
async function fetchWeatherFromWttr(params) {
    let city = 'London'; // Default
    
    if (params.q) {
        city = params.q;
    } else if (params.lat && params.lon) {
        city = `${params.lat},${params.lon}`;
    }
    
    const url = `${WTTR_URL}/${city}?format=j1`;
    const response = await fetch(url);
    
    if (!response.ok) {
        throw new Error('Could not fetch weather data');
    }
    
    const data = await response.json();
    
    // Convert wttr.in format to our display format
    const current = data.current_condition[0];
    const location = data.nearest_area[0];
    
    return {
        name: location.areaName[0].value,
        sys: { country: location.country[0].value },
        main: {
            temp: parseFloat(current.temp_F),
            feels_like: parseFloat(current.FeelsLikeF),
            humidity: parseInt(current.humidity)
        },
        wind: {
            speed: parseFloat(current.windspeedMiles)
        },
        weather: [{
            main: getWeatherCondition(current.weatherDesc[0].value),
            icon: getIconFromCondition(current.weatherCode)
        }]
    };
}

// Fetch from OpenWeatherMap
async function fetchWeatherFromOpenWeather(params) {
    const url = new URL('https://api.openweathermap.org/data/2.5/weather');
    url.searchParams.append('appid', API_KEY);
    url.searchParams.append('units', 'imperial');
    
    Object.keys(params).forEach(key => {
        url.searchParams.append(key, params[key]);
    });

    const response = await fetch(url);
    
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
}

// Helper to convert wttr.in conditions
function getWeatherCondition(desc) {
    const descLower = desc.toLowerCase();
    if (descLower.includes('sun') || descLower.includes('clear')) return 'Clear';
    if (descLower.includes('cloud')) return 'Clouds';
    if (descLower.includes('rain')) return 'Rain';
    if (descLower.includes('storm')) return 'Thunderstorm';
    if (descLower.includes('snow')) return 'Snow';
    if (descLower.includes('mist') || descLower.includes('fog')) return 'Mist';
    return 'Clear';
}

function getIconFromCondition(code) {
    // Map wttr.in codes to OpenWeather icon codes
    const codeMap = {
        '113': '01d', '116': '02d', '119': '04d', '122': '04d',
        '143': '50d', '176': '10d', '179': '10d', '182': '13d',
        '185': '13d', '200': '11d', '227': '13d', '230': '13d',
        '248': '50d', '260': '50d', '263': '09d', '266': '09d',
        '281': '09d', '284': '09d', '293': '09d', '296': '09d',
        '299': '09d', '302': '09d', '305': '09d', '308': '09d',
        '311': '09d', '314': '09d', '317': '09d', '320': '13d',
        '323': '13d', '326': '13d', '329': '13d', '332': '13d',
        '335': '13d', '338': '13d', '350': '13d', '353': '09d',
        '356': '09d', '359': '09d', '362': '09d', '365': '09d',
        '368': '13d', '371': '13d', '374': '09d', '377': '09d',
        '386': '11d', '389': '11d', '392': '11d', '395': '13d'
    };
    return codeMap[code] || '01d';
}

// Display weather data on the page
function displayWeatherData(data) {
    // Update location and time
    locationNameEl.textContent = `${data.name}, ${data.sys.country}`;
    currentTimeEl.textContent = getCurrentTime();
    
    // Update temperature and condition
    temperatureEl.textContent = `${Math.round(data.main.temp)}°F`;
    conditionEl.textContent = data.weather[0].main;
    
    // Update weather icon
    const iconCode = data.weather[0].icon;
    weatherIconEl.innerHTML = getWeatherIcon(iconCode);
    
    // Update details
    humidityEl.textContent = `${data.main.humidity}%`;
    windSpeedEl.textContent = `${Math.round(data.wind.speed)} mph`;
    feelsLikeEl.textContent = `${Math.round(data.main.feels_like)}°F`;
    
    // Show content and hide loading
    hideLoading();
    weatherContent.style.display = 'block';
}

// Get weather icon based on icon code
function getWeatherIcon(iconCode) {
    // Map OpenWeatherMap icon codes to SVG icons
    const iconMap = {
        '01d': getSunnyIcon(),
        '01n': getClearNightIcon(),
        '02d': getPartlyCloudyIcon(),
        '02n': getPartlyCloudyNightIcon(),
        '03d': getCloudyIcon(),
        '03n': getCloudyIcon(),
        '04d': getCloudyIcon(),
        '04n': getCloudyIcon(),
        '09d': getRainIcon(),
        '09n': getRainIcon(),
        '10d': getRainIcon(),
        '10n': getRainIcon(),
        '11d': getThunderstormIcon(),
        '11n': getThunderstormIcon(),
        '13d': getSnowIcon(),
        '13n': getSnowIcon(),
        '50d': getMistIcon(),
        '50n': getMistIcon()
    };
    
    return iconMap[iconCode] || getSunnyIcon();
}

// Weather icon SVG functions
function getSunnyIcon() {
    return `<svg viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="25" fill="#FFD93D" opacity="0.3"/>
        <circle cx="32" cy="28" r="15" fill="#FFD93D"/>
        <path d="M20 20L18 18" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <path d="M32 12L32 10" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <path d="M44 20L46 18" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <path d="M50 28H52" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <path d="M46 40L44 42" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <path d="M52 36H50" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <path d="M32 54L32 52" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <path d="M18 40L20 42" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <path d="M12 36H14" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
}

function getClearNightIcon() {
    return `<svg viewBox="0 0 64 64" fill="none">
        <path d="M32 44C40.8366 44 48 36.8366 48 28C48 26.9735 47.8527 25.9773 47.5785 25.0304" stroke="#FFD93D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="32" cy="32" r="25" fill="#FFD93D" opacity="0.15"/>
        <circle cx="20" cy="18" r="2" fill="#FFD93D" opacity="0.6"/>
        <circle cx="45" cy="25" r="1.5" fill="#FFD93D" opacity="0.4"/>
        <circle cx="50" cy="12" r="1" fill="#FFD93D" opacity="0.5"/>
    </svg>`;
}

function getPartlyCloudyIcon() {
    return `<svg viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="25" fill="#FFD93D" opacity="0.3"/>
        <circle cx="28" cy="28" r="12" fill="#FFD93D"/>
        <path d="M24 24L22 22" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <path d="M32 18L32 16" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <path d="M40 24L42 22" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <path d="M44 28H46" stroke="#F6AE2D" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="50" cy="38" rx="12" ry="10" fill="#E5E7EB"/>
        <ellipse cx="45" cy="35" rx="8" ry="6" fill="#D1D5DB"/>
    </svg>`;
}

function getPartlyCloudyNightIcon() {
    return `<svg viewBox="0 0 64 64" fill="none">
        <path d="M28 40C36.8366 40 44 32.8366 44 24C44 22.9735 43.8527 21.9773 43.5785 21.0304" stroke="#FFD93D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="28" cy="28" r="20" fill="#FFD93D" opacity="0.15"/>
        <ellipse cx="50" cy="38" rx="12" ry="10" fill="#E5E7EB"/>
        <ellipse cx="45" cy="35" rx="8" ry="6" fill="#D1D5DB"/>
    </svg>`;
}

function getCloudyIcon() {
    return `<svg viewBox="0 0 64 64" fill="none">
        <ellipse cx="45" cy="38" rx="18" ry="15" fill="#E5E7EB"/>
        <ellipse cx="35" cy="32" rx="15" ry="12" fill="#D1D5DB"/>
        <ellipse cx="50" cy="40" rx="12" ry="10" fill="#F3F4F6"/>
        <circle cx="32" cy="32" r="25" fill="#FFD93D" opacity="0.1"/>
    </svg>`;
}

function getRainIcon() {
    return `<svg viewBox="0 0 64 64" fill="none">
        <ellipse cx="45" cy="35" rx="18" ry="15" fill="#9CA3AF"/>
        <ellipse cx="35" cy="30" rx="15" ry="12" fill="#6B7280"/>
        <ellipse cx="50" cy="37" rx="12" ry="10" fill="#D1D5DB"/>
        <path d="M25 52L24 58" stroke="#93C5FD" stroke-width="2" stroke-linecap="round"/>
        <path d="M30 52L29 58" stroke="#93C5FD" stroke-width="2" stroke-linecap="round"/>
        <path d="M35 52L34 58" stroke="#93C5FD" stroke-width="2" stroke-linecap="round"/>
        <path d="M40 52L39 58" stroke="#93C5FD" stroke-width="2" stroke-linecap="round"/>
        <path d="M45 52L44 58" stroke="#93C5FD" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
}

function getThunderstormIcon() {
    return `<svg viewBox="0 0 64 64" fill="none">
        <ellipse cx="45" cy="30" rx="18" ry="15" fill="#4B5563"/>
        <ellipse cx="35" cy="25" rx="15" ry="12" fill="#374151"/>
        <path d="M28 48L34 40L28 40L32 36" stroke="#FCD34D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="#FCD34D"/>
        <circle cx="32" cy="32" r="25" fill="#FFD93D" opacity="0.2"/>
    </svg>`;
}

function getSnowIcon() {
    return `<svg viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="25" fill="#E0E7FF" opacity="0.5"/>
        <ellipse cx="45" cy="35" rx="18" ry="15" fill="#E5E7EB"/>
        <ellipse cx="35" cy="30" rx="15" ry="12" fill="#D1D5DB"/>
        <path d="M26 50L26 52M26 54L26 56" stroke="#60A5FA" stroke-width="2" stroke-linecap="round"/>
        <path d="M32 48L32 50M32 52L32 54" stroke="#60A5FA" stroke-width="2" stroke-linecap="round"/>
        <path d="M38 50L38 52M38 54L38 56" stroke="#60A5FA" stroke-width="2" stroke-linecap="round"/>
        <circle cx="26" cy="53" r="2" fill="#60A5FA"/>
        <circle cx="32" cy="51" r="2" fill="#60A5FA"/>
        <circle cx="38" cy="53" r="2" fill="#60A5FA"/>
    </svg>`;
}

function getMistIcon() {
    return `<svg viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="25" fill="#F3F4F6" opacity="0.5"/>
        <path d="M15 30Q20 28 25 30T35 30" stroke="#D1D5DB" stroke-width="3" fill="none"/>
        <path d="M20 38Q25 36 30 38T40 38" stroke="#D1D5DB" stroke-width="3" fill="none"/>
        <path d="M25 46Q30 44 35 46T45 46" stroke="#D1D5DB" stroke-width="3" fill="none"/>
    </svg>`;
}

// Utility functions
function showLoading() {
    loading.style.display = 'flex';
    weatherContent.style.display = 'none';
    errorMessage.classList.remove('show');
}

function hideLoading() {
    loading.style.display = 'none';
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    hideLoading();
    weatherContent.style.display = 'none';
}

function hideError() {
    errorMessage.classList.remove('show');
}

function getCurrentTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
    });
    const dateString = now.toLocaleDateString('en-US', { 
        weekday: 'long',
        month: 'long',
        day: 'numeric'
    });
    return `${dateString}, ${timeString}`;
}

// Load default weather on page load (optional)
// Uncomment the line below and set your default city
// window.addEventListener('load', () => fetchWeatherData({ q: 'New York' }));

