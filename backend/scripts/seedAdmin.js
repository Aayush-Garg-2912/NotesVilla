import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Admin from '../models/Admin.js';

dotenv.config();

const seedAdmin = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/notesvilla';
    console.log(`[Seed] Connecting to MongoDB: ${mongoUri}`);
    await mongoose.connect(mongoUri);

    // Check if an admin already exists (MERN Single-Admin Marketplace constraint)
    const adminExists = await Admin.findOne();
    if (adminExists) {
      console.log('[Seed] Admin account already exists. Seeding skipped.');
      process.exit(0);
    }

    const email = 'aayush@admin.com';
    const password = 'Admin@Aayush2026';

    // The Admin model contains a pre-save hook that automatically hashes the password using bcryptjs
    await Admin.create({
      email,
      password,
    });

    console.log('\n==================================================');
    console.log('ADMIN ACCOUNT CREATED SUCCESSFULLY!');
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log('==================================================\n');

    process.exit(0);
  } catch (error) {
    console.error(`[Seed Error] Seeding failed: ${error.message}`);
    process.exit(1);
  }
};

seedAdmin();
