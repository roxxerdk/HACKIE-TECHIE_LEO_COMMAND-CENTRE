// --- Globals and Initial Setup ---

let map;
let selectedSatelliteId = 'SAT-1'; // Default selected satellite
const orbitRadius = 30; // Radius of the circular orbit in degrees (for visualization)
let lastDataUpdateTime = 0; // Timestamp of the last data panel update
const dataUpdateInterval = 3000; // Update data panel every 3 seconds

// Array to hold satellite data and Leaflet marker instances
const satellites = [
    { id: 'SAT-1', name: 'Explorer-I', phase: 0, marker: null, data: { altitude: 550, battery: 95, status: 'Active' } },
    { id: 'SAT-2', name: 'Sentinel-V', phase: Math.PI / 2, marker: null, data: { altitude: 550, battery: 80, status: 'Collecting' } },
    { id: 'SAT-3', name: 'Starlink-78', phase: Math.PI, marker: null, data: { altitude: 550, battery: 65, status: 'Idle' } },
];

// --- Utility Functions ---

/**
 * Generates a random integer within a range.
 */
function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Sets up the Leaflet map in the #map element.
 */
function initMap() {
    // Initialize map centered at (0, 0) (Equator, Prime Meridian)
    map = L.map('map', {
        center: [0, 0],
        zoom: 2,
        minZoom: 2,
        maxZoom: 4,
        worldCopyJump: true, // Allows panning across the antimeridian
        zoomControl: false,
        scrollWheelZoom: true 
    });

    // Add a dark-themed tile layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
    }).addTo(map);

    // Create a custom satellite icon (simple SVG)
    const satelliteIcon = L.divIcon({
        className: 'satellite-marker',
        html: '<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM7 17v-1.5a1.5 1.5 0 00-3 0V17H2.5a.5.5 0 000 1h15a.5.5 0 000-1H17v-1.5a1.5 1.5 0 00-3 0V17H7zM5.757 14.243a1 1 0 001.414 1.414l.707-.707a1 1 0 00-1.414-1.414l-.707.707zM3 11a1 1 0 100-2H2a1 1 0 100 2h1z"/></svg>',
        iconSize: [24, 24],
        iconAnchor: [12, 12]
    });

    // Initialize markers for all satellites
    satellites.forEach(sat => {
        const marker = L.marker([0, 0], { icon: satelliteIcon }).addTo(map);
        // Bind a popup but do not open it for every marker during init
        marker.bindPopup(`<b>${sat.name}</b><br>ID: ${sat.id}`);
        marker.on('click', () => selectSatellite(sat.id));
        sat.marker = marker;
    });
}

/**
 * Calculates the new position for a satellite on a circular orbit.
 */
function calculateOrbitPosition(phase) {
    const time = Date.now() / 1000; 
    const angularSpeed = 0.1; 
    const angle = time * angularSpeed + phase; 
    const lat = orbitRadius * Math.sin(angle) * Math.cos(angle * 0.5);
    const lng = orbitRadius * Math.cos(angle); 
    return { lat: parseFloat(lat.toFixed(4)), lng: parseFloat(lng.toFixed(4)) };
}

/**
 * Updates the position of all satellite markers on the map.
 */
function updateSatellitePositions() {
    const currentTime = Date.now();
    satellites.forEach(sat => {
        const { lat, lng } = calculateOrbitPosition(sat.phase);
        sat.marker.setLatLng([lat, lng]);
        if (currentTime - lastDataUpdateTime >= dataUpdateInterval) {
            if (sat.id === selectedSatelliteId) {
                updateSatelliteData(sat);
            }
        }
    });
    if (currentTime - lastDataUpdateTime >= dataUpdateInterval) {
        lastDataUpdateTime = currentTime;
    }
    requestAnimationFrame(updateSatellitePositions);
}

/**
 * Generates and applies new dummy data for the given satellite.
 */
