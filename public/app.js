const socket = io();

let allMessages = [];
let currentUser = null;
let selectedImageFile = null;
let selectedImageDataURL = null;

// Cebu City Barangays
function cebucityBarangays() {
  return [
    "Apas", "Basak Pardo", "Basak San Nicolas", "Binaliw", "Bonbon", "Budlaan", "Busay",
    "Calamba", "Cambinocot", "Capitol Site", "Carreta", "Cogon Pardo", "Cogon Ramos",
    "Day-as", "Duljo Fatima", "Ermita", "Guadalupe", "Guba", "Hipodromo", "Inayawan",
    "Kalubihan", "Kamagayan", "Kasambagan", "Kinasang-an Pardo", "Labangon", "Lahug",
    "Lorega San Miguel", "Lusaran", "Luz", "Mabini", "Mabolo", "Malubog", "Mambaling",
    "Pahina Central", "Pahina San Nicolas", "Pamutan", "Pari-an", "Paril", "Pasil",
    "Pit-os", "Pulangbato", "Punta Princesa", "Quiot Pardo", "Sambag I", "Sambag II",
    "San Antonio", "San Jose", "San Nicolas Proper", "San Roque", "Santa Cruz",
    "Santo Niño", "Sapangdaku", "Sawang Calero", "Sinsin", "Sirao", "Suba", "Sudlon I",
    "Sudlon II", "T. Padilla", "Tagbao", "Talamban", "Taptap", "Tejero", "Tinago",
    "Tisa", "To-ong", "Zapatera"
  ];
}

// Populate Barangay dropdown
function populateBarangayDropdown() {
  const barangaySelect = document.getElementById("location");
  cebucityBarangays().forEach(brgy => {
    const option = document.createElement("option");
    option.value = brgy;
    option.textContent = brgy;
    barangaySelect.appendChild(option);
  });
}

// Toast function
function showToast(message, bgColor = "#0084ff", duration = 3000) {
  Toastify({
    text: message,
    duration: duration,
    close: true,
    gravity: "bottom",
    position: "right",
    backgroundColor: bgColor,
    stopOnFocus: true
  }).showToast();
}

// On page load
window.onload = () => {
  populateBarangayDropdown();

  const savedUser = JSON.parse(localStorage.getItem('userData'));
  if (savedUser && savedUser.username && savedUser.age && savedUser.location && savedUser.room) {
    showChat(savedUser);
    addSystemMessage(`Welcome back, ${savedUser.username}! You are in Barangay ${savedUser.location}.`);
    socket.emit('join room', savedUser.room, savedUser);
    socket.emit('request chat history', savedUser.room);
    socket.emit('user joined', savedUser);
  } else {
    document.getElementById('entryScreen').style.display = 'flex';
    document.getElementById('chatContainer').style.display = 'none';
  }
};

// Enter chat
function enterChat() {
  const username = document.getElementById('username').value.trim();
  const age = document.getElementById('age').value.trim();
  const location = document.getElementById('location').value.trim();

  if (!username || !age || !location) {
    showToast("Please fill all fields", "#ff4d4d");
    return;
  }

  const roomName = `cebu_city_${location.toLowerCase().replace(/\s+/g, '_')}`;
  const userData = { username, age, location, room: roomName };
  localStorage.setItem('userData', JSON.stringify(userData));

  socket.emit('join room', roomName, userData);
  socket.emit('request chat history', roomName);
  socket.emit('user joined', userData);

  showChat(userData);
  addSystemMessage(`Hello ${username}, you joined the Barangay ${location} chat!`);
}

// Show chat
function showChat(user) {
  document.getElementById('entryScreen').style.display = 'none';
  document.getElementById('chatContainer').style.display = 'flex';
  currentUser = user;
  document.getElementById('messageInput').focus();

  // Update header with Barangay name
  const chatTitle = document.querySelector(".chat-header h3");
  if(chatTitle){
    chatTitle.textContent = `Barangay ${user.location} OSH Patrol`;
  }

  // Equalize logo sizes
  document.querySelectorAll('.chat-header .chat-logo').forEach(logo => {
    logo.style.height = '42px';
    logo.style.width = '42px';
  });
}

