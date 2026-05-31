import multer from 'multer';

// Use memory storage to store files temporarily in memory as Buffers
const storage = multer.memoryStorage();

// File filter to allow only PDFs and Images
const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf' || file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF and Image files are allowed!'), false);
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // Limit file size to 10MB
  },
});

// Middleware for a single file upload targeting the 'file' field
export const uploadFile = upload.single('file');
