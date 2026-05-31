import Note from '../models/Note.js';
import cloudinary from '../config/cloudinary.js';
import PDFDocument from 'pdfkit';

/**
 * Helper to upload a buffer to Cloudinary using streams
 */
const uploadToCloudinary = (buffer, resourceType = 'auto') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'notes_villa',
        resource_type: resourceType,
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve(result);
      }
    );
    uploadStream.end(buffer);
  });
};

/**
 * Helper to generate a styled PDF buffer from typed content using PDFKit
 */
const generatePdfFromText = (title, subject, semester, content) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      // Header Banner
      doc.fillColor('#1e3a8a').fontSize(26).text(title.toUpperCase(), { align: 'center' });
      doc.moveDown(0.3);

      // Metadata Info
      doc.fillColor('#4b5563').fontSize(12).text(`Subject: ${subject}   |   Semester: ${semester}`, { align: 'center' });
      doc.moveDown(0.8);

      // Divider Line
      doc.strokeColor('#d1d5db').lineWidth(1.5).moveTo(50, doc.y).lineTo(562, doc.y).stroke();
      doc.moveDown(1.5);

      // Main Text Content
      doc.fillColor('#1f2937').fontSize(14).text(content, {
        align: 'justify',
        lineGap: 6,
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * @desc    Upload / Create a new Note (PDF / Image / Typed with automation)
 * @route   POST /api/notes
 * @access  Private (Admin only)
 */
export const uploadNote = async (req, res, next) => {
  try {
    const { title, subject, semester, type, content, price } = req.body;

    if (!title || !subject || !semester || !type) {
      return res.status(400).json({
        status: 'error',
        message: 'Title, subject, semester, and type are required.',
      });
    }

    let fileUrl = '';
    let finalContent = content || '';

    if (type === 'pdf' || type === 'image') {
      // Direct File Upload handling
      if (!req.file) {
        return res.status(400).json({
          status: 'error',
          message: `A file must be uploaded for notes of type: ${type}`,
        });
      }

      // Upload file buffer to Cloudinary (use 'raw' for non-media document formats like docx, xlsx, pptx, txt)
      const isMedia = req.file.mimetype === 'application/pdf' || req.file.mimetype.startsWith('image/');
      const resourceType = isMedia ? 'auto' : 'raw';

      const cloudinaryResult = await uploadToCloudinary(req.file.buffer, resourceType);
      fileUrl = cloudinaryResult.secure_url;
    } else if (type === 'typed') {
      // Dynamic PDF Generation handling
      if (!content || content.trim().length === 0) {
        return res.status(400).json({
          status: 'error',
          message: 'Content is required for typed notes.',
        });
      }

      // Generate PDF buffer
      const pdfBuffer = await generatePdfFromText(title, subject, semester, content);

      // Upload generated PDF buffer to Cloudinary as raw/document
      const cloudinaryResult = await uploadToCloudinary(pdfBuffer, 'raw');
      fileUrl = cloudinaryResult.secure_url;
    } else {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid note type. Must be pdf, image, or typed.',
      });
    }

    // Save Note to MongoDB
    const note = await Note.create({
      title,
      subject,
      semester,
      type,
      fileUrl,
      content: type === 'typed' ? finalContent : undefined,
      price: price ? Number(price) : 0,
    });

    res.status(201).json({
      success: true,
      status: 'success',
      note,
      data: note,
    });
  } catch (error) {
    next(error);
  }
};

// Alias to maintain compatibility with previous plans
export const createNote = uploadNote;

/**
 * @desc    Get all notes (with search query & parameter filtering)
 * @route   GET /api/notes
 * @access  Public
 */
export const getAllNotes = async (req, res, next) => {
  try {
    const { search, subject, semester, type } = req.query;
    let query = {};

    // Apply text search index
    if (search) {
      query.$text = { $search: search };
    }

    // Apply exact matches
    if (subject) query.subject = subject;
    if (semester) query.semester = semester;
    if (type) query.type = type;

    const notes = await Note.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      status: 'success',
      results: notes.length,
      data: notes,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single note by ID
 * @route   GET /api/notes/:id
 * @access  Public
 */
export const getNoteById = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ status: 'error', message: 'Note not found' });
    }

    res.status(200).json({
      status: 'success',
      data: note,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a note by ID
 * @route   PUT /api/notes/:id
 * @access  Private (Admin only)
 */
export const updateNote = async (req, res, next) => {
  try {
    const { title, subject, semester, type, fileUrl, content, price } = req.body;

    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ status: 'error', message: 'Note not found' });
    }

    // Update note fields
    note.title = title !== undefined ? title : note.title;
    note.subject = subject !== undefined ? subject : note.subject;
    note.semester = semester !== undefined ? semester : note.semester;
    note.type = type !== undefined ? type : note.type;
    note.fileUrl = fileUrl !== undefined ? fileUrl : note.fileUrl;
    note.content = content !== undefined ? content : note.content;
    note.price = price !== undefined ? price : note.price;

    const updatedNote = await note.save();

    res.status(200).json({
      status: 'success',
      data: updatedNote,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a note by ID
 * @route   DELETE /api/notes/:id
 * @access  Private (Admin only)
 */
export const deleteNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ status: 'error', message: 'Note not found' });
    }

    await note.deleteOne();

    res.status(200).json({
      status: 'success',
      message: 'Note deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