function updateSatelliteData(sat) {
    const newAltitude = getRandomInt(540, 560);
    let newBattery = sat.data.battery + getRandomInt(-2, 1);
    newBattery = Math.max(0, Math.min(100, newBattery));
    const statuses = ['Active', 'Collecting', 'Idle'];
    const newStatus = statuses[getRandomInt(0, statuses.length - 1)];
    sat.data.altitude = newAltitude;
    sat.data.battery = newBattery;
    sat.data.status = newStatus;
    if (sat.id === selectedSatelliteId) {
        renderSelectedSatelliteData(sat);
    }
}

/**
 * Renders the data of the currently selected satellite into the right panel.
 */
function renderSelectedSatelliteData(sat) {
    const { lat, lng } = sat.marker.getLatLng();
    document.getElementById('data-name').textContent = sat.name;
    document.getElementById('data-altitude').textContent = sat.data.altitude.toFixed(0);
    document.getElementById('data-coords-lat').textContent = `Lat: ${lat}`;
    document.getElementById('data-coords-lng').textContent = `Lng: ${lng}`;
    document.getElementById('data-status-text').textContent = sat.data.status;
    document.getElementById('data-battery-text').textContent = `${sat.data.battery}%`;
    const batteryBar = document.getElementById('data-battery');
    batteryBar.style.width = `${sat.data.battery}%`;
    if (sat.data.battery > 70) {
        batteryBar.className = 'h-4 bg-green-500 rounded-full transition-all duration-300';
    } else if (sat.data.battery > 30) {
        batteryBar.className = 'h-4 bg-yellow-500 rounded-full transition-all duration-300';
    } else {
        batteryBar.className = 'h-4 bg-red-500 rounded-full transition-all duration-300';
    }
    const statusDot = document.getElementById('data-status-dot');
    const statusText = document.getElementById('data-status-text');
    statusDot.classList.remove('status-active', 'status-collecting', 'status-idle', 'bg-red-500', 'bg-yellow-500', 'bg-green-500');
    statusText.classList.remove('text-red-400', 'text-yellow-400', 'text-green-400');
    switch(sat.data.status) {
        case 'Active':
            statusDot.classList.add('bg-green-500');
            statusText.classList.add('text-green-400');
            break;
        case 'Collecting':
            statusDot.classList.add('bg-yellow-500');
            statusText.classList.add('text-yellow-400');
            break;
        case 'Idle':
            statusDot.classList.add('bg-red-500');
            statusText.classList.add('text-red-400');
            break;
    }
}

/**
 * Handles satellite selection.
 */
function selectSatellite(id) {
    selectedSatelliteId = id;
    const sat = satellites.find(s => s.id === id);
    if (sat) {
        renderSelectedSatelliteData(sat);
        document.querySelectorAll('.satellite-nav-item').forEach(el => {
            el.classList.remove('bg-blue-600', 'text-white', 'font-bold');
            el.classList.add('text-gray-300', 'hover:text-blue-400');
        });
        const navElement = document.getElementById(`nav-${id}`);
        if (navElement) {
            navElement.classList.add('bg-blue-600', 'text-white', 'font-bold');
            navElement.classList.remove('text-gray-300', 'hover:text-blue-400');
        } else {
            console.error(`Navigation element nav-${id} not found. Ensure populateSatelliteNav ran first.`);
        }
        if (typeof map !== 'undefined' && map && sat.marker) {
            try { map.panTo(sat.marker.getLatLng()); } catch (e) { console.warn('map.panTo failed', e); }
        }
    }
}

/**
 * Populates the side menu with satellite links.
 */
function populateSatelliteNav() {
    const navContainer = document.getElementById('satellite-nav-container');
    navContainer.innerHTML = satellites.map(sat => `
        <div id="nav-${sat.id}" 
             onclick="selectSatellite('${sat.id}')"
             class="satellite-nav-item flex items-center p-2 cursor-pointer rounded-lg transition duration-200 
                    ${sat.id === selectedSatelliteId ? 'bg-blue-600 text-white font-bold' : 'text-gray-300 hover:text-blue-400'}">
            <svg class="w-6 h-6 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 21.65l6.3-3.64l-6.3-3.64l-6.3 3.64l6.3 3.64zM12 14.37v-4.5M12 10.87l6.3-3.64l-6.3-3.64l-6.3 3.64l6.3 3.64zM12 3.59v-0.5M12 19.33V20"></path></svg>
            <span class="hidden md:inline">${sat.name}</span>
        </div>
    `).join('');
}

