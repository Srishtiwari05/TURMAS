const API_URL = '/api';

// Simple api call wrapper
async function apiCall(endpoint, method = 'GET', data = null) {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const options = { method, headers };
  if (data) options.body = JSON.stringify(data);

  try {
    const res = await fetch(`${API_URL}${endpoint}`, options);
    const text = await res.text();
    const result = text ? JSON.parse(text) : {};
    if (!res.ok) throw new Error(result.message || 'API request failed');
    return result;
  } catch (error) {
    if (!navigator.onLine) {
      if (method !== 'GET') {
        saveOfflineAction({ endpoint, method, data, timestamp: Date.now() });
        throw new Error('Offline: Action queued for sync.');
      } else {
        throw new Error('Offline: Cannot fetch latest data.');
      }
    }
    throw error;
  }
}

// Check online status
function updateOnlineStatus() {
  const dot = document.getElementById('conn-dot');
  const text = document.getElementById('conn-text');
  if(dot && text) {
    if (navigator.onLine) {
      dot.className = 'dot online';
      text.innerText = 'Online';
      syncOfflineQueue();
    } else {
      dot.className = 'dot offline';
      text.innerText = 'Offline';
    }
  }
}

window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);

// IndexedDB setup for offline sync
let db;
const request = indexedDB.open("TurmasOfflineDB", 1);
request.onupgradeneeded = event => {
  db = event.target.result;
  db.createObjectStore("syncQueue", { keyPath: "id", autoIncrement: true });
};
request.onsuccess = event => db = event.target.result;

function saveOfflineAction(action) {
  if(!db) return;
  const tx = db.transaction("syncQueue", "readwrite");
  tx.objectStore("syncQueue").add(action);
}

async function syncOfflineQueue() {
  if(!db) return;
  const tx = db.transaction("syncQueue", "readonly");
  const store = tx.objectStore("syncQueue");
  const getAll = store.getAll();

  getAll.onsuccess = async () => {
    const actions = getAll.result;
    if (actions.length === 0) return;
    
    // Convert generic actions to batch format expected by /sync/upload
    // A more robust implementation would use the batch API
    for(const action of actions) {
      try {
        await fetch(`${API_URL}${action.endpoint}`, {
          method: action.method,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify(action.data)
        });
        
        // Remove from queue after success
        const txDel = db.transaction("syncQueue", "readwrite");
        txDel.objectStore("syncQueue").delete(action.id);
      } catch(e) {
        console.error("Sync failed for action", action);
      }
    }
    alert('Offline data synchronized!');
  };
}

function handleLogout() {
  localStorage.removeItem('token');
  localStorage.removeItem('role');
  window.location.href = '/';
}

// Service worker registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(registration => {
      console.log('SW registered: ', registration);
    }).catch(registrationError => {
      console.log('SW registration failed: ', registrationError);
    });
  });
}
