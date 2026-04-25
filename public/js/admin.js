let map, markers = {};
const socket = io();

document.addEventListener('DOMContentLoaded', async () => {
  if (localStorage.getItem('role') !== 'admin') {
    window.location.href = '/';
    return;
  }
  updateOnlineStatus();
  initMap();
  await loadStats();
  await loadCoaches();
  await loadRecoveries();
  await loadPendingAffiliates(); // Ideally an endpoint for pending affiliates

  socket.on('coach:location_update', (coach) => {
    updateMarker(coach);
  });
  
  socket.on('recovery:new_request', (req) => {
    loadRecoveries();
    loadStats();
  });

  socket.on('recovery:status_change', (req) => {
    loadRecoveries();
    loadStats();
  });
});

function initMap() {
  map = L.map('map').setView([40.712, -74.006], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
}

function updateMarker(coach) {
  let color = 'blue';
  if (coach.status === 'Warning') color = 'orange';
  if (coach.status === 'Broken') color = 'red';
  if (coach.status === 'Active') color = 'green';
  
  // Quick custom icon using Leaflet divIcon
  const icon = L.divIcon({
    className: 'custom-icon',
    html: `<div style="background-color:${color};width:15px;height:15px;border-radius:50%;border:2px solid white;"></div>`
  });

  if (markers[coach.coachId]) {
    markers[coach.coachId].setLatLng([coach.currentLocation.lat, coach.currentLocation.lng]);
    markers[coach.coachId].setIcon(icon);
  } else {
    markers[coach.coachId] = L.marker([coach.currentLocation.lat, coach.currentLocation.lng], { icon })
      .bindPopup(`<b>${coach.coachId}</b><br>Status: ${coach.status}`)
      .addTo(map);
  }
}

async function loadCoaches() {
  const coaches = await apiCall('/coaches');
  coaches.forEach(updateMarker);
}

async function loadStats() {
  const stats = await apiCall('/admin/stats');
  document.getElementById('stat-coaches').innerText = stats.totalCoaches;
  document.getElementById('stat-active').innerText = stats.activeRecoveries;
  document.getElementById('stat-completed').innerText = stats.completedRecoveries;
  document.getElementById('stat-affiliates').innerText = stats.totalAffiliates;
}

async function loadRecoveries() {
  const table = document.getElementById('recoveryTable').querySelector('tbody');
  const reqs = await apiCall('/admin/reports');
  table.innerHTML = reqs.map(r => `
    <tr>
      <td>${r.coachId}</td>
      <td>${r.reportedBy.name}</td>
      <td><span class="badge ${r.status === 'pending' ? 'pending' : (r.status === 'completed' ? 'active' : 'warning')}">${r.status.toUpperCase()}</span></td>
      <td>
        ${r.status === 'pending' ? `<button class="btn btn-primary" onclick="assignJob('${r._id}')">Assign Task</button>` : ''}
      </td>
    </tr>
  `).join('');
}

async function assignJob(id) {
  const affiliateId = prompt("Enter Affiliate ID to assign (For demo, assume we know it):");
  if(affiliateId) {
     await apiCall(`/recoveries/${id}/assign`, 'PUT', { affiliateId });
     loadRecoveries();
  }
}

async function loadPendingAffiliates() {
  // Demo simplification - using a full user list and filtering for unapproved affiliates locally
  const table = document.getElementById('affiliateTable').querySelector('tbody');
  // Normally you'd have an endpoint /admin/affiliates/pending
  table.innerHTML = `<tr><td colspan="3">Implementation required to fetch pending users from specific endpoint...</td></tr>`; 
}