// Get initials
function getInitials(name) {
  return name.split(' ').map(part => part[0]).join('').toUpperCase().slice(0, 2);
}

// Format timestamp
function formatTimestamp(date) {
  let h = date.getHours();
  let m = date.getMinutes();
  const ampm = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  m = m < 10 ? '0' + m : m;
  return h + ':' + m + ' ' + ampm;
}

// Render message
function renderMessage(msg) {
  const container = document.createElement('div');
  container.classList.add('message');
  const isSender = msg.username === currentUser.username;
  container.classList.add(isSender ? 'sender' : 'receiver');

  if (!isSender) {
    const avatar = document.createElement('div');
    avatar.classList.add('avatar');
    avatar.textContent = getInitials(msg.username || 'U');
    container.appendChild(avatar);
  }

  const messageText = document.createElement('div');
  messageText.classList.add('message-text');

  const userInfo = document.createElement('div');
  userInfo.classList.add('user-info');
  userInfo.textContent = `${msg.username || 'Unknown'} (${msg.age || '?'} , ${msg.location || '?'})`;
  messageText.appendChild(userInfo);

  if (msg.message) {
    const messagePara = document.createElement('p');
    messagePara.textContent = msg.message;
    messageText.appendChild(messagePara);
  }

  if (msg.file) {
    const img = document.createElement('img');
    img.src = msg.file;
    img.alt = `Image sent by ${msg.username}`;
    img.tabIndex = 0;
    img.style.marginTop = msg.message ? '8px' : '0';
    img.addEventListener('click', () => openImageModal(msg.file));
    img.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openImageModal(msg.file);
      }
    });
    messageText.appendChild(img);
  }

  const timeDiv = document.createElement('div');
  timeDiv.classList.add('timestamp');
  const tsDate = new Date(msg.timestamp);
  timeDiv.textContent = formatTimestamp(tsDate);
  messageText.appendChild(timeDiv);

  container.appendChild(messageText);
  document.getElementById('messages').appendChild(container);
  document.getElementById('messages').scrollTop = document.getElementById('messages').scrollHeight;
}

// System message
function addSystemMessage(text) {
  const container = document.createElement('div');
  container.classList.add('message', 'receiver');
  container.style.justifyContent = 'center';
  container.style.color = '#555';
  container.style.fontStyle = 'italic';
  container.style.textAlign = 'center';
  container.textContent = text;
  document.getElementById('messages').appendChild(container);
  document.getElementById('messages').scrollTop = document.getElementById('messages').scrollHeight;
}

// Socket listeners
socket.on('chat history', (msgs) => {
  allMessages = msgs;
  document.getElementById('messages').innerHTML = '';
  msgs.forEach(renderMessage);
});

socket.on('chat message', (msg) => {
  if (msg.room === currentUser.room) {
    allMessages.push(msg);
    renderMessage(msg);
  }
});

socket.on('user joined', (user) => {
  if (currentUser && user.username !== currentUser.username) {
    addSystemMessage(`${user.username} joined the Barangay ${user.location} chat.`);
  }
});

