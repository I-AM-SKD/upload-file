require('dotenv').config();
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT;
const UPLOAD_DIR = process.env.UPLOAD_DIR;

// Ensure the target directory exists on startup
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/**
 * Sanitize a filename and avoid overwriting existing files by appending
 * a counter suffix when a collision occurs.
 */
function getUniqueFilename(originalName) {
  const baseName = path.basename(originalName).replace(/[\x00-\x1f<>:"/\\|?*]+/g, '_') || 'uploaded-file';
  const ext = path.extname(baseName);
  const nameWithoutExt = path.basename(baseName, ext);

  let candidate = baseName;
  let counter = 1;
  while (fs.existsSync(path.join(UPLOAD_DIR, candidate))) {
    candidate = `${nameWithoutExt}-${counter}${ext}`;
    counter += 1;
  }
  return candidate;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    cb(null, getUniqueFilename(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500 MB per file
  },
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/config', (_req, res) => {
  res.json({ uploadDir: UPLOAD_DIR });
});

app.get('/api/files', async (_req, res) => {
  try {
    await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
    const entries = await fs.promises.readdir(UPLOAD_DIR, { withFileTypes: true });
    const files = await Promise.all(
      entries
        .filter((entry) => entry.isFile())
        .map(async (entry) => {
          const fullPath = path.join(UPLOAD_DIR, entry.name);
          const stats = await fs.promises.stat(fullPath);
          return {
            name: entry.name,
            size: stats.size,
            modifiedAt: stats.mtime.toISOString(),
          };
        })
    );

    files.sort((a, b) => new Date(b.modifiedAt) - new Date(a.modifiedAt));
    res.json({ files, uploadDir: UPLOAD_DIR });
  } catch (err) {
    res.status(500).json({ error: 'Failed to list files', details: err.message });
  }
});

app.post('/api/upload', upload.array('files', 20), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No files were uploaded.' });
  }

  const saved = req.files.map((file) => ({
    name: file.filename,
    originalName: file.originalname,
    size: file.size,
    path: file.path,
  }));

  res.status(201).json({
    message: `Saved ${saved.length} file${saved.length === 1 ? '' : 's'} successfully.`,
    files: saved,
  });
});

app.delete('/api/files/:filename', async (req, res) => {
  const safeName = path.basename(req.params.filename);
  const targetPath = path.resolve(UPLOAD_DIR, safeName);

  if (!targetPath.startsWith(path.resolve(UPLOAD_DIR) + path.sep)) {
    return res.status(400).json({ error: 'Invalid filename.' });
  }

  try {
    await fs.promises.unlink(targetPath);
    res.json({ message: `Deleted ${safeName}` });
  } catch (err) {
    if (err.code === 'ENOENT') {
      return res.status(404).json({ error: 'File not found.' });
    }
    res.status(500).json({ error: 'Failed to delete file.', details: err.message });
  }
});

// Handle multer and unexpected errors as JSON
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: err.message || 'Internal server error' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`File Uploader running at http://localhost:${PORT}`);
    console.log(`Saving uploaded files to: ${UPLOAD_DIR}`);
  });
}

module.exports = app;
