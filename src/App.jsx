import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
Bike,
Zap,
MapPin,
Navigation,
Phone,
MessageCircle,
Package,
Clock,
ShieldCheck,
Search,
ChevronRight,
ChevronLeft,
ExternalLink,
X,
CheckCircle2,
AlertCircle,
FileText,
Utensils,
Box,
Sparkles,
ArrowUpDown,
Home,
Bookmark,
ClipboardList,
Plus,
RotateCcw,
Star,
Wallet,
Banknote,
Trash2,
FastForward,
} from 'lucide-react';
// Bengaluru & surrounding corridor geofence
const BENGALURU_BOUNDS = {
minLat: 12.72,
maxLat: 13.22,
minLng: 77.38,
maxLng: 77.86,
};
const BENGALURU_CENTER = [12.9716, 77.5946];
function getGoogleMapsApiKey() {
if (typeof window !== 'undefined' && window.GOOGLE_MAPS_API_KEY) {
return String(window.GOOGLE_MAPS_API_KEY).trim();
}
try {
const key = import.meta?.env?.VITE_GOOGLE_MAPS_API_KEY;
return key ? String(key).trim() : '';
} catch {
return '';
}
}
let googleMapsScriptPromise = null;
function loadGoogleMapsPlaces(apiKey) {
if (!apiKey) return Promise.resolve(false);
if (window.google?.maps?.places?.AutocompleteSuggestion || window.google?.maps?.places?.AutocompleteService) {
return Promise.resolve(true);
}
if (googleMapsScriptPromise) return googleMapsScriptPromise;
googleMapsScriptPromise = new Promise((resolve) => {
const existing = document.getElementById('google-maps-places-sdk');
if (existing) {
existing.addEventListener('load', () => resolve(Boolean(window.google?.maps)));
existing.addEventListener('error', () => resolve(false));
return;
}
const script = document.createElement('script');
script.id = 'google-maps-places-sdk';
script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent( apiKey )}&libraries=places&v=weekly`;
script.async = true;
script.onload = () => resolve(Boolean(window.google?.maps));
script.onerror = () => resolve(false);
document.head.appendChild(script);
});
return googleMapsScriptPromise;
}
async function searchGoogleMapsPlaces(query, signal) {
const apiKey = getGoogleMapsApiKey();
if (!apiKey) return [];
const ready = await loadGoogleMapsPlaces(apiKey);
if (!ready || signal?.aborted) return [];
if (window.google?.maps?.places?.AutocompleteSuggestion?.fetchAutocompleteSuggestions) {
const resp = await window.google.maps.places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
input: query,
language: 'en',
});
const suggestions = resp?.suggestions || [];
const results = [];
for (const s of suggestions.slice(0, 8)) {
if (signal?.aborted) break;
const pred = s?.placePrediction;
if (!pred) continue;
const fullText = pred.text?.text || query;
const mainText = pred.structuredFormat?.mainText?.text || fullText;
const secondaryText = pred.structuredFormat?.secondaryText?.text || 'Google Maps';
let lat = BENGALURU_CENTER[0];
let lng = BENGALURU_CENTER[1];
let pin = '';
if (typeof pred.toPlace === 'function') {
try {
const place = pred.toPlace();
await place.fetchFields({ fields: ['location', 'postalCode', 'formattedAddress'] });
if (place.location) {
lat = Number(place.location.lat());
lng = Number(place.location.lng());
}
pin = place.postalCode || '';
} catch {
// Keep fallback coordinates if field fetch fails
}
}
results.push({
name: mainText,
zone: secondaryText,
pin: pin || 'GMAPS',
lat,
lng,
serviceable: isInsideBengaluru(lat, lng),
isGoogleMaps: true,
});
}
return results;
}
if (window.google?.maps?.places?.AutocompleteService) {
const service = new window.google.maps.places.AutocompleteService();
const predictions = await new Promise((resolve) => {
service.getPlacePredictions({ input: query }, (preds, status) => {
if (status === window.google.maps.places.PlacesServiceStatus.OK && Array.isArray(preds)) {
resolve(preds.slice(0, 7));
} else {
resolve([]);
}
});
});
const geocoder = window.google?.maps?.Geocoder ? new window.google.maps.Geocoder() : null;
const mapped = await Promise.all(
predictions.map(async (p) => {
let lat = BENGALURU_CENTER[0];
let lng = BENGALURU_CENTER[1];
if (geocoder && p.place_id) {
try {
const geo = await new Promise((resolve) => {
geocoder.geocode({ placeId: p.place_id }, (res, status) => {
resolve(status === 'OK' && res?.[0] ? res[0] : null);
});
});
if (geo?.geometry?.location) {
lat = Number(geo.geometry.location.lat());
lng = Number(geo.geometry.location.lng());
}
} catch {
// Ignore geocode error
}
}
return {
name: p.structured_formatting?.main_text || p.description || query,
zone: p.structured_formatting?.secondary_text || 'Google Maps',
pin: 'GMAPS',
lat,
lng,
serviceable: isInsideBengaluru(lat, lng),
isGoogleMaps: true,
};
})
);
return mapped;
}
return [];
}
const BENGALURU_LOCALITIES = [
{ name: 'Bangalore GPO / MG Road', zone: 'Central', pin: '560001', lat: 12.9756, lng: 77.6066, serviceable: true },
{ name: 'Brigade Road', zone: 'Central', pin: '560001', lat: 12.9716, lng: 77.6078, serviceable: true },
{ name: 'Cubbon Road / Dr. Ambedkar Veedhi', zone: 'Central', pin: '560001', lat: 12.9794, lng: 77.5906, serviceable: true },
{ name: 'Avenue Road / Bangalore City', zone: 'Central', pin: '560002', lat: 12.9675, lng: 77.58, serviceable: true },
{ name: 'Basavaraja Market / Kalasipalya', zone: 'Central', pin: '560002', lat: 12.962, lng: 77.5776, serviceable: true },
{ name: 'Basavanagudi', zone: 'Central-South', pin: '560004', lat: 12.9437, lng: 77.5737, serviceable: true },
{ name: 'Frazer Town (Pulikeshi Nagar)', zone: 'Central-East', pin: '560005', lat: 12.9979, lng: 77.6226, serviceable: true },
{ name: 'Majestic / Gandhinagar', zone: 'Central', pin: '560009', lat: 12.9767, lng: 77.5713, serviceable: true },
{ name: 'Chamrajpet', zone: 'Central-West', pin: '560018', lat: 12.957, lng: 77.5637, serviceable: true },
{ name: 'Gavipuram Extension', zone: 'Central-South', pin: '560019', lat: 12.9465, lng: 77.5625, serviceable: true },
{ name: 'Richmond Town / Sub Foreign Post', zone: 'Central', pin: '560025', lat: 12.9647, lng: 77.601, serviceable: true },
{ name: 'Wilson Garden', zone: 'Central-South', pin: '560027', lat: 12.9488, lng: 77.5965, serviceable: true },
{ name: 'Dharmaram College', zone: 'Central-South', pin: '560029', lat: 12.9342, lng: 77.6044, serviceable: true },
{ name: 'Adugodi', zone: 'Central-South', pin: '560030', lat: 12.9422, lng: 77.6104, serviceable: true },
{ name: 'Austin Town', zone: 'Central-East', pin: '560047', lat: 12.9536, lng: 77.6176, serviceable: true },
{ name: 'Ashoknagar', zone: 'Central', pin: '560050', lat: 12.9745, lng: 77.6096, serviceable: true },
{ name: 'Vasanthanagar', zone: 'Central', pin: '560052', lat: 12.9896, lng: 77.588, serviceable: true },
{ name: 'Chickpet / Balepete', zone: 'Central', pin: '560053', lat: 12.9665, lng: 77.5754, serviceable: true },
{ name: 'Rajajinagar', zone: 'West', pin: '560010', lat: 12.9982, lng: 77.553, serviceable: true },
{ name: 'Bhashyam Circle', zone: 'West', pin: '560010', lat: 13.0055, lng: 77.5565, serviceable: true },
{ name: 'Seshadripuram', zone: 'West', pin: '560020', lat: 12.9889, lng: 77.5741, serviceable: true },
{ name: 'Srirampuram', zone: 'West', pin: '560021', lat: 12.9925, lng: 77.5632, serviceable: true },
{ name: 'Gayathrinagar', zone: 'West', pin: '560021', lat: 13.002, lng: 77.558, serviceable: true },
{ name: 'Yeshwanthpur', zone: 'North-West', pin: '560022', lat: 13.028, lng: 77.554, serviceable: true },
{ name: 'Goraguntepalya', zone: 'North-West', pin: '560022', lat: 13.0288, lng: 77.54, serviceable: true },
{ name: 'Magadi Road', zone: 'West', pin: '560023', lat: 12.976, lng: 77.5515, serviceable: true },
{ name: 'Bapujinagar', zone: 'West', pin: '560026', lat: 12.9615, lng: 77.5455, serviceable: true },
{ name: 'Deepanjalinagar', zone: 'West', pin: '560026', lat: 12.9525, lng: 77.539, serviceable: true },
{ name: 'Vijayanagar', zone: 'West', pin: '560040', lat: 12.9758, lng: 77.5345, serviceable: true },
{ name: 'Chandra Layout', zone: 'West', pin: '560040', lat: 12.9633, lng: 77.524, serviceable: true },
{ name: 'RPC Layout / Attiguppe', zone: 'West', pin: '560040', lat: 12.9539, lng: 77.5347, serviceable: true },
{ name: 'Bangalore Viswavidyalaya (Jnana Bharathi)', zone: 'West', pin: '560056', lat: 12.943, lng: 77.503, serviceable: true },
{ name: 'T. Dasarahalli', zone: 'North-West', pin: '560057', lat: 13.0439, lng: 77.5156, serviceable: true },
{ name: 'Jalahalli Cross', zone: 'North-West', pin: '560057', lat: 13.0468, lng: 77.5204, serviceable: true },
{ name: 'Peenya Industrial Area / Laggere', zone: 'North-West', pin: '560058', lat: 13.0285, lng: 77.5197, serviceable: true },
{ name: 'Nagarbhavi', zone: 'West', pin: '560072', lat: 12.9617, lng: 77.5122, serviceable: true },
{ name: 'Nagasandra / Bagalgunte', zone: 'North-West', pin: '560073', lat: 13.0485, lng: 77.5008, serviceable: true },
{ name: 'Basaveshwaranagar', zone: 'West', pin: '560079', lat: 12.9939, lng: 77.5396, serviceable: true },
{ name: 'Mahalakshmi Layout', zone: 'West', pin: '560086', lat: 13.0126, lng: 77.5435, serviceable: true },
{ name: 'Herohalli / Viswaneedam (Sunkadakatte)', zone: 'West', pin: '560091', lat: 12.989, lng: 77.495, serviceable: true },
{ name: 'Rajarajeshwarinagar', zone: 'West', pin: '560098', lat: 12.9279, lng: 77.5124, serviceable: true },
{ name: 'Malleshwaram', zone: 'North', pin: '560003', lat: 13.0031, lng: 77.5643, serviceable: true },
{ name: 'J.C. Nagar', zone: 'North', pin: '560006', lat: 13.0138, lng: 77.5876, serviceable: true },
{ name: 'Jalahalli', zone: 'North', pin: '560013', lat: 13.0503, lng: 77.5529, serviceable: true },
{ name: 'Jalahalli East', zone: 'North', pin: '560014', lat: 13.056, lng: 77.563, serviceable: true },
{ name: 'Jalahalli West', zone: 'North', pin: '560015', lat: 13.0625, lng: 77.5284, serviceable: true },
{ name: 'Hebbal / Anandnagar', zone: 'North', pin: '560024', lat: 13.0358, lng: 77.597, serviceable: true },
{ name: 'R.T. Nagar', zone: 'North', pin: '560032', lat: 13.0247, lng: 77.5963, serviceable: true },
{ name: 'Arabic College / Devarajeevanahalli', zone: 'North-East', pin: '560045', lat: 13.0262, lng: 77.6199, serviceable: true },
{ name: 'Benson Town', zone: 'North', pin: '560046', lat: 12.9985, lng: 77.6005, serviceable: true },
{ name: 'Mathikere', zone: 'North', pin: '560054', lat: 13.033, lng: 77.562, serviceable: true },
{ name: 'AF Station Yelahanka', zone: 'North', pin: '560063', lat: 13.135, lng: 77.608, serviceable: true },
{ name: 'Yelahanka / Attur', zone: 'North', pin: '560064', lat: 13.1007, lng: 77.5963, serviceable: true },
{ name: 'GKVK', zone: 'North', pin: '560065', lat: 13.0785, lng: 77.5785, serviceable: true },
{ name: 'Amruthahalli / Byatarayanapura', zone: 'North', pin: '560092', lat: 13.0641, lng: 77.601, serviceable: true },
{ name: 'Vidyaranyapura / Chikkabettahalli', zone: 'North', pin: '560097', lat: 13.076, lng: 77.558, serviceable: true },
{ name: 'Agram / Air Force Hospital', zone: 'East', pin: '560007', lat: 12.9579, lng: 77.6309, serviceable: true },
{ name: 'HAL II Stage', zone: 'East', pin: '560008', lat: 12.9673, lng: 77.639, serviceable: true },
{ name: 'Dooravaninagar', zone: 'East', pin: '560016', lat: 13.005, lng: 77.675, serviceable: true },
{ name: 'Vimanapura / Bangalore Airport', zone: 'East', pin: '560017', lat: 12.9562, lng: 77.6595, serviceable: true },
{ name: 'Maruthisevanagar', zone: 'East', pin: '560033', lat: 13.0065, lng: 77.624, serviceable: true },
{ name: 'Krishnarajapuram / Devasandra', zone: 'East', pin: '560036', lat: 13.001, lng: 77.696, serviceable: true },
{ name: 'Marathahalli / Doddanekkundi', zone: 'East', pin: '560037', lat: 12.9569, lng: 77.7011, serviceable: true },
{ name: 'Indiranagar', zone: 'East', pin: '560038', lat: 12.9784, lng: 77.6408, serviceable: true },
{ name: 'Banaswadi', zone: 'East', pin: '560043', lat: 13.014, lng: 77.651, serviceable: true },
{ name: 'Mahadevapura / Hoodi', zone: 'East', pin: '560048', lat: 12.99, lng: 77.713, serviceable: true },
{ name: 'Virgonagar / Bhattarahalli', zone: 'East', pin: '560049', lat: 13.021, lng: 77.717, serviceable: true },
{ name: 'Whitefield', zone: 'East', pin: '560066', lat: 12.9698, lng: 77.7499, serviceable: true },
{ name: 'Kadugodi / Devanagundi', zone: 'East', pin: '560067', lat: 12.996, lng: 77.761, serviceable: true },
{ name: 'Domlur', zone: 'East', pin: '560071', lat: 12.961, lng: 77.6387, serviceable: true },
{ name: 'New Tippasandra', zone: 'East', pin: '560075', lat: 12.9735, lng: 77.6535, serviceable: true },
{ name: 'Varthur', zone: 'East', pin: '560087', lat: 12.94, lng: 77.746, serviceable: true },
{ name: 'C.V. Raman Nagar', zone: 'East', pin: '560093', lat: 12.985, lng: 77.664, serviceable: true },
{ name: 'Bellandur / Panathur', zone: 'South-East', pin: '560103', lat: 12.925, lng: 77.676, serviceable: true },
{ name: 'Jayanagar 3rd Block', zone: 'South', pin: '560011', lat: 12.925, lng: 77.5938, serviceable: true },
{ name: 'Agara / Koramangala', zone: 'South-East', pin: '560034', lat: 12.9352, lng: 77.6245, serviceable: true },
{ name: 'Jayanagar H.O', zone: 'South', pin: '560041', lat: 12.93, lng: 77.583, serviceable: true },
{ name: 'Kengeri', zone: 'South-West', pin: '560060', lat: 12.9177, lng: 77.4833, serviceable: true },
{ name: 'Subramanyapura / Chikkalasandra', zone: 'South-West', pin: '560061', lat: 12.911, lng: 77.547, serviceable: true },
{ name: 'Doddakallasandra / Konanakunte', zone: 'South', pin: '560062', lat: 12.885, lng: 77.565, serviceable: true },
{ name: 'Bommanahalli', zone: 'South', pin: '560068', lat: 12.9, lng: 77.623, serviceable: true },
{ name: 'Jayanagar East', zone: 'South', pin: '560069', lat: 12.928, lng: 77.598, serviceable: true },
{ name: 'Banashankari II Stage', zone: 'South-West', pin: '560070', lat: 12.9255, lng: 77.5468, serviceable: true },
{ name: 'Bannerghatta Road / BTM Layout', zone: 'South', pin: '560076', lat: 12.9166, lng: 77.6101, serviceable: true },
{ name: 'J.P. Nagar', zone: 'South', pin: '560078', lat: 12.9063, lng: 77.5857, serviceable: true },
{ name: 'Bannerghatta', zone: 'South', pin: '560083', lat: 12.801, lng: 77.577, serviceable: false },
{ name: 'Banashankari III Stage / Girinagar', zone: 'South-West', pin: '560085', lat: 12.936, lng: 77.545, serviceable: true },
{ name: 'Electronic City', zone: 'South', pin: '560100', lat: 12.8452, lng: 77.6602, serviceable: true },
{ name: 'HSR Layout', zone: 'South-East', pin: '560102', lat: 12.9116, lng: 77.6474, serviceable: true },
{ name: 'Devarachikkana Halli', zone: 'South', pin: '560114', lat: 12.8824, lng: 77.619, serviceable: true },
{ name: 'Church Street', zone: 'Central', pin: '560001', lat: 12.9752, lng: 77.6054, serviceable: true },
{ name: 'Nelamangala Town', zone: 'Outer-North-West', pin: '562123', lat: 13.0998, lng: 77.3935, serviceable: false },
{ name: 'Anekal', zone: 'Outer-South', pin: '562106', lat: 12.71, lng: 77.696, serviceable: false },
{ name: 'Attibele / Bidaraguppe', zone: 'Outer-South', pin: '562107', lat: 12.778, lng: 77.772, serviceable: false },
{ name: 'Dommasandra', zone: 'Outer-East', pin: '562125', lat: 12.878, lng: 77.768, serviceable: false },
{ name: 'Bagalur / Doddagubbi', zone: 'Outer-North', pin: '562149', lat: 13.133, lng: 77.668, serviceable: false },
{ name: 'Bettahalsur / Chikkajala / Doddajala', zone: 'Outer-North', pin: '562157', lat: 13.175, lng: 77.624, serviceable: false },
];
const PARCEL_TYPES = [
{ id: 'Documents', label: 'Documents', icon: FileText },
{ id: 'Food', label: 'Food', icon: Utensils },
{ id: 'Box', label: 'Box', icon: Box },
{ id: 'Fragile', label: 'Fragile', icon: Sparkles },
];
const getLocalityByName = (name) =>
BENGALURU_LOCALITIES.find((l) => l.name === name) || BENGALURU_LOCALITIES[0];
const INITIAL_SAVED = [
{
id: 'sav-1',
label: 'Home',
locality: getLocalityByName('Vijayanagar'),
note: 'Near Vijayanagar Metro Station',
},
{
id: 'sav-2',
label: 'Warehouse',
locality: getLocalityByName('Peenya Industrial Area / Laggere'),
note: 'Gate 2, 2nd Phase',
},
{
id: 'sav-3',
label: 'Shop',
locality: getLocalityByName('T. Dasarahalli'),
note: 'Tumkur Road Main',
},
];
const INITIAL_ORDERS = [
{
id: 'SB-48210',
pickup: getLocalityByName('Vijayanagar'),
drop: getLocalityByName('Rajajinagar'),
vehicleType: 'ev',
parcelType: 'Documents',
receiverName: 'Anil Kumar',
receiverPhone: '+919845099887',
paymentMethod: 'UPI',
distanceKm: 4.1,
totalFare: 49,
status: 'delivered',
dateLabel: 'Yesterday, 4:15 PM',
pickupOtp: '4821',
dropOtp: '9134',
partner: {
name: 'Karthik Gowda',
rating: '4.9',
bike: 'KA-02-JK-4412',
phone: '+919845011221',
model: 'Ather 450X EV',
},
},
];
const DEFAULT_PARTNER = {
name: 'Karthik Gowda',
rating: '4.9',
bike: 'KA-02-JK-4412',
phone: '+919845011221',
model: 'Honda Activa 6G',
};
function isInsideBengaluru(lat, lng) {
return (
lat >= BENGALURU_BOUNDS.minLat &&
lat <= BENGALURU_BOUNDS.maxLat &&
lng >= BENGALURU_BOUNDS.minLng &&
lng <= BENGALURU_BOUNDS.maxLng
);
}
function haversineKm(lat1, lng1, lat2, lng2) {
const R = 6371;
const toRad = (d) => (d * Math.PI) / 180;
const dLat = toRad(lat2 - lat1);
const dLng = toRad(lng2 - lng1);
const a =
Math.sin(dLat / 2) ** 2 +
Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function findNearestLocality(lat, lng) {
let best = BENGALURU_LOCALITIES[0];
let bestDist = Infinity;
for (const loc of BENGALURU_LOCALITIES) {
const d = haversineKm(lat, lng, loc.lat, loc.lng);
if (d < bestDist) {
bestDist = d;
best = loc;
}
}
return {
...best,
name: bestDist < 1.8 ? best.name : `Near ${best.name}`,
lat: Number(lat.toFixed(5)),
lng: Number(lng.toFixed(5)),
};
}
function calculateFareDetails(pickup, drop, vehicleType = 'standard') {
if (!pickup || !drop) {
return { distanceKm: 0, baseFare: 35, distanceFare: 0, evDiscount: 0, totalFare: 35, etaMins: 10 };
}
const straightKm = haversineKm(pickup.lat, pickup.lng, drop.lat, drop.lng);
const distanceKm = Math.max(0.8, Number((straightKm * 1.28).toFixed(1)));
const baseFare = 35;
const extraKm = Math.max(0, distanceKm - 2);
const perKm = vehicleType === 'ev' ? 8 : 10;
const distanceFare = Math.round(extraKm * perKm);
const evDiscount = vehicleType === 'ev' ? 5 : 0;
const totalFare = Math.max(29, baseFare + distanceFare - evDiscount);
const etaMins = Math.max(12, Math.round(distanceKm * 3.5 + 7));
return { distanceKm, baseFare, distanceFare, evDiscount, totalFare, etaMins };
}
function generateOtp() {
return String(Math.floor(1000 + Math.random() * 9000));
}
function toSvgPoint(lat, lng, width = 500, height = 340) {
const x = ((lng - BENGALURU_BOUNDS.minLng) / (BENGALURU_BOUNDS.maxLng - BENGALURU_BOUNDS.minLng)) * width;
const y = ((BENGALURU_BOUNDS.maxLat - lat) / (BENGALURU_BOUNDS.maxLat - BENGALURU_BOUNDS.minLat)) * height;
return { x, y };
}
function BengaluruMap({ pickup, drop, bikePos, selectionMode, onSelectPoint, interactive = true }) {
const containerRef = useRef(null);
const mapRef = useRef(null);
const layersRef = useRef({ pickup: null, drop: null, line: null, bike: null });
const [mapMode, setMapMode] = useState('leaflet');
const [leafletReady, setLeafletReady] = useState(Boolean(window.L));
useEffect(() => {
if (window.L) {
setLeafletReady(true);
return;
}
if (!document.getElementById('leaflet-css-cdn')) {
const link = document.createElement('link');
link.id = 'leaflet-css-cdn';
link.rel = 'stylesheet';
link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
document.head.appendChild(link);
}
let script = document.getElementById('leaflet-js-cdn');
if (!script) {
script = document.createElement('script');
script.id = 'leaflet-js-cdn';
script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
script.async = true;
script.onload = () => setLeafletReady(true);
script.onerror = () => setMapMode('svg');
document.body.appendChild(script);
}
const timer = setTimeout(() => {
if (!window.L) setMapMode('svg');
}, 4500);
return () => clearTimeout(timer);
}, []);
useEffect(() => {
if (mapMode !== 'leaflet' || !leafletReady || !window.L || !containerRef.current || mapRef.current) return;
const L = window.L;
const bounds = L.latLngBounds(
L.latLng(BENGALURU_BOUNDS.minLat, BENGALURU_BOUNDS.minLng),
L.latLng(BENGALURU_BOUNDS.maxLat, BENGALURU_BOUNDS.maxLng)
);
const map = L.map(containerRef.current, {
center: BENGALURU_CENTER,
zoom: 11,
minZoom: 10,
maxZoom: 17,
maxBounds: bounds,
maxBoundsViscosity: 0.9,
zoomControl: false,
});
const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
attribution: '© OSM',
maxZoom: 18,
});
let errors = 0;
tiles.on('tileerror', () => {
errors += 1;
if (errors >= 4) setMapMode('svg');
});
tiles.addTo(map);
mapRef.current = map;
return () => {
map.remove();
mapRef.current = null;
layersRef.current = { pickup: null, drop: null, line: null, bike: null };
};
}, [mapMode, leafletReady]);
useEffect(() => {
const map = mapRef.current;
if (!map || !interactive) return;
const handleClick = (e) => {
if (isInsideBengaluru(e.latlng.lat, e.latlng.lng)) {
onSelectPoint(e.latlng.lat, e.latlng.lng);
}
};
map.on('click', handleClick);
return () => map.off('click', handleClick);
}, [interactive, onSelectPoint]);
useEffect(() => {
const map = mapRef.current;
const L = window.L;
if (!map || !L || mapMode !== 'leaflet') return;
Object.values(layersRef.current).forEach((layer) => layer && map.removeLayer(layer));
layersRef.current = { pickup: null, drop: null, line: null, bike: null };
const pinIcon = (bg, letter) =>
L.divIcon({
className: '',
html: `<div style="width:26px;height:26px;border-radius:9999px;background:${bg};color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 4px 12px rgba(15,23,42,0.28);">${letter}</div>`,
iconSize: [26, 26],
iconAnchor: [13, 13],
});
if (pickup) {
layersRef.current.pickup = L.marker([pickup.lat, pickup.lng], {
icon: pinIcon('#16A34A', 'P'),
}).addTo(map);
}
if (drop) {
layersRef.current.drop = L.marker([drop.lat, drop.lng], {
icon: pinIcon('#DC2626', 'D'),
}).addTo(map);
}
if (pickup && drop) {
layersRef.current.line = L.polyline(
[
[pickup.lat, pickup.lng],
[drop.lat, drop.lng],
],
{ color: '#2563EB', weight: 4, dashArray: '8 8', opacity: 0.9 }
).addTo(map);
const group = L.latLngBounds([
[pickup.lat, pickup.lng],
[drop.lat, drop.lng],
]);
if (bikePos) group.extend([bikePos.lat, bikePos.lng]);
map.fitBounds(group.pad(0.28), { animate: true, duration: 0.35 });
}
if (bikePos) {
layersRef.current.bike = L.marker([bikePos.lat, bikePos.lng], {
icon: L.divIcon({
className: '',
html: `<div style="width:34px;height:34px;border-radius:9999px;background:#2563EB;color:#fff;font-size:16px;display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 6px 16px rgba(37,99,235,0.45);">🛵</div>`,
iconSize: [34, 34],
iconAnchor: [17, 17],
}),
}).addTo(map);
}
}, [pickup, drop, bikePos, mapMode, leafletReady]);
const handleSvgClick = (e) => {
if (!interactive) return;
const rect = e.currentTarget.getBoundingClientRect();
const xPct = (e.clientX - rect.left) / rect.width;
const yPct = (e.clientY - rect.top) / rect.height;
const lng = BENGALURU_BOUNDS.minLng + xPct * (BENGALURU_BOUNDS.maxLng - BENGALURU_BOUNDS.minLng);
const lat = BENGALURU_BOUNDS.maxLat - yPct * (BENGALURU_BOUNDS.maxLat - BENGALURU_BOUNDS.minLat);
if (isInsideBengaluru(lat, lng)) onSelectPoint(lat, lng);
};
return (
<div className="relative h-full w-full overflow-hidden bg-slate-100">
<div className="absolute right-3 top-3 z-[400] flex rounded-full border border-slate-200 bg-white/95 p-0.5 shadow-sm backdrop-blur">
<button
type="button"
onClick={() => {
if (window.L) setMapMode('leaflet');
}}
className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${ mapMode === 'leaflet' ? 'bg-[#1D4ED8] text-white' : 'text-slate-600' }`}
>
Map
</button>
<button
type="button"
onClick={() => setMapMode('svg')}
className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${ mapMode === 'svg' ? 'bg-[#1D4ED8] text-white' : 'text-slate-600' }`}
>
Grid
</button>
</div>
{mapMode === 'leaflet' ? (
<div ref={containerRef} className="h-full w-full z-0" />
) : (
<svg
viewBox="0 0 500 340"
onClick={handleSvgClick}
className="h-full w-full cursor-crosshair bg-gradient-to-br from-blue-50/70 via-slate-50 to-emerald-50/60"
>
<ellipse cx="250" cy="170" rx="185" ry="125" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="5 5" />
<ellipse cx="250" cy="170" rx="105" ry="70" fill="none" stroke="#e2e8f0" strokeWidth="1.5" />
{['Vijayanagar', 'T. Dasarahalli', 'Peenya Industrial Area', 'Indiranagar', 'Koramangala', 'Whitefield'].map((name) => {
const loc = BENGALURU_LOCALITIES.find((l) => l.name === name);
if (!loc) return null;
const p = toSvgPoint(loc.lat, loc.lng);
return (
<g key={name}>
<circle cx={p.x} cy={p.y} r="3" fill="#94a3b8" />
<text x={p.x + 5} y={p.y + 3} fontSize="9" fill="#475569" fontWeight="600">
{name === 'Peenya Industrial Area' ? 'Peenya' : name}
</text>
</g>
);
})}
{pickup && drop && (() => {
const p1 = toSvgPoint(pickup.lat, pickup.lng);
const p2 = toSvgPoint(drop.lat, drop.lng);
return (
<line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#2563EB" strokeWidth="3.5" strokeDasharray="6 6" />
);
})()}
{pickup && (() => {
const p = toSvgPoint(pickup.lat, pickup.lng);
return (
<g transform={`translate(${p.x}, ${p.y})`}>
<circle r="11" fill="#16A34A" stroke="#fff" strokeWidth="3" />
<text y="3.5" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="800">P</text>
</g>
);
})()}
{drop && (() => {
const p = toSvgPoint(drop.lat, drop.lng);
return (
<g transform={`translate(${p.x}, ${p.y})`}>
<circle r="11" fill="#DC2626" stroke="#fff" strokeWidth="3" />
<text y="3.5" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="800">D</text>
</g>
);
})()}
{bikePos && (() => {
const p = toSvgPoint(bikePos.lat, bikePos.lng);
return (
<g transform={`translate(${p.x}, ${p.y})`}>
<circle r="14" fill="#2563EB" stroke="#fff" strokeWidth="3" />
<text y="4" textAnchor="middle" fontSize="12">🛵</text>
</g>
);
})()}
</svg>
)}
{interactive && (
<div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-full bg-slate-900/80 px-3 py-1 text-[10px] font-semibold text-white backdrop-blur">
Tap map to set{' '}
<span className={selectionMode === 'pickup' ? 'text-emerald-400' : 'text-red-400'}>
{selectionMode === 'pickup' ? 'Pickup' : 'Drop'}
</span>
</div>
)}
</div>
);
}
function LocationInput({ value, onSelect, placeholder, onFocus, autoFocus = false }) {
const [query, setQuery] = useState(value?.name || '');
const [zoneFilter, setZoneFilter] = useState('All');
const [open, setOpen] = useState(false);
const [liveResults, setLiveResults] = useState([]);
const [loadingLive, setLoadingLive] = useState(false);
const hasGoogleKey = Boolean(getGoogleMapsApiKey());
useEffect(() => {
setQuery(value?.name || '');
}, [value]);
const zones = useMemo(
() => ['All', ...Array.from(new Set(BENGALURU_LOCALITIES.map((l) => l.zone)))],
[]
);
const matches = useMemo(() => {
const q = query.trim().toLowerCase();
return BENGALURU_LOCALITIES.filter((l) => {
const zoneOk = zoneFilter === 'All' || l.zone === zoneFilter;
if (!zoneOk) return false;
if (!q) return true;
return (
l.name.toLowerCase().includes(q) ||
l.zone.toLowerCase().includes(q) ||
l.pin.includes(q)
);
});
}, [query, zoneFilter]);
useEffect(() => {
const q = query.trim();
if (!open || q.length < 2) {
setLiveResults([]);
return;
}
const controller = new AbortController();
const timer = setTimeout(async () => {
try {
setLoadingLive(true);
const gmapsResults = await searchGoogleMapsPlaces(q, controller.signal);
if (gmapsResults.length > 0) {
setLiveResults(gmapsResults);
return;
}
const viewbox = `${BENGALURU_BOUNDS.minLng},${BENGALURU_BOUNDS.maxLat},${BENGALURU_BOUNDS.maxLng},${BENGALURU_BOUNDS.minLat}`;
const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&bounded=1&viewbox=${encodeURIComponent( viewbox )}&limit=8&q=${encodeURIComponent(`${q}, Bengaluru`)}`;
const res = await fetch(nomUrl, {
signal: controller.signal,
headers: { Accept: 'application/json' },
});
let parsed = [];
if (res.ok) {
const data = await res.json();
parsed = (Array.isArray(data) ? data : [])
.map((item) => {
const lat = Number(item.lat);
const lng = Number(item.lon);
if (!Number.isFinite(lat) || !Number.isFinite(lng) || !isInsideBengaluru(lat, lng)) {
return null;
}
const addr = item.address || {};
const shortName =
item.display_name?.split(',').slice(0, 3).join(',').trim() || q;
return {
name: shortName,
zone: addr.suburb || addr.neighbourhood || addr.road || 'Bengaluru Street',
pin: addr.postcode || '560000',
lat,
lng,
serviceable: true,
isLive: true,
};
})
.filter(Boolean);
}
if (parsed.length === 0) {
const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent( `${q} Bengaluru` )}&lat=12.9716&lon=77.5946&limit=8`;
const pRes = await fetch(photonUrl, { signal: controller.signal });
if (pRes.ok) {
const pData = await pRes.json();
parsed = (pData?.features || [])
.map((f) => {
const coords = f?.geometry?.coordinates || [];
const lng = Number(coords[0]);
const lat = Number(coords[1]);
if (!Number.isFinite(lat) || !Number.isFinite(lng) || !isInsideBengaluru(lat, lng)) {
return null;
}
const props = f.properties || {};
const title = [props.name, props.street, props.district || props.city]
.filter(Boolean)
.join(', ');
return {
name: title || q,
zone: props.district || props.locality || 'Bengaluru Cross/Main',
pin: props.postcode || '560000',
lat,
lng,
serviceable: true,
isLive: true,
};
})
.filter(Boolean);
}
}
setLiveResults(parsed);
} catch {
// Ignore aborted or network errors
} finally {
setLoadingLive(false);
}
}, 300);
return () => {
clearTimeout(timer);
controller.abort();
};
}, [query, open]);
return (
<div className="relative flex-1">
<input
type="text"
value={query}
autoFocus={autoFocus}
onFocus={() => {
setOpen(true);
onFocus?.();
}}
onBlur={() => setTimeout(() => setOpen(false), 200)}
onChange={(e) => {
setQuery(e.target.value);
setOpen(true);
}}
placeholder={placeholder}
className="w-full rounded-xl bg-slate-50 py-2.5 pl-3 pr-8 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
/>
{query && (
<button
type="button"
onMouseDown={(e) => {
e.preventDefault();
setQuery('');
setLiveResults([]);
setOpen(true);
}}
className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
aria-label="Clear location"
>
<X className="h-3.5 w-3.5" />
</button>
)}
{open && (
<div
onMouseDown={(e) => e.preventDefault()}
className="absolute left-0 right-0 top-[calc(100%+6px)] z-[600] max-h-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
>
<div className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-slate-100 bg-slate-50/95 px-2.5 py-2 backdrop-blur">
{zones.slice(0, 7).map((z) => (
<button
key={z}
type="button"
onClick={() => setZoneFilter(z)}
className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${ zoneFilter === z ? 'bg-[#1D4ED8] text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200' }`}
>
{z}
</button>
))}
</div>
{query.trim().length < 2 && (
<div className="flex flex-wrap gap-1.5 border-b border-slate-100 px-3 py-2">
{['1st Cross Attiguppe', '2nd Main Vijayanagar', 'Church Street', '100 Feet Road Indiranagar'].map(
(sample) => (
<button
key={sample}
type="button"
onClick={() => setQuery(sample)}
className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-[#1D4ED8] hover:bg-blue-100"
>
{sample}
</button>
)
)}
</div>
)}
{matches.length === 0 && liveResults.length === 0 && !loadingLive ? (
<div className="px-4 py-3 text-xs text-slate-500">
No matching Bengaluru area or PIN. Try 560040, 560057, 1st Cross Attiguppe, or Church Street.
</div>
) : (
<>
{liveResults.map((loc, idx) => (
<button
key={`live-${loc.lat}-${loc.lng}-${idx}`}
type="button"
onClick={() => {
onSelect(loc);
setQuery(loc.name);
setOpen(false);
}}
className="flex w-full items-center justify-between gap-2 border-b border-slate-100 bg-blue-50/40 px-3.5 py-2.5 text-left text-xs hover:bg-blue-50"
>
<div className="min-w-0">
<div className="truncate font-bold text-slate-900">{loc.name}</div>
<div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-[#1D4ED8]">
<span>
{loc.isGoogleMaps ? 'Google Maps Place' : 'Street / Cross / Main'} · {loc.zone}
</span>
{!loc.serviceable && (
<span className="rounded-full bg-amber-100 px-1.5 py-0.5 font-bold text-[#B45309]">
Outside Bengaluru bike zone
</span>
)}
</div>
</div>
<span className="shrink-0 rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8]">
{loc.pin}
</span>
</button>
))}
{loadingLive && (
<div className="border-b border-slate-100 px-3.5 py-2 text-[11px] font-semibold text-[#1D4ED8]">
{hasGoogleKey
? 'Searching Google Maps worldwide...'
: 'Searching Bengaluru areas, mains & crosses...'}
</div>
)}
{matches.map((loc) => (
<button
key={`${loc.name}-${loc.pin}`}
type="button"
onClick={() => {
onSelect(loc);
setQuery(loc.name);
setOpen(false);
}}
className="flex w-full items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5 text-left text-xs last:border-0 hover:bg-blue-50"
>
<div className="min-w-0">
<div className="truncate font-bold text-slate-900">{loc.name}</div>
<div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
<span>{loc.zone} Bengaluru</span>
{loc.serviceable === false && (
<span className="rounded-full bg-amber-100 px-1.5 py-0.5 font-bold text-[#B45309]">
Outer corridor — verify bike serviceability
</span>
)}
</div>
</div>
<span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
{loc.pin}
</span>
</button>
))}
</>
)}
</div>
)}
</div>
);
}
export default function App() {
const [navTab, setNavTab] = useState('home');
const [step, setStep] = useState(1);
const [selectionMode, setSelectionMode] = useState('pickup');
const [pickup, setPickup] = useState(BENGALURU_LOCALITIES.find((l) => l.name === 'Vijayanagar'));
const [drop, setDrop] = useState(BENGALURU_LOCALITIES.find((l) => l.name === 'T. Dasarahalli'));
const [vehicleType, setVehicleType] = useState('standard');
const [parcelType, setParcelType] = useState('Documents');
const [receiverName, setReceiverName] = useState('');
const [receiverPhone, setReceiverPhone] = useState('');
const [paymentMethod, setPaymentMethod] = useState('UPI');
const [formError, setFormError] = useState('');
const [orders, setOrders] = useState(INITIAL_ORDERS);
const [activeOrder, setActiveOrder] = useState(null);
const [savedPlaces, setSavedPlaces] = useState(INITIAL_SAVED);
const [newLabel, setNewLabel] = useState('');
const [newLocality, setNewLocality] = useState(BENGALURU_LOCALITIES[0]);
const [newNote, setNewNote] = useState('');
const [promoCode, setPromoCode] = useState('');
const [appliedPromo, setAppliedPromo] = useState(null);
const [promoMsg, setPromoMsg] = useState('');
const [walletBalance, setWalletBalance] = useState(250);
const [userProfile, setUserProfile] = useState({
name: 'Rohan Shetty',
phone: '+91 98450 77889',
gstin: '29AABCS1429B1Z5',
});
const standardQuote = useMemo(() => calculateFareDetails(pickup, drop, 'standard'), [pickup, drop]);
const evQuote = useMemo(() => calculateFareDetails(pickup, drop, 'ev'), [pickup, drop]);
const rawCurrentQuote = vehicleType === 'ev' ? evQuote : standardQuote;
const promoApplies = Boolean(appliedPromo) && (!appliedPromo.evOnly || vehicleType === 'ev');
const discountAmount = promoApplies
? Math.max(0, Math.min(appliedPromo.discount, rawCurrentQuote.totalFare - 20))
: 0;
const currentQuote = useMemo(
() => ({
...rawCurrentQuote,
discountAmount,
totalFare: Math.max(20, rawCurrentQuote.totalFare - discountAmount),
}),
[rawCurrentQuote, discountAmount]
);
useEffect(() => {
if (!activeOrder) return;
setOrders((list) => list.map((o) => (o.id === activeOrder.id ? activeOrder : o)));
}, [activeOrder]);
useEffect(() => {
if (!activeOrder || activeOrder.status !== 'searching') return;
const t = setTimeout(() => {
setActiveOrder((prev) => {
if (!prev || prev.status !== 'searching') return prev;
const updated = {
...prev,
status: 'arriving',
partner: DEFAULT_PARTNER,
progress: 0.15,
bikePos: { lat: prev.pickup.lat + 0.01, lng: prev.pickup.lng - 0.008 },
headingText: `Heading towards ${prev.pickup.name}`,
};
setOrders((list) => list.map((o) => (o.id === updated.id ? updated : o)));
return updated;
});
}, 2800);
return () => clearTimeout(t);
}, [activeOrder]);
useEffect(() => {
if (!activeOrder || !['arriving', 'in_transit'].includes(activeOrder.status)) return;
const interval = setInterval(() => {
setActiveOrder((prev) => {
if (!prev) return prev;
if (prev.status === 'arriving') {
const next = Math.min(1, (prev.progress || 0) + 0.18);
const startLat = prev.pickup.lat + 0.01;
const startLng = prev.pickup.lng - 0.008;
const lat = startLat + (prev.pickup.lat - startLat) * next;
const lng = startLng + (prev.pickup.lng - startLng) * next;
if (next >= 1) {
return {
...prev,
status: 'in_transit',
progress: 0.1,
bikePos: { lat: prev.pickup.lat, lng: prev.pickup.lng },
headingText: `On the way to ${prev.drop.name}`,
};
}
return { ...prev, progress: next, bikePos: { lat, lng } };
}
if (prev.status === 'in_transit') {
const next = Math.min(1, (prev.progress || 0) + 0.12);
const lat = prev.pickup.lat + (prev.drop.lat - prev.pickup.lat) * next;
const lng = prev.pickup.lng + (prev.drop.lng - prev.pickup.lng) * next;
if (next >= 1) {
const done = {
...prev,
status: 'delivered',
progress: 1,
bikePos: { lat: prev.drop.lat, lng: prev.drop.lng },
headingText: `Delivered at ${prev.drop.name}`,
};
setOrders((list) => list.map((o) => (o.id === done.id ? done : o)));
return done;
}
return { ...prev, progress: next, bikePos: { lat, lng } };
}
return prev;
});
}, 1600);
return () => clearInterval(interval);
}, [activeOrder?.status, activeOrder?.id]);
const handleMapSelect = (lat, lng) => {
const loc = findNearestLocality(lat, lng);
if (selectionMode === 'pickup') {
setPickup(loc);
setSelectionMode('drop');
} else {
setDrop(loc);
}
};
const handleSwap = () => {
setPickup(drop);
setDrop(pickup);
};
const handleContinueToFare = () => {
setFormError('');
if (!pickup || !drop) {
setFormError('Please select both Pickup and Drop locations.');
return;
}
if (pickup.name === drop.name) {
setFormError('Pickup and Drop locations must be different.');
return;
}
setStep(2);
};
const handleBookBike = () => {
setFormError('');
if (!pickup || !drop) {
setFormError('Please select both Pickup and Drop locations.');
return;
}
if (pickup.name === drop.name) {
setFormError('Pickup and Drop locations must be different.');
return;
}
if (!receiverName.trim()) {
setFormError('Enter receiver name.');
return;
}
if (receiverPhone.replace(/\D/g, '').length < 10) {
setFormError('Enter a valid 10-digit receiver mobile number.');
return;
}
if (paymentMethod === 'Wallet') {
if (walletBalance < currentQuote.totalFare) {
setFormError(`Insufficient Wallet balance (₹${walletBalance}). Switch to UPI or Cash.`);
return;
}
setWalletBalance((w) => w - currentQuote.totalFare);
}
const order = {
id: `SB-${Math.floor(10000 + Math.random() * 89999)}`,
pickup,
drop,
vehicleType,
parcelType,
receiverName: receiverName.trim(),
receiverPhone: receiverPhone.trim(),
paymentMethod,
promoCode: appliedPromo?.code || null,
discountAmount,
distanceKm: currentQuote.distanceKm,
totalFare: currentQuote.totalFare,
etaMins: currentQuote.etaMins,
status: 'searching',
progress: 0,
bikePos: null,
partner: null,
headingText: 'Finding nearest 2-wheeler partner...',
pickupOtp: generateOtp(),
dropOtp: generateOtp(),
dateLabel: 'Just now',
};
setOrders((prev) => [order, ...prev]);
setActiveOrder(order);
setAppliedPromo(null);
setPromoCode('');
setPromoMsg('');
setStep(3);
};
const applyPromoCode = () => {
const code = promoCode.trim().toUpperCase();
if (!code) return;
if (code === 'BLR20' || code === 'PORTER20' || code === 'FIRST20') {
setAppliedPromo({ code, discount: 20 });
setPromoMsg(`₹20 off applied with ${code}`);
} else if (code === 'EV15') {
setAppliedPromo({ code, discount: 15, evOnly: true });
if (vehicleType !== 'ev') setVehicleType('ev');
setPromoMsg('₹15 EV ride discount applied (EV Bike Saver)');
} else {
setAppliedPromo(null);
setPromoMsg('Try BLR20 or EV15');
}
};
const advanceDemoStatus = () => {
if (!activeOrder) return;
setActiveOrder((prev) => {
if (!prev) return prev;
let updated = prev;
if (prev.status === 'searching') {
updated = {
...prev,
status: 'arriving',
partner: DEFAULT_PARTNER,
progress: 0.4,
bikePos: { lat: prev.pickup.lat + 0.006, lng: prev.pickup.lng - 0.005 },
headingText: `Arriving at ${prev.pickup.name}`,
};
} else if (prev.status === 'arriving') {
updated = {
...prev,
status: 'in_transit',
progress: 0.35,
bikePos: {
lat: prev.pickup.lat + (prev.drop.lat - prev.pickup.lat) * 0.35,
lng: prev.pickup.lng + (prev.drop.lng - prev.pickup.lng) * 0.35,
},
headingText: `Delivering to ${prev.drop.name}`,
};
} else if (prev.status === 'in_transit') {
updated = {
...prev,
status: 'delivered',
progress: 1,
bikePos: { lat: prev.drop.lat, lng: prev.drop.lng },
headingText: `Delivered at ${prev.drop.name}`,
};
}
setOrders((list) => list.map((o) => (o.id === updated.id ? updated : o)));
return updated;
});
};
const handleCancelOrder = () => {
if (!activeOrder) return;
if (activeOrder.paymentMethod === 'Wallet') {
setWalletBalance((w) => w + activeOrder.totalFare);
}
setOrders((list) => list.map((o) => (o.id === activeOrder.id ? { ...o, status: 'cancelled' } : o)));
setActiveOrder(null);
setStep(1);
};
const handleRebook = (order) => {
setPickup(order.pickup);
setDrop(order.drop);
setVehicleType(order.vehicleType || 'standard');
setParcelType(order.parcelType || 'Documents');
setReceiverName(order.receiverName || '');
setReceiverPhone(order.receiverPhone || '');
setNavTab('home');
setStep(2);
};
const handleAddSaved = (e) => {
e.preventDefault();
if (!newLabel.trim()) return;
setSavedPlaces((prev) => [
{
id: `sav-${Date.now()}`,
label: newLabel.trim(),
locality: newLocality,
note: newNote.trim() || `${newLocality.zone} Bengaluru`,
},
...prev,
]);
setNewLabel('');
setNewNote('');
};
const timelineSteps = [
{ key: 'searching', label: 'Finding Partner' },
{ key: 'arriving', label: 'Arriving at Pickup' },
{ key: 'in_transit', label: 'In Transit' },
{ key: 'delivered', label: 'Delivered' },
];
const activeStepIdx = activeOrder
? timelineSteps.findIndex((s) => s.key === activeOrder.status)
: 0;
return (
<div className="min-h-screen bg-[#E2E8F0] flex items-center justify-center sm:py-4">
<div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#F8FAFC] text-slate-900 shadow-2xl sm:h-[820px] sm:max-w-[430px] sm:rounded-[32px] sm:border sm:border-slate-200">
<header className="z-20 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3">
<div className="flex items-center gap-2">
<div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1D4ED8] text-white shadow-sm">
<Bike className="h-5 w-5" />
</div>
<div>
<div className="text-sm font-black tracking-tight text-slate-900">SwiftBike</div>
<div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
<span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
Bengaluru · 95 Areas
</div>
</div>
</div>
<div className="flex items-center gap-1.5">
{activeOrder && step !== 3 && (
<button
type="button"
onClick={() => {
setNavTab('home');
setStep(3);
}}
className="rounded-full bg-[#1D4ED8] px-2.5 py-1 text-[10px] font-bold text-white shadow-sm"
>
Track Live
</button>
)}
<span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-[#B45309] ring-1 ring-[#F59E0B]/30">
Wallet ₹{walletBalance}
</span>
</div>
</header>
<div className="relative flex-1 overflow-y-auto">
{navTab === 'home' && (
<div className="flex h-full flex-col">
<div className="relative h-[38%] min-h-[210px] w-full shrink-0">
<BengaluruMap
pickup={step === 3 && activeOrder ? activeOrder.pickup : pickup}
drop={step === 3 && activeOrder ? activeOrder.drop : drop}
bikePos={step === 3 && activeOrder ? activeOrder.bikePos : null}
selectionMode={selectionMode}
onSelectPoint={handleMapSelect}
interactive={step === 1}
/>
</div>
<div className="relative z-10 -mt-5 flex-1 rounded-t-[28px] bg-white px-4 pb-6 pt-3 shadow-[0_-8px_24px_rgba(15,23,42,0.08)]">
<div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" />
{step === 1 && (
<div className="space-y-3.5">
<div className="flex items-center justify-between">
<h1 className="text-base font-black text-slate-900">Where are we delivering?</h1>
{(pickup?.serviceable === false || drop?.serviceable === false) ? (
<span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-[#B45309]">
Outer corridor
</span>
) : (
<span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
Serviceable
</span>
)}
</div>
<div className="relative rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm">
<div className="flex items-center gap-2.5">
<button
type="button"
onClick={() => setSelectionMode('pickup')}
className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${ selectionMode === 'pickup' ? 'border-[#16A34A] bg-emerald-50 ring-2 ring-emerald-200' : 'border-[#16A34A] bg-white' }`}
title="Tap map to set Pickup"
>
<span className="h-2 w-2 rounded-full bg-[#16A34A]" />
</button>
<LocationInput
value={pickup}
onSelect={(loc) => {
setPickup(loc);
setSelectionMode('drop');
}}
onFocus={() => setSelectionMode('pickup')}
placeholder="Pickup area or PIN (e.g. Vijayanagar)"
/>
</div>
<div className="my-1.5 ml-3 flex items-center justify-between pr-1">
<div className="h-3 w-0.5 bg-slate-200" />
<button
type="button"
onClick={handleSwap}
className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
>
<ArrowUpDown className="h-3 w-3" /> Swap
</button>
</div>
<div className="flex items-center gap-2.5">
<button
type="button"
onClick={() => setSelectionMode('drop')}
className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${ selectionMode === 'drop' ? 'border-[#DC2626] bg-red-50 ring-2 ring-red-200' : 'border-[#DC2626] bg-white' }`}
title="Tap map to set Drop"
>
<span className="h-2 w-2 rounded-full bg-[#DC2626]" />
</button>
<LocationInput
value={drop}
onSelect={setDrop}
onFocus={() => setSelectionMode('drop')}
placeholder="Drop area or PIN (e.g. T. Dasarahalli)"
/>
</div>
</div>
<div className="flex gap-1.5 overflow-x-auto pb-0.5">
{[
'Vijayanagar',
'T. Dasarahalli',
'Peenya Industrial Area / Laggere',
'Rajajinagar',
'Agara / Koramangala',
'Indiranagar',
'HSR Layout',
].map((name) => {
const loc = BENGALURU_LOCALITIES.find((l) => l.name === name);
if (!loc) return null;
return (
<button
key={name}
type="button"
onClick={() => {
if (selectionMode === 'pickup') {
setPickup(loc);
setSelectionMode('drop');
} else {
setDrop(loc);
}
}}
className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-700 hover:border-[#1D4ED8] hover:bg-blue-50 hover:text-[#1D4ED8]"
>
{name === 'Peenya Industrial Area / Laggere'
? 'Peenya'
: name === 'Agara / Koramangala'
? 'Koramangala'
: name}
</button>
);
})}
</div>
<div className="space-y-2 rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
<div className="flex gap-1.5 overflow-x-auto">
{PARCEL_TYPES.map((p) => {
const Icon = p.icon;
const active = parcelType === p.id;
return (
<button
key={p.id}
type="button"
onClick={() => setParcelType(p.id)}
className={`flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${ active ? 'border-[#F59E0B] bg-[#F59E0B] text-slate-950' : 'border-slate-200 bg-white text-slate-700' }`}
>
<Icon className="h-3 w-3" />
{p.label}
</button>
);
})}
</div>
<div className="grid grid-cols-2 gap-2">
<input
type="text"
value={receiverName}
onChange={(e) => setReceiverName(e.target.value)}
placeholder="Receiver name"
className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-[#1D4ED8] focus:outline-none"
/>
<input
type="tel"
value={receiverPhone}
onChange={(e) => setReceiverPhone(e.target.value)}
placeholder="Receiver phone"
className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-[#1D4ED8] focus:outline-none"
/>
</div>
</div>
{(pickup?.serviceable === false || drop?.serviceable === false) && (
<div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-[#92400E]">
Outer corridor — verify bike serviceability before dispatch.
</div>
)}
{formError && (
<div className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
<AlertCircle className="h-4 w-4 shrink-0" />
{formError}
</div>
)}
<button
type="button"
onClick={handleContinueToFare}
className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1D4ED8] py-3.5 text-sm font-black text-white shadow-lg shadow-blue-700/25 transition hover:bg-blue-800 active:scale-[0.99]"
>
Select Bike & Fare · ₹{currentQuote.totalFare}
<ChevronRight className="h-4 w-4" />
</button>
</div>
)}
{step === 2 && (
<div className="space-y-3.5">
<div className="flex items-center justify-between">
<button
type="button"
onClick={() => setStep(1)}
className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-[#1D4ED8]"
>
<ChevronLeft className="h-4 w-4" /> Edit Route
</button>
<span className="text-xs font-bold text-slate-500">
~{currentQuote.distanceKm} km · ~{currentQuote.etaMins} mins
</span>
</div>
<div className="grid grid-cols-2 gap-2.5">
<button
type="button"
onClick={() => setVehicleType('standard')}
className={`rounded-2xl border-2 p-3 text-left transition ${ vehicleType === 'standard' ? 'border-[#1D4ED8] bg-blue-50/70' : 'border-slate-200 bg-white' }`}
>
<div className="flex items-center justify-between">
<Bike className="h-5 w-5 text-[#1D4ED8]" />
<span className="text-sm font-black text-slate-900">₹{standardQuote.totalFare}</span>
</div>
<div className="mt-2 text-xs font-black text-slate-900">2-Wheeler Express</div>
<div className="text-[10px] text-slate-500">Up to 20 kg · Fast lanes</div>
</button>
<button
type="button"
onClick={() => setVehicleType('ev')}
className={`rounded-2xl border-2 p-3 text-left transition ${ vehicleType === 'ev' ? 'border-emerald-600 bg-emerald-50/70' : 'border-slate-200 bg-white' }`}
>
<div className="flex items-center justify-between">
<Zap className="h-5 w-5 text-emerald-600" />
<span className="text-sm font-black text-emerald-700">₹{evQuote.totalFare}</span>
</div>
<div className="mt-2 text-xs font-black text-slate-900">EV Bike Saver</div>
<div className="text-[10px] text-emerald-700 font-semibold">₹5 off · Eco delivery</div>
</button>
</div>
<div className="flex gap-2">
<input
type="text"
value={promoCode}
onChange={(e) => setPromoCode(e.target.value)}
placeholder="Promo code (BLR20 / EV15)"
className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold uppercase focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
/>
<button
type="button"
onClick={applyPromoCode}
className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white"
>
Apply
</button>
</div>
{promoMsg && (
<div className="text-[11px] font-semibold text-emerald-700">{promoMsg}</div>
)}
<div className="grid grid-cols-3 gap-2">
{[
{ id: 'UPI', label: 'UPI / GPay', icon: ShieldCheck },
{ id: 'Wallet', label: `Wallet (₹${walletBalance})`, icon: Wallet },
{ id: 'Cash', label: 'Cash at Drop', icon: Banknote },
].map((m) => {
const Icon = m.icon;
const active = paymentMethod === m.id;
return (
<button
key={m.id}
type="button"
onClick={() => setPaymentMethod(m.id)}
className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-bold transition ${ active ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]' : 'border-slate-200 bg-white text-slate-600' }`}
>
<Icon className="h-3.5 w-3.5" />
{m.label}
</button>
);
})}
</div>
<div className="space-y-1 rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs">
<div className="flex justify-between text-slate-600">
<span>Base fare (first 2 km)</span>
<span>₹{currentQuote.baseFare}</span>
</div>
<div className="flex justify-between text-slate-600">
<span>Distance fare</span>
<span>₹{currentQuote.distanceFare}</span>
</div>
{currentQuote.evDiscount > 0 && (
<div className="flex justify-between text-emerald-700 font-semibold">
<span>EV saver discount</span>
<span>-₹{currentQuote.evDiscount}</span>
</div>
)}
{discountAmount > 0 && (
<div className="flex justify-between text-emerald-700 font-semibold">
<span>Promo ({appliedPromo.code})</span>
<span>-₹{discountAmount}</span>
</div>
)}
<div className="flex justify-between border-t border-slate-200 pt-1.5 text-sm font-black text-slate-900">
<span>Total Payable</span>
<span>₹{currentQuote.totalFare}</span>
</div>
</div>
{formError && (
<div className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
<AlertCircle className="h-4 w-4 shrink-0" />
{formError}
</div>
)}
<button
type="button"
onClick={handleBookBike}
className="w-full rounded-2xl bg-[#F59E0B] py-3.5 text-sm font-black text-slate-950 shadow-lg shadow-amber-500/25 transition hover:bg-amber-400"
>
Book Bike · Pay ₹{currentQuote.totalFare}
</button>
</div>
)}
{step === 3 && activeOrder && (
<div className="space-y-4">
<div className="flex items-start justify-between">
<div>
<div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
{activeOrder.id} · {activeOrder.parcelType}
</div>
<h2 className="text-base font-black text-slate-900">
{activeOrder.status === 'delivered'
? 'Delivered!'
: activeOrder.status === 'searching'
? 'Finding a partner...'
: `Arriving in ~${activeOrder.etaMins} mins`}
</h2>
</div>
<span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-black text-[#2563EB]">
₹{activeOrder.totalFare}
</span>
</div>
<div className="grid grid-cols-4 gap-1">
{timelineSteps.map((s, idx) => (
<div key={s.key} className="space-y-1">
<div
className={`h-1.5 rounded-full transition ${ idx <= activeStepIdx ? 'bg-[#2563EB]' : 'bg-slate-200' }`}
/>
<div
className={`text-[9px] font-bold leading-tight ${ idx <= activeStepIdx ? 'text-slate-900' : 'text-slate-400' }`}
>
{s.label}
</div>
</div>
))}
</div>
{activeOrder.partner ? (
<div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
<div className="flex items-center justify-between gap-2">
<div className="flex items-center gap-2.5">
<div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2563EB] text-lg text-white">
🛵
</div>
<div>
<div className="flex items-center gap-1.5">
<span className="text-xs font-black text-slate-900">
{activeOrder.partner.name}
</span>
<span className="inline-flex items-center gap-0.5 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-amber-600 shadow-sm">
<Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
{activeOrder.partner.rating}
</span>
</div>
<div className="text-[11px] font-medium text-slate-500">
{activeOrder.partner.bike} · {activeOrder.headingText}
</div>
</div>
</div>
</div>
<div className="mt-3 grid grid-cols-3 gap-2">
<a
href={`tel:${activeOrder.partner.phone}`}
className="flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-[11px] font-bold text-white"
>
<Phone className="h-3.5 w-3.5" /> Call
</a>
<a
href={`https://wa.me/${activeOrder.partner.phone.replace(/\D/g, '')}`}
target="_blank"
rel="noreferrer"
className="flex items-center justify-center gap-1 rounded-xl bg-slate-900 py-2 text-[11px] font-bold text-white"
>
<MessageCircle className="h-3.5 w-3.5 text-emerald-400" /> WhatsApp
</a>
<a
href={`https://www.google.com/maps/dir/?api=1&origin=${activeOrder.pickup.lat},${activeOrder.pickup.lng}&destination=${activeOrder.drop.lat},${activeOrder.drop.lng}&travelmode=two_wheeler`}
target="_blank"
rel="noreferrer"
className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2 text-[11px] font-bold text-[#2563EB]"
>
<ExternalLink className="h-3.5 w-3.5" /> Maps
</a>
</div>
</div>
) : (
<div className="flex items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-3 text-xs font-semibold text-[#2563EB]">
<div className="h-4 w-4 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
Assigning nearest verified bike partner...
</div>
)}
<div className="grid grid-cols-2 gap-2.5">
<div className="rounded-xl border border-slate-200 bg-white p-2.5 text-center">
<div className="text-[10px] font-bold text-slate-400">PICKUP OTP</div>
<div className="text-lg font-black tracking-widest text-slate-900">
{activeOrder.pickupOtp}
</div>
</div>
<div className="rounded-xl border border-slate-200 bg-white p-2.5 text-center">
<div className="text-[10px] font-bold text-slate-400">DROP OTP</div>
<div className="text-lg font-black tracking-widest text-slate-900">
{activeOrder.dropOtp}
</div>
</div>
</div>
<div className="flex gap-2">
{activeOrder.status !== 'delivered' && (
<button
type="button"
onClick={advanceDemoStatus}
className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
>
<FastForward className="h-3.5 w-3.5" /> Advance Status (Demo)
</button>
)}
{activeOrder.status === 'delivered' ? (
<button
type="button"
onClick={() => {
setActiveOrder(null);
setStep(1);
}}
className="flex-1 rounded-xl bg-[#2563EB] py-2.5 text-xs font-black text-white"
>
Book Another
</button>
) : (
<button
type="button"
onClick={handleCancelOrder}
className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-600"
>
Cancel
</button>
)}
</div>
</div>
)}
</div>
</div>
)}
{navTab === 'orders' && (
<div className="space-y-3 p-4">
<h1 className="text-lg font-black text-slate-900">Your Orders</h1>
{orders.map((order) => (
<div
key={order.id}
className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
>
<div className="flex items-center justify-between">
<span className="text-xs font-black text-slate-900">{order.id}</span>
<span
className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${ order.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' : order.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-[#2563EB]' }`}
>
{order.status.replace('_', ' ')}
</span>
</div>
<div className="mt-2.5 space-y-1 text-xs">
<div className="flex items-center gap-2 font-semibold text-slate-800">
<span className="h-2 w-2 rounded-full bg-[#16A34A]" />
{order.pickup.name}
</div>
<div className="flex items-center gap-2 font-semibold text-slate-800">
<span className="h-2 w-2 rounded-full bg-[#DC2626]" />
{order.drop.name}
</div>
</div>
<div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
<div className="text-[11px] text-slate-500">
{order.dateLabel} · <b className="text-slate-900">₹{order.totalFare}</b>
</div>
<button
type="button"
onClick={() => handleRebook(order)}
className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2563EB] hover:bg-blue-100"
>
<RotateCcw className="h-3.5 w-3.5" /> Re-book
</button>
</div>
</div>
))}
</div>
)}
{navTab === 'saved' && (
<div className="space-y-4 p-4">
<h1 className="text-lg font-black text-slate-900">Saved Places</h1>
<div className="space-y-2.5">
{savedPlaces.map((place) => {
const loc = place.locality || BENGALURU_LOCALITIES[0];
return (
<div
key={place.id}
className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
>
<div className="flex items-start justify-between">
<div>
<div className="text-sm font-black text-slate-900">{place.label}</div>
<div className="text-xs font-semibold text-slate-600">
{loc.name} ({loc.pin})
</div>
<div className="text-[11px] text-slate-400">{place.note}</div>
</div>
<button
type="button"
onClick={() => setSavedPlaces((prev) => prev.filter((p) => p.id !== place.id))}
className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"
>
<Trash2 className="h-4 w-4" />
</button>
</div>
<div className="mt-3 flex gap-2">
<button
type="button"
onClick={() => {
setPickup(loc);
setNavTab('home');
setStep(1);
}}
className="flex-1 rounded-xl bg-emerald-50 py-1.5 text-[11px] font-bold text-emerald-700"
>
Set Pickup
</button>
<button
type="button"
onClick={() => {
setDrop(loc);
setNavTab('home');
setStep(1);
}}
className="flex-1 rounded-xl bg-red-50 py-1.5 text-[11px] font-bold text-red-700"
>
Set Drop
</button>
</div>
</div>
);
})}
</div>
<form onSubmit={handleAddSaved} className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
<div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
<Plus className="h-4 w-4 text-[#2563EB]" /> Add New Address
</div>
<input
type="text"
value={newLabel}
onChange={(e) => setNewLabel(e.target.value)}
placeholder="Label (e.g. Clinic, Office)"
className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
/>
<select
value={newLocality.name}
onChange={(e) =>
setNewLocality(BENGALURU_LOCALITIES.find((l) => l.name === e.target.value))
}
className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
>
{BENGALURU_LOCALITIES.map((l) => (
<option key={l.name} value={l.name}>
{l.name} ({l.pin})
</option>
))}
</select>
<input
type="text"
value={newNote}
onChange={(e) => setNewNote(e.target.value)}
placeholder="Landmark / Gate note"
className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
/>
<button
type="submit"
className="w-full rounded-xl bg-[#2563EB] py-2.5 text-xs font-black text-white"
>
Save Place
</button>
</form>
</div>
)}
{navTab === 'account' && (
<div className="space-y-4 p-4">
<h1 className="text-lg font-black text-slate-900">Account & Business</h1>
<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
<div className="text-sm font-black text-slate-900">{userProfile.name}</div>
<div className="text-xs text-slate-500">{userProfile.phone}</div>
<div className="text-[11px] font-semibold text-[#1D4ED8]">
GSTIN: {userProfile.gstin} (B2B Ready)
</div>
</div>
<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
<div className="flex items-center justify-between">
<div className="flex items-center gap-2 text-xs font-black text-slate-900">
<Wallet className="h-4 w-4 text-[#1D4ED8]" /> SwiftBike Wallet
</div>
<span className="text-sm font-black text-emerald-700">₹{walletBalance}</span>
</div>
<div className="grid grid-cols-3 gap-2">
{[200, 500, 1000].map((amt) => (
<button
key={amt}
type="button"
onClick={() => setWalletBalance((w) => w + amt)}
className="rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-800 hover:border-[#1D4ED8] hover:bg-blue-50"
>
+ ₹{amt}
</button>
))}
</div>
</div>
<div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
<div className="text-xs font-black text-slate-900">Edit Business Profile</div>
<input
type="text"
value={userProfile.name}
onChange={(e) => setUserProfile((p) => ({ ...p, name: e.target.value }))}
placeholder="Name / Business"
className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
/>
<input
type="text"
value={userProfile.gstin}
onChange={(e) => setUserProfile((p) => ({ ...p, gstin: e.target.value }))}
placeholder="GSTIN (optional)"
className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase"
/>
</div>
</div>
)}
</div>
<nav className="z-20 grid grid-cols-4 border-t border-slate-200 bg-white py-2">
{[
{ id: 'home', label: 'Home', icon: Home },
{ id: 'orders', label: 'Orders', icon: ClipboardList },
{ id: 'saved', label: 'Saved', icon: Bookmark },
{ id: 'account', label: 'Account', icon: Wallet },
].map((tab) => {
const Icon = tab.icon;
const active = navTab === tab.id;
return (
<button
key={tab.id}
type="button"
onClick={() => setNavTab(tab.id)}
className={`flex flex-col items-center gap-0.5 text-[10px] font-bold transition ${ active ? 'text-[#2563EB]' : 'text-slate-400 hover:text-slate-600' }`}
>
<Icon className={`h-5 w-5 ${active ? 'stroke-[2.5]' : ''}`} />
{tab.label}
</button>
);
})}
</nav>
</div>
</div>
);
}
