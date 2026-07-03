import bcrypt from 'bcryptjs';
import { pool } from '../config/db';
import dotenv from 'dotenv';
dotenv.config();

const doctors = [
  {
    name: 'Dr. Priya Sharma',
    email: 'priya.sharma@healthcare.com',
    phone: '9876543210',
    specialisation: 'Cardiology',
    slot_duration: 30,
    work_start: '09:00',
    work_end: '17:00',
    work_days: [1, 2, 3, 4, 5],
    bio: 'Senior cardiologist with 12 years of experience in interventional cardiology.',
  },
  {
    name: 'Dr. Arjun Mehta',
    email: 'arjun.mehta@healthcare.com',
    phone: '9876543211',
    specialisation: 'Neurology',
    slot_duration: 45,
    work_start: '10:00',
    work_end: '18:00',
    work_days: [1, 2, 3, 4, 5],
    bio: 'Neurologist specialising in migraines, epilepsy, and stroke management.',
  },
  {
    name: 'Dr. Sneha Patel',
    email: 'sneha.patel@healthcare.com',
    phone: '9876543212',
    specialisation: 'Dermatology',
    slot_duration: 20,
    work_start: '09:00',
    work_end: '14:00',
    work_days: [1, 2, 3, 4, 6], // Mon–Thu + Sat
    bio: 'Dermatologist with expertise in skin disorders, acne treatment, and cosmetic procedures.',
  },
  {
    name: 'Dr. Rahul Verma',
    email: 'rahul.verma@healthcare.com',
    phone: '9876543213',
    specialisation: 'Orthopedics',
    slot_duration: 30,
    work_start: '08:00',
    work_end: '16:00',
    work_days: [1, 2, 3, 4, 5],
    bio: 'Orthopedic surgeon specialising in joint replacement and sports injuries.',
  },
  {
    name: 'Dr. Kavitha Nair',
    email: 'kavitha.nair@healthcare.com',
    phone: '9876543214',
    specialisation: 'Pediatrics',
    slot_duration: 20,
    work_start: '09:00',
    work_end: '17:00',
    work_days: [1, 2, 3, 4, 5, 6], // Mon–Sat
    bio: 'Paediatrician with 8 years of experience in child health, vaccinations, and growth monitoring.',
  },
];

const patients = [
  { name: 'Rahul Kumar',   email: 'rahul@patient.com',   phone: '9111111111' },
  { name: 'Ananya Singh',  email: 'ananya@patient.com',  phone: '9222222222' },
  { name: 'Vikram Gupta',  email: 'vikram@patient.com',  phone: '9333333333' },
];

async function seed() {
  const client = await pool.connect();
  const password = await bcrypt.hash('Doctor@1234', 12);
  const patientPass = await bcrypt.hash('Patient@1234', 12);

  try {
    await client.query('BEGIN');

    console.log('Seeding admin...');
    await client.query(`
      INSERT INTO users (name, email, password, role, phone)
      VALUES ('Admin User', 'admin@healthcare.com', $1, 'admin', '9000000000')
      ON CONFLICT (email) DO NOTHING
    `, [await bcrypt.hash('Admin@1234', 12)]);

    console.log('Seeding doctors...');
    for (const doc of doctors) {
      // Insert user
      const userRes = await client.query(`
        INSERT INTO users (name, email, password, role, phone)
        VALUES ($1, $2, $3, 'doctor', $4)
        ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
        RETURNING id
      `, [doc.name, doc.email, password, doc.phone]);

      const userId = userRes.rows[0].id;

      // Insert doctor profile
      await client.query(`
        INSERT INTO doctors (user_id, specialisation, slot_duration, work_start, work_end, work_days, bio)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (user_id) DO UPDATE SET
          specialisation = EXCLUDED.specialisation,
          bio = EXCLUDED.bio
      `, [userId, doc.specialisation, doc.slot_duration, doc.work_start, doc.work_end, doc.work_days, doc.bio]);

      console.log(`  ✓ ${doc.name} (${doc.specialisation})`);
    }

    console.log('Seeding patients...');
    for (const p of patients) {
      await client.query(`
        INSERT INTO users (name, email, password, role, phone)
        VALUES ($1, $2, $3, 'patient', $4)
        ON CONFLICT (email) DO NOTHING
      `, [p.name, p.email, patientPass, p.phone]);
      console.log(`  ✓ ${p.name}`);
    }

    await client.query('COMMIT');

    console.log('\n✅ Seed complete!\n');
    console.log('─────────────────────────────────────────');
    console.log('ADMIN');
    console.log('  email:    admin@healthcare.com');
    console.log('  password: Admin@1234');
    console.log('');
    console.log('DOCTORS (all use password: Doctor@1234)');
    doctors.forEach(d => console.log(`  ${d.email}`));
    console.log('');
    console.log('PATIENTS (all use password: Patient@1234)');
    patients.forEach(p => console.log(`  ${p.email}`));
    console.log('─────────────────────────────────────────');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(() => process.exit(1));