// Send message
async function sendMessage() {
  const input = document.getElementById('messageInput');
  const message = input.value.trim();
  if (!message && !selectedImageFile) return;

  let uploadedFileUrl = null;
  if (selectedImageFile) {
    const formData = new FormData();
    formData.append('file', selectedImageFile);
    try {
      const res = await fetch('/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.fileUrl) uploadedFileUrl = data.fileUrl;
      else { showToast('Image upload failed', '#ff4d4d'); return; }
    } catch (err) {
      showToast('Image upload error', '#ff4d4d');
      return;
    }
  }

  socket.emit('chat message', {
    username: currentUser.username,
    age: currentUser.age,
    location: currentUser.location,
    message: message || null,
    file: uploadedFileUrl,
    room: currentUser.room
  });

  input.value = '';
  clearImagePreview();
}

// Image preview and modal code stays as-is (unchanged)...



// Image upload & preview
const imageUploadInput = document.getElementById('imageUpload');
const imagePreviewContainer = document.getElementById('imagePreviewContainer');

imageUploadInput.addEventListener('change', (e) => {
  if (e.target.files && e.target.files[0]) {
    selectedImageFile = e.target.files[0];
    const reader = new FileReader();
    reader.onload = function(event) {
      selectedImageDataURL = event.target.result;
      showImagePreview(selectedImageDataURL);
    };
    reader.readAsDataURL(selectedImageFile);
  }
});

function showImagePreview(dataURL) {
  imagePreviewContainer.innerHTML = `
    <div class="image-preview" tabindex="0" aria-label="Selected image preview">
      <img src="${dataURL}" alt="Image preview" />
      <button class="remove-image" aria-label="Remove selected image">&times;</button>
    </div>
  `;
  const removeBtn = imagePreviewContainer.querySelector('.remove-image');
  removeBtn.addEventListener('click', clearImagePreview);
}

function clearImagePreview() {
  selectedImageFile = null;
  selectedImageDataURL = null;
  imagePreviewContainer.innerHTML = '';
  imageUploadInput.value = null;
}

// Image Modal
const imageModal = document.getElementById('imageModal');
const modalImage = document.getElementById('modalImage');

function openImageModal(src) {
  modalImage.src = src;
  imageModal.style.display = 'flex';
  imageModal.setAttribute('aria-hidden', 'false');
  modalImage.focus();
}

function closeImageModal() {
  modalImage.src = '';
  imageModal.style.display = 'none';
  imageModal.setAttribute('aria-hidden', 'true');
}

imageModal.addEventListener('click', (e) => {
  if (e.target === imageModal || e.target === modalImage) closeImageModal();
});

modalImage.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    closeImageModal();
  }
});

// Image history modal
const imageHistoryModal = document.getElementById('imageHistoryModal');
const imageHistoryContent = document.getElementById('imageHistoryContent');
const closeHistoryBtn = imageHistoryModal.querySelector('.close-btn');

document.querySelector('.menu-btn').onclick = () => showImageHistory();
closeHistoryBtn.onclick = () => hideImageHistory();

function showImageHistory() {
  const imagesOnly = allMessages.filter(m => m.file);

  if (imagesOnly.length === 0) {
    imageHistoryContent.innerHTML = '<p>No images in history yet.</p>';
  } else {
    imageHistoryContent.innerHTML = '';
    imagesOnly.forEach(msg => {
      const itemDiv = document.createElement('div');
      itemDiv.classList.add('history-item');

      const img = document.createElement('img');
      img.src = msg.file;
      img.alt = `Image sent by ${msg.username}`;
      img.tabIndex = 0;

      img.addEventListener('click', () => openImageModal(msg.file));
      img.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openImageModal(msg.file);
        }
      });

      const senderInfoDiv = document.createElement('div');
      senderInfoDiv.classList.add('sender-info');

      const senderDiv = document.createElement('div');
      senderDiv.classList.add('sender-name');
      senderDiv.textContent = msg.username || 'Unknown';

      const locationDiv = document.createElement('div');
      locationDiv.classList.add('sender-location');
      locationDiv.textContent = msg.location || '';

      senderInfoDiv.appendChild(senderDiv);
      senderInfoDiv.appendChild(locationDiv);

      itemDiv.appendChild(img);
      itemDiv.appendChild(senderInfoDiv);
      imageHistoryContent.appendChild(itemDiv);
    });
  }

  imageHistoryModal.setAttribute('aria-hidden', 'false');
}

function hideImageHistory() {
  imageHistoryModal.setAttribute('aria-hidden', 'true');
}

document.addEventListener("DOMContentLoaded", () => {
  const menuBtn = document.querySelector(".menu-btn");
  const sideMenu = document.getElementById("imageHistoryModal");
  const overlay = document.getElementById("menuOverlay");
  const closeBtn = sideMenu.querySelector(".close-btn");

  function openMenu() {
    sideMenu.setAttribute("aria-hidden", "false");
    overlay.style.display = "block";
  }

  function closeMenu() {
    sideMenu.setAttribute("aria-hidden", "true");
    overlay.style.display = "none";
  }

  menuBtn.addEventListener("click", openMenu);
  closeBtn.addEventListener("click", closeMenu);
  overlay.addEventListener("click", closeMenu);
});
