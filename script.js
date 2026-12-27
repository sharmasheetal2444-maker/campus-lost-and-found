const PLACEHOLDER = 'https://placehold.co/420x240/e2e8f0/475569?text=No+Photo';
const THRESHOLD = 75;
const MAX_ATTEMPTS = 3;

let session = JSON.parse(localStorage.getItem('clf_session')) || null;

let lostReports = JSON.parse(localStorage.getItem('clf_lost')) || [
  {
    id: 'CLF-L101',
    reporter: 'Ananya Nair',
    category: 'Wallet',
    brand: 'Bellroy Note Sleeve',
    color: 'Charcoal',
    location: 'Main Library',
    date: '2026-12-24',
    marks: 'faint corner scuff stitched edge',
    contents: 'student id card metro pass',
    photo: ''
  }
];

let foundVault = JSON.parse(localStorage.getItem('clf_found')) || [
  {
    id: 'CLF-F201',
    custodian: 'Library Desk',
    category: 'Wallet',
    brand: 'Bellroy Note Sleeve',
    color: 'Charcoal',
    location: 'Main Library',
    date: '2026-12-24',
    marks: 'faint corner scuff stitched edge',
    contents: 'student id card metro pass',
    photo: '',
    attempts: 0,
    locked: false
  }
];

let returnedLedger = JSON.parse(localStorage.getItem('clf_ledger')) || [];
let draftPhotos = { lost: '', found: '', claim: '' };
let pendingHandover = null;

function persist() {
  localStorage.setItem('clf_lost', JSON.stringify(lostReports));
  localStorage.setItem('clf_found', JSON.stringify(foundVault));
  localStorage.setItem('clf_ledger', JSON.stringify(returnedLedger));
}

