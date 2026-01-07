/**
 * Seed script to create a notification session
 *
 * Usage: bun run src/scripts/seed-session.ts [room_id]
 *
 * Arguments:
 *   room_id - The Qontak room ID (required for Qontak provider to work)
 *
 * Example:
 *   bun run src/scripts/seed-session.ts abc123-room-id-from-qontak
 */

import mongoose from 'mongoose';
import { loadConfig, getConfig } from '../config';
import { connectToDatabase } from '../database';
import { getSessionModel } from '../modules/sessions/session.model';

const TENANT = 'kawalu';
const PHONE_NUMBER = '6287839599060';

// Get room_id from command line argument
const roomId = process.argv[2];

if (!roomId) {
  console.error('Error: room_id is required!');
  console.error('');
  console.error('Usage: bun run src/scripts/seed-session.ts <room_id>');
  console.error('');
  console.error('The room_id must be a valid Qontak room ID.');
  console.error('You can get this from:');
  console.error('  1. Qontak webhook when user sends a message');
  console.error('  2. Qontak dashboard under conversation rooms');
  process.exit(1);
}

interface SeedSessionData {
  phone_number: string;
  room_id: string;
  valid_until: Date;
}

// Session data to seed
const SESSION_DATA: SeedSessionData = {
  phone_number: PHONE_NUMBER,
  room_id: roomId,
  valid_until: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
};

async function seedSession() {
  try {
    console.log('Starting session seed script...');

    // Load configuration
    loadConfig();
    const config = getConfig();

    // Connect to database
    await connectToDatabase();
    console.log('Connected to database');

    // Get session model
    const SessionModel = getSessionModel();

    // Check if session already exists
    const existing = await SessionModel.findOne({
      phone_number: SESSION_DATA.phone_number,
      tenant_id: TENANT,
    });

    if (existing) {
      // Update existing session
      await SessionModel.updateOne(
        { _id: existing._id },
        {
          $set: {
            whatsapp: {
              room_id: SESSION_DATA.room_id,
              valid_until: SESSION_DATA.valid_until,
            },
          },
        }
      );
      console.log(`Updated existing session for ${SESSION_DATA.phone_number}`);
      console.log(`  Room ID: ${SESSION_DATA.room_id}`);
      console.log(`  Valid Until: ${SESSION_DATA.valid_until.toISOString()}`);
    } else {
      // Create new session
      const session = await SessionModel.create({
        phone_number: SESSION_DATA.phone_number,
        tenant_id: TENANT,
        whatsapp: {
          room_id: SESSION_DATA.room_id,
          valid_until: SESSION_DATA.valid_until,
        },
      });
      console.log(`Created new session for ${SESSION_DATA.phone_number}`);
      console.log(`  ID: ${session._id}`);
      console.log(`  Room ID: ${SESSION_DATA.room_id}`);
      console.log(`  Valid Until: ${SESSION_DATA.valid_until.toISOString()}`);
    }

    // Output summary
    console.log('\n========================================');
    console.log('SESSION SEED SUMMARY');
    console.log('========================================');
    console.log(`Phone Number: ${SESSION_DATA.phone_number}`);
    console.log(`Tenant: ${TENANT}`);
    console.log(`Room ID: ${SESSION_DATA.room_id}`);
    console.log(`Valid Until: ${SESSION_DATA.valid_until.toISOString()}`);
    console.log('========================================\n');

    console.log('Session seed completed successfully!');
  } catch (error) {
    console.error('Error seeding session:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from database');
  }
}

// Run the seed
seedSession();
