import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a note title'],
      trim: true,
    },
    subject: {
      type: String,
      required: [true, 'Please specify the subject'],
      trim: true,
    },
    semester: {
      type: String,
      required: [true, 'Please specify the semester'],
      trim: true,
    },
    type: {
      type: String,
      required: [true, 'Please specify the note type'],
      enum: {
        values: ['pdf', 'image', 'typed'],
        message: '{VALUE} is not a valid note type',
      },
    },
    fileUrl: {
      type: String,
      required: [
        function () {
          return this.type === 'pdf' || this.type === 'image';
        },
        'File URL is required for PDF or Image notes',
      ],
      trim: true,
    },
    content: {
      type: String,
      required: [
        function () {
          return this.type === 'typed';
        },
        'Content text is required for typed notes',
      ],
    },
    price: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Price cannot be negative'],
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt fields
  }
);

// Create compound index for search optimization on title and subject
noteSchema.index({ title: 'text', subject: 'text' });

const Note = mongoose.model('Note', noteSchema);

export default Note;