document.addEventListener('mousemove', e => {
  document.querySelectorAll('.tilt-card').forEach(card => {
    const r = card.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) { card.style.transform = ''; return; }
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateZ(6px)`;
  });
});

document.getElementById('loginForm').addEventListener('submit', e => {
  e.preventDefault();
  session = {
    name: document.getElementById('authName').value.trim(),
    id: document.getElementById('authId').value.trim(),
    role: document.getElementById('authRole').value
  };
  localStorage.setItem('clf_session', JSON.stringify(session));
  syncAuth();
});

function logout() {
  localStorage.removeItem('clf_session');
  session = null;
  syncAuth();
}

function syncAuth() {
  const loginView = document.getElementById('loginView');
  const appView = document.getElementById('appView');
  if (!session) {
    loginView.classList.remove('hidden');
    appView.classList.add('hidden');
    return;
  }
  loginView.classList.add('hidden');
  appView.classList.remove('hidden');
  document.getElementById('sessionChip').textContent = `${session.name} • ${session.role}`;
  renderAll();
}

function switchTab(tabId, btn) {
  document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.tab-pill').forEach(p => p.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  if (btn) btn.classList.add('active');
  renderAll();
}

function bindPhoto(inputId, previewId, key) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) { draftPhotos[key] = ''; preview.classList.add('hidden'); return; }
    const reader = new FileReader();
    reader.onload = ev => {
      draftPhotos[key] = ev.target.result;
      preview.src = ev.target.result;
      preview.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  });
}

bindPhoto('lostPhoto', 'lostPreview', 'lost');
bindPhoto('foundPhoto', 'foundPreview', 'found');
bindPhoto('claimPhoto', 'claimPreview', 'claim');

document.getElementById('lostForm').addEventListener('submit', e => {
  e.preventDefault();
  const entry = {
    id: 'CLF-L' + Math.floor(1000 + Math.random() * 9000),
    reporter: session.name,
    category: document.getElementById('lostCategory').value,
    brand: document.getElementById('lostBrand').value.trim(),
    color: document.getElementById('lostColor').value.trim(),
    location: document.getElementById('lostLocation').value.trim(),
    date: document.getElementById('lostDate').value,
    marks: document.getElementById('lostMarks').value.trim(),
    contents: document.getElementById('lostContents').value.trim(),
    photo: draftPhotos.lost
  };
  lostReports.unshift(entry);
  persist();
  e.target.reset();
  draftPhotos.lost = '';
  document.getElementById('lostPreview').classList.add('hidden');
  document.getElementById('lostToast').textContent = `Lost report ${entry.id} published with secret fields masked.`;
  renderAll();
});

document.getElementById('foundForm').addEventListener('submit', e => {
  e.preventDefault();
  const entry = {
    id: 'CLF-F' + Math.floor(1000 + Math.random() * 9000),
    custodian: session.name,
    category: document.getElementById('foundCategory').value,
    brand: document.getElementById('foundBrand').value.trim(),
    color: document.getElementById('foundColor').value.trim(),
    location: document.getElementById('foundLocation').value.trim(),
    date: document.getElementById('foundDate').value,
    marks: document.getElementById('foundMarks').value.trim(),
    contents: document.getElementById('foundContents').value.trim(),
    photo: draftPhotos.found,
    attempts: 0,
    locked: false
  };
  foundVault.unshift(entry);
  persist();
  e.target.reset();
  draftPhotos.found = '';
  document.getElementById('foundPreview').classList.add('hidden');
  document.getElementById('foundToast').textContent = `Found item ${entry.id} vaulted with blurred public preview.`;
  renderAll();
});

function tokenScore(a, b) {
  const setA = new Set(a.toLowerCase().split(/\W+/).filter(Boolean));
  const setB = new Set(b.toLowerCase().split(/\W+/).filter(Boolean));
  if (!setA.size || !setB.size) return 0;
  let hits = 0;
  setA.forEach(t => { if (setB.has(t)) hits++; });
  return hits / Math.max(setA.size, setB.size);
}

function syncLockState() {
  const item = foundVault[document.getElementById('claimFoundSelect').value];
  const alertEl = document.getElementById('lockAlert');
  const btn = document.getElementById('claimBtn');
  if (!item) {
    alertEl.classList.add('hidden');
    btn.disabled = true;
    return;
  }
  if (item.locked) {
    alertEl.classList.remove('hidden');
    alertEl.textContent = `LOCKED: ${item.id} reached ${MAX_ATTEMPTS} failed verification attempts. Contact Campus Security Desk.`;
    btn.disabled = true;
  } else {
    alertEl.classList.add('hidden');
    btn.disabled = false;
  }
}

document.getElementById('claimForm').addEventListener('submit', e => {
  e.preventDefault();
  const vaultItem = foundVault[document.getElementById('claimFoundSelect').value];
  const lostRef = lostReports[document.getElementById('claimLostSelect').value];
  if (!vaultItem || vaultItem.locked) return;

  const claim = {
    brand: document.getElementById('claimBrand').value.trim(),
    color: document.getElementById('claimColor').value.trim(),
    marks: document.getElementById('claimMarks').value.trim(),
    contents: document.getElementById('claimContents').value.trim(),
    photo: draftPhotos.claim
  };

  const marksPts = tokenScore(claim.marks, vaultItem.marks) * 35;
  const contentsPts = tokenScore(claim.contents, vaultItem.contents) * 25;
  const brandPts = tokenScore(claim.brand, vaultItem.brand) * 20;
  const colorPts = claim.color.toLowerCase() === vaultItem.color.toLowerCase() ? 10 : 0;
  const photoPts = claim.photo ? 10 : 0;
  const score = Math.min(100, Math.round(marksPts + contentsPts + brandPts + colorPts + photoPts));

  const card = document.getElementById('matchCard');
  const scoreEl = document.getElementById('matchScore');
  const verdictEl = document.getElementById('matchVerdict');
  const fillEl = document.getElementById('barFill');
  const handoverBox = document.getElementById('handoverBox');

  card.classList.remove('hidden');
  scoreEl.textContent = `${score}%`;
  fillEl.style.width = `${score}%`;

  document.getElementById('photoPair').classList.remove('hidden');
  document.getElementById('pairClaimImg').src = claim.photo || PLACEHOLDER;
  document.getElementById('pairVaultImg').src = vaultItem.photo || PLACEHOLDER;

  document.getElementById('scoreBreakdown').innerHTML = `
    <strong>Match Breakdown</strong><br/>
    Unique Marks: ${Math.round(marksPts)}/35 &bull;
    Contents: ${Math.round(contentsPts)}/25 &bull;
    Brand: ${Math.round(brandPts)}/20 &bull;
    Color: ${colorPts}/10 &bull;
    Proof Photo: ${photoPts}/10
  `;

  if (score >= THRESHOLD) {
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    pendingHandover = { foundId: vaultItem.id, lostId: lostRef ? lostRef.id : 'NONE', score, otp };
    verdictEl.textContent = 'VERIFIED (75%+)';
    verdictEl.className = 'verdict-pill pass';
    fillEl.style.background = '#059669';
    document.getElementById('otpCode').textContent = otp;
    handoverBox.classList.remove('hidden');
    document.getElementById('handoverToast').textContent = '';
  } else {
    vaultItem.attempts += 1;
    if (vaultItem.attempts >= MAX_ATTEMPTS) vaultItem.locked = true;
    persist();
    pendingHandover = null;
    verdictEl.textContent = `REJECTED (${vaultItem.attempts}/${MAX_ATTEMPTS})`;
    verdictEl.className = 'verdict-pill fail';
    fillEl.style.background = '#e11d48';
    handoverBox.classList.add('hidden');
    renderAll();
  }
});

function confirmHandover() {
  if (!pendingHandover) return;
  const otp = document.getElementById('otpInput').value.trim();
  const campusId = document.getElementById('campusIdInput').value.trim();
  const meetupSpot = document.getElementById('meetupSpot').value;
  const meetupNote = document.getElementById('meetupNote').value.trim() || 'Standard desk handover';
  const toast = document.getElementById('handoverToast');

  if (otp !== pendingHandover.otp) {
    toast.style.color = '#e11d48';
    toast.textContent = 'OTP mismatch. Enter the exact 6-digit OTP shown above.';
    return;
  }
  if (!campusId) {
    toast.style.color = '#e11d48';
    toast.textContent = 'Enter verified Campus ID / USN before confirming return.';
    return;
  }

  const fIdx = foundVault.findIndex(f => f.id === pendingHandover.foundId);
  const fItem = fIdx >= 0 ? foundVault[fIdx] : null;

  returnedLedger.unshift({
    foundId: pendingHandover.foundId,
    lostId: pendingHandover.lostId,
    category: fItem ? fItem.category : 'Item',
    score: pendingHandover.score,
    otp: pendingHandover.otp,
    meetupSpot,
    meetupNote,
    receiver: `${session.name} (${campusId})`,
    timestamp: new Date().toLocaleString()
  });

  if (fIdx >= 0) foundVault.splice(fIdx, 1);
  if (pendingHandover.lostId !== 'NONE') {
    lostReports = lostReports.filter(l => l.id !== pendingHandover.lostId);
  }

  persist();
  pendingHandover = null;

  document.getElementById('otpInput').value = '';
  document.getElementById('campusIdInput').value = '';
  document.getElementById('meetupNote').value = '';
  document.getElementById('handoverBox').classList.add('hidden');
  document.getElementById('matchCard').classList.add('hidden');
  document.getElementById('claimForm').reset();
  draftPhotos.claim = '';
  document.getElementById('claimPreview').classList.add('hidden');

  renderAll();
  const ledgerBtn = document.querySelectorAll('.tab-pill')[3];
  switchTab('ledgerTab', ledgerBtn);
}

function renderAll() {
  document.getElementById('kpiLost').textContent = lostReports.length;
  document.getElementById('kpiFound').textContent = foundVault.length;
  document.getElementById('kpiLocked').textContent = foundVault.filter(f => f.locked).length;
  document.getElementById('kpiReturned').textContent = returnedLedger.length;
  document.getElementById('ledgerCountBadge').textContent = `${returnedLedger.length} Records`;

  document.getElementById('lostFeed').innerHTML = lostReports.map(item => `
    <article class="item-tile float-in">
      <div class="item-head"><span>${item.id}</span><span>${item.category}</span></div>
      <div class="meta">Spot: ${item.location} &bull; ${item.date}</div>
      <div class="meta">Color Hint: ${item.color}</div>
      <div class="mask-note">Secret marks, contents &amp; photo masked publicly.</div>
    </article>
  `).join('') || '<p class="meta">No open lost reports.</p>';

  document.getElementById('foundFeed').innerHTML = foundVault.map(item => `
    <article class="item-tile float-in">
      <img class="blurred" src="${item.photo || PLACEHOLDER}" alt="${item.category}" />
      <div class="item-head"><span>${item.id}</span><span>${item.locked ? 'LOCKED' : item.category}</span></div>
      <div class="meta">Spot: ${item.location} &bull; ${item.date}</div>
      <div class="meta">Attempts: ${item.attempts}/${MAX_ATTEMPTS}</div>
    </article>
  `).join('') || '<p class="meta">No vaulted found items.</p>';

  const fSel = document.getElementById('claimFoundSelect');
  const lSel = document.getElementById('claimLostSelect');
  fSel.innerHTML = foundVault.length
    ? foundVault.map((f, i) => `<option value="${i}">${f.id} &bull; ${f.category} (${f.location})${f.locked ? ' [LOCKED]' : ''}</option>`).join('')
    : '<option value="">No vaulted found items available</option>';
  lSel.innerHTML = lostReports.length
    ? lostReports.map((l, i) => `<option value="${i}">${l.id} &bull; ${l.category} (${l.location})</option>`).join('')
    : '<option value="">No open lost reports</option>';

  document.getElementById('claimBtn').disabled = foundVault.length === 0;
  syncLockState();

  document.getElementById('ledgerFeed').innerHTML = returnedLedger.map(r => `
    <div class="ledger-row float-in">
      <div class="ledger-meta">
        <strong>${r.foundId}</strong> &harr; <strong>${r.lostId}</strong> &bull; ${r.category} (${r.score}% match)
        <span class="ledger-spot">Meetup: ${r.meetupSpot || 'Campus Desk'} — ${r.meetupNote || ''}</span>
      </div>
      <div class="ledger-meta">
        <span>OTP: <strong>${r.otp}</strong> &bull; Receiver: ${r.receiver}</span>
        <span class="meta">${r.timestamp}</span>
      </div>
    </div>
  `).join('') || '<p class="meta">No completed handovers yet. Verify a 75%+ match and click Returned Successfully.</p>';
}

syncAuth();