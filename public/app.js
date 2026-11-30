const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');
const progressSection = document.getElementById('progressSection');
const progressLabel = document.getElementById('progressLabel');
const progressPercent = document.getElementById('progressPercent');
const progressBar = document.getElementById('progressBar');
const fileList = document.getElementById('fileList');
const emptyState = document.getElementById('emptyState');
const fileCount = document.getElementById('fileCount');
const refreshBtn = document.getElementById('refreshBtn');
const uploadDirText = document.getElementById('uploadDirText');
const toastContainer = document.getElementById('toastContainer');

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3500);
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function getExtension(filename) {
  const parts = filename.split('.');
  if (parts.length < 2) return 'FILE';
  return parts.pop().slice(0, 4).toUpperCase();
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

async function loadFiles() {
  try {
    const res = await fetch('/api/files');
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not load files');

    if (data.uploadDir) {
      uploadDirText.textContent = data.uploadDir;
    }

    renderFiles(data.files || []);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderFiles(files) {
  fileList.innerHTML = '';
  fileCount.textContent = `${files.length} file${files.length === 1 ? '' : 's'} in folder`;

  if (files.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  for (const file of files) {
    const li = document.createElement('li');
    li.className = 'file-item';

    const info = document.createElement('div');
    info.className = 'file-info';

    const badge = document.createElement('div');
    badge.className = 'file-badge';
    badge.textContent = getExtension(file.name);

    const details = document.createElement('div');
    details.className = 'file-details';

    const nameEl = document.createElement('div');
    nameEl.className = 'file-name';
    nameEl.textContent = file.name;
    nameEl.title = file.name;

    const subEl = document.createElement('div');
    subEl.className = 'file-sub';
    subEl.textContent = `${formatBytes(file.size)} • ${formatDate(file.modifiedAt)}`;

    details.appendChild(nameEl);
    details.appendChild(subEl);
    info.appendChild(badge);
    info.appendChild(details);

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.type = 'button';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => deleteFile(file.name));

    li.appendChild(info);
    li.appendChild(delBtn);
    fileList.appendChild(li);
  }
}

async function deleteFile(filename) {
  try {
    const res = await fetch(`/api/files/${encodeURIComponent(filename)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete file');
    showToast(`Deleted "${filename}"`);
    await loadFiles();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function uploadFiles(fileListInput) {
  const files = Array.from(fileListInput || []);
  if (files.length === 0) return;

  const formData = new FormData();
  for (const file of files) {
    formData.append('files', file);
  }

  progressSection.classList.remove('hidden');
  progressLabel.textContent = `Uploading ${files.length} file${files.length === 1 ? '' : 's'}...`;
  progressPercent.textContent = '0%';
  progressBar.style.width = '0%';

  const xhr = new XMLHttpRequest();
  xhr.open('POST', '/api/upload');

  xhr.upload.addEventListener('progress', (event) => {
    if (event.lengthComputable) {
      const percent = Math.round((event.loaded / event.total) * 100);
      progressPercent.textContent = `${percent}%`;
      progressBar.style.width = `${percent}%`;
    }
  });

  xhr.addEventListener('load', () => {
    setTimeout(() => {
      progressSection.classList.add('hidden');
    }, 500);

    try {
      const data = JSON.parse(xhr.responseText);
      if (xhr.status >= 200 && xhr.status < 300) {
        showToast(data.message || 'Upload complete');
        loadFiles();
      } else {
        showToast(data.error || 'Upload failed', 'error');
      }
    } catch {
      showToast('Unexpected server response', 'error');
    }
  });

  xhr.addEventListener('error', () => {
    progressSection.classList.add('hidden');
    showToast('Network error during upload', 'error');
  });

  xhr.send(formData);
  fileInput.value = '';
}

dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fileInput.click();
  }
});

fileInput.addEventListener('change', (e) => {
  uploadFiles(e.target.files);
});

dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('dragover');
});

dropzone.addEventListener('dragleave', () => {
  dropzone.classList.remove('dragover');
});

dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('dragover');
  if (e.dataTransfer?.files?.length) {
    uploadFiles(e.dataTransfer.files);
  }
});

refreshBtn.addEventListener('click', loadFiles);

loadFiles();
