const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Storage untuk gambar (foto pasangan & galeri)
const imageStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'undiangan/images',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ quality: 'auto', fetch_format: 'auto' }],
  },
});

// Storage untuk audio (musik latar)
const audioStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'undiangan/audio',
    allowed_formats: ['mp3', 'wav'],
    resource_type: 'video', // Cloudinary pakai resource_type 'video' untuk audio
  },
});

const uploadImage = multer({
  storage: imageStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Upload dokumen Excel tetap pakai memoryStorage karena hanya diproses, tidak disimpan
const uploadDocument = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = file.originalname.split('.').pop().toLowerCase();
    if (['xlsx', 'xls', 'csv'].includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed'));
    }
  },
});

const uploadAudio = multer({
  storage: audioStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

module.exports = uploadImage;
module.exports.uploadImage = uploadImage;
module.exports.uploadDocument = uploadDocument;
module.exports.uploadAudio = uploadAudio;
module.exports.cloudinary = cloudinary;