// --- Modal Control Functions ---

/**
 * Shows a modal by its ID.
 */
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) { console.warn(`showModal: element with id ${modalId} not found`); return; }
    modal.classList.remove('hidden');
    modal.classList.add('flex', 'opacity-0');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        const inner = modal.querySelector('div');
        if (inner) {
            inner.classList.remove('scale-100');
            inner.classList.add('scale-105');
        }
    }, 10);
    try {
        window._lastFocusedElement = document.activeElement;
        const dialog = modal.querySelector('[role="dialog"]') || modal.querySelector('div');
        if (dialog) dialog.focus();
    } catch (e) { }
}

/**
 * Hides a modal by its ID.
 */
function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) { console.warn(`hideModal: element with id ${modalId} not found`); return; }
    modal.classList.add('opacity-0');
    const inner = modal.querySelector('div');
    if (inner) {
        inner.classList.remove('scale-105');
        inner.classList.add('scale-100');
    }
    setTimeout(() => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        try { if (window._lastFocusedElement) window._lastFocusedElement.focus(); } catch (e) {}
    }, 300);
}

/**
 * Execute a dummy command that affects the selected satellite
 */
function executeCommand() {
    const sat = satellites.find(s => s.id === selectedSatelliteId);
    const resultEl = document.getElementById('command-result');
    if (!sat) {
        if (resultEl) resultEl.textContent = 'No satellite selected.';
        return;
    }
    if (resultEl) resultEl.textContent = `Executing on ${sat.name} (${sat.id})...`;
    setTimeout(() => {
        sat.data.status = 'Collecting';
        sat.data.battery = Math.min(100, sat.data.battery + 2);
        if (sat.id === selectedSatelliteId) renderSelectedSatelliteData(sat);
        if (resultEl) resultEl.textContent = `Command applied to ${sat.name} (${sat.id}). Status: ${sat.data.status}`;
    }, 800);
}

/**
 * Keyboard navigation: left/right arrows change selected satellite, Escape closes any open modal
 */
document.addEventListener('keydown', (e) => {
    const activeModal = document.querySelector('.modal-backdrop:not(.hidden)');
    if (e.key === 'Escape') {
        if (activeModal) {
            hideModal(activeModal.id);
            e.preventDefault();
        }
    }
    if (activeModal) return;
    if (e.key === 'ArrowRight') { selectNextSatellite(); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { selectPreviousSatellite(); e.preventDefault(); }
});

function selectNextSatellite() {
    const idx = satellites.findIndex(s => s.id === selectedSatelliteId);
    if (idx === -1) return;
    const next = satellites[(idx + 1) % satellites.length];
    selectSatellite(next.id);
}

function selectPreviousSatellite() {
    const idx = satellites.findIndex(s => s.id === selectedSatelliteId);
    if (idx === -1) return;
    const prev = satellites[(idx - 1 + satellites.length) % satellites.length];
    selectSatellite(prev.id);
}


// --- Initialization on Load ---

window.onload = function() {
    populateSatelliteNav(); 
    initMap(); 
    requestAnimationFrame(updateSatellitePositions); 
    const reportGen = document.getElementById('report-generated');
    if (reportGen) reportGen.textContent = new Date().toLocaleString();
    const initialSat = satellites.find(s => s.id === selectedSatelliteId);
    if(initialSat) {
        const initialPos = calculateOrbitPosition(initialSat.phase);
        initialSat.marker.setLatLng([initialPos.lat, initialPos.lng]);
        selectSatellite(selectedSatelliteId);
        updateSatelliteData(initialSat); 
    }
};
