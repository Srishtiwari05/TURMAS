let map, markers = {};
const socket = io();

document.addEventListener('DOMContentLoaded', async () => {
  if (localStorage.getItem('role') !== 'affiliate') {
    window.location.href = '/';
    return;
  }
  updateOnlineStatus();
  initMap();
  await loadCommission();
  await loadJobs();

  socket.on('alert:notify_affiliate', (data) => {
    // Assuming localStorage has id or we just reload
    loadJobs();
    alert("New job assigned!");
  });

  socket.on('recovery:new_request', () => { loadJobs(); });
  socket.on('recovery:status_change', () => { loadJobs(); });
});

function initMap() {
  map = L.map('map').setView([40.712, -74.006], 12); // default, ideally update to affiliate's location
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);
}

async function loadCommission() {
  try {
    const data = await apiCall('/affiliates/commission');
    document.getElementById('stat-commission').innerText = data.totalCommission;
    document.getElementById('stat-completed').innerText = data.jobs.length;
  } catch(e) {}
}

async function loadJobs() {
  try {
    const jobs = await apiCall('/affiliates/jobs');
    const table = document.getElementById('jobsTable').querySelector('tbody');
    table.innerHTML = jobs.map(j => `
      <tr>
        <td>${j.coachId}</td>
        <td>${j.location.lat}, ${j.location.lng}</td>
        <td><span class="badge ${j.status === 'completed' ? 'active' : 'pending'}">${j.status.toUpperCase()}</span></td>
        <td>${renderActions(j)}</td>
      </tr>
    `).join('');

    // Mark on map
    jobs.forEach(j => {
      if(!markers[j._id]) {
        markers[j._id] = L.marker([j.location.lat, j.location.lng])
          .bindPopup(`<b>Job: ${j.coachId}</b><br>Status: ${j.status}`)
          .addTo(map);
      }
    });
  } catch(e) {}
}

function renderActions(job) {
  if (job.status === 'pending') {
    return `<button class="btn btn-success" onclick="updateJob('${job._id}', 'accept')">Accept</button>`;
  } else if (job.status === 'accepted') {
    return `<button class="btn btn-primary" onclick="updateJob('${job._id}', 'status', 'on_site')">I'm On Site</button>`;
  } else if (job.status === 'on_site') {
    return `<button class="btn btn-primary" onclick="updateJob('${job._id}', 'status', 'recovering')">Start Recovery</button>`;
  } else if (job.status === 'recovering') {
    return `<button class="btn btn-success" onclick="updateJob('${job._id}', 'status', 'completed')">Complete Job</button>`;
  }
  return '';
}

async function updateJob(id, action, statusValue) {
  try {
    if (action === 'accept') {
      await apiCall(`/affiliates/job/${id}/accept`, 'PUT');
    } else if (action === 'status') {
      await apiCall(`/recoveries/${id}/status`, 'PUT', { status: statusValue });
    }
    loadJobs();
    if(statusValue === 'completed') loadCommission();
  } catch (err) {
    alert(err.message);
  }
}
