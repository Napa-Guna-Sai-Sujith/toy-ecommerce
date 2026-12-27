export async function fetchLiveLocationAddress() {
  if (!navigator.geolocation) {
    throw new Error('Geolocation is not supported by your browser.');
  }

  const position = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 0,
    });
  }).catch((err) => {
    if (err.code === 1) {
      throw new Error('Location permission denied. Please allow location access in your browser.');
    }
    if (err.code === 2) {
      throw new Error('Location unavailable. Please enter your address manually.');
    }
    throw new Error('Location request timed out. Please try again.');
  });

  const { latitude, longitude } = position.coords;

  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}&addressdetails=1`,
    { headers: { Accept: 'application/json' } }
  );

  if (!res.ok) {
    throw new Error('Could not resolve address from your coordinates.');
  }

  const data = await res.json();
  const addr = data.address || {};

  const line1Parts = [addr.house_number, addr.road, addr.residential, addr.neighbourhood].filter(
    Boolean
  );
  const line1 =
    line1Parts.join(', ') ||
    (data.display_name ? data.display_name.split(',').slice(0, 2).join(', ').trim() : '');

  const line2 = addr.suburb || addr.city_district || addr.locality || '';
  const city = addr.city || addr.town || addr.village || addr.state_district || addr.county || '';
  const state = addr.state || '';
  const pincode = addr.postcode || '';

  return {
    line1,
    line2,
    city,
    state,
    pincode,
    latitude,
    longitude,
  };
}
