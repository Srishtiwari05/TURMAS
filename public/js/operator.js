let map, markers = {};
const socket = io();

document.addEventListener('DOMContentLoaded', async () => {
  if (localStorage.getItem('role') !== 'operator') {
    window.location.href = '/';
    return;
  }
  updateOnlineStatus();
  initMap();
  await loadCoaches();
  await loadActiveRecoveries();

  document.getElementById('incidentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const coachId = document.getElementById('inc-coachId').value;
    const description = document.getElementById('inc-desc').value;
    const lat = parseFloat(document.getElementById('inc-lat').value);
    const lng = parseFloat(document.getElementById('inc-lng').value);

    try {
      await apiCall('/recoveries', 'POST', {
        coachId,
        description,
        location: { lat, lng }
      });
      alert('Incident reported successfully!');
      e.target.reset();
      loadActiveRecoveries();
    } catch (err) {
      alert(err.message);
    }
  });

  socket.on('coach:location_update', (coach) => updateMarker(coach));
  socket.on('recovery:status_change', () => loadActiveRecoveries());
});

function initMap() {
  map = L.map('map').setView([40.712, -74.006], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
}

function updateMarker(coach) {
  let color = coach.status === 'Active' ? 'green' : (coach.status === 'Warning' ? 'orange' : 'red');
  const icon = L.divIcon({ className: 'custom-icon', html: `<div style="background-color:${color};width:15px;height:15px;border-radius:50%;border:2px solid white;"></div>` });

  if (markers[coach.coachId]) {
    markers[coach.coachId].setLatLng([coach.currentLocation.lat, coach.currentLocation.lng]);
    markers[coach.coachId].setIcon(icon);
  } else {
    markers[coach.coachId] = L.marker([coach.currentLocation.lat, coach.currentLocation.lng], { icon })
      .bindPopup(`<b>${coach.coachId}</b><br>Status: ${coach.status}`)
      .on('click', () => {
         document.getElementById('inc-coachId').value = coach.coachId;
         document.getElementById('inc-lat').value = coach.currentLocation.lat;
         document.getElementById('inc-lng').value = coach.currentLocation.lng;
      })
      .addTo(map);
  }
}

async function loadCoaches() {
  const coaches = await apiCall('/coaches');
  coaches.forEach(updateMarker);
}

async function loadActiveRecoveries() {
  const table = document.getElementById('recoveryTable').querySelector('tbody');
  const reqs = await apiCall('/recoveries');
  table.innerHTML = reqs.map(r => `
    <tr>
      <td>${r.coachId}</td>
      <td>${new Date(r.reportedAt).toLocaleString()}</td>
      <td><span class="badge ${r.status === 'completed' ? 'active' : 'pending'}">${r.status.toUpperCase()}</span></td>
    </tr>
  `).join('');
}

function getCurrentLocation() {
  navigator.geolocation.getCurrentPosition((pos) => {
    document.getElementById('inc-lat').value = pos.coords.latitude.toFixed(4);
    document.getElementById('inc-lng').value = pos.coords.longitude.toFixed(4);
  });
}
