import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { Counter } from "../models/Counter.js";
import { Organization } from "../models/Organization.js";
import { Service } from "../models/Service.js";
import { Token } from "../models/Token.js";
import { User } from "../models/User.js";
import { formatTokenNumber, getQueueDateKey } from "../utils/queueHelpers.js";

async function seed() {
  await connectDB();

  console.log("Clearing existing QueueLess demo data...");
  await Promise.all([
    User.deleteMany({}),
    Organization.deleteMany({}),
    Service.deleteMany({}),
    Counter.deleteMany({}),
    Token.deleteMany({}),
  ]);

  const organizations = await Organization.insertMany([
    {
      name: "City Hospital",
      category: "Hospital",
      prefix: "H",
      address: "MG Road, Bengaluru",
      description: "Multi-specialty outpatient clinics, diagnostics, and pharmacy counter.",
      isActive: true,
    },
    {
      name: "Metro National Bank",
      category: "Bank",
      prefix: "B",
      address: "Indiranagar 100ft Rd, Bengaluru",
      description: "Cash counter, account services, and loan advisory desk.",
      isActive: true,
    },
    {
      name: "Urban Edge Salon",
      category: "Salon",
      prefix: "S",
      address: "Koramangala 4th Block, Bengaluru",
      description: "Haircuts, styling, grooming, and express spa appointments.",
      isActive: true,
    },
    {
      name: "QuickFix Service Center",
      category: "Service Center",
      prefix: "SC",
      address: "Whitefield Main Rd, Bengaluru",
      description: "Laptop, smartphone, and appliance warranty repair desk.",
      isActive: true,
    },
  ]);

  const [hospital, bank, salon, serviceCenter] = organizations;

  const services = await Service.insertMany([
    {
      organizationId: hospital._id,
      name: "General Consultation",
      prefix: "H",
      avgDurationMinutes: 12,
      description: "Walk-in outpatient consultation with duty physician.",
    },
    {
      organizationId: hospital._id,
      name: "Blood Test & Lab",
      prefix: "HL",
      avgDurationMinutes: 8,
      description: "Sample collection and report verification.",
    },
    {
      organizationId: bank._id,
      name: "Cash & Deposit Counter",
      prefix: "B",
      avgDurationMinutes: 6,
      description: "Fast deposits, withdrawals, and passbook updates.",
    },
    {
      organizationId: bank._id,
      name: "Account & Loan Desk",
      prefix: "BL",
      avgDurationMinutes: 15,
      description: "KYC updates, new accounts, and loan consultations.",
    },
    {
      organizationId: salon._id,
      name: "Haircut & Styling",
      prefix: "S",
      avgDurationMinutes: 25,
      description: "Wash, precision cut, and blow dry styling.",
    },
    {
      organizationId: serviceCenter._id,
      name: "Device Diagnostics",
      prefix: "SC",
      avgDurationMinutes: 15,
      description: "Screen, battery, and software health inspection.",
    },
  ]);

  const [genConsult, bloodLab, cashCounter, , haircut] = services;

  const passwordHash = await bcrypt.hash("demo1234", 10);
  const users = await User.insertMany([
    {
      name: "QueueLess Admin",
      email: "admin@queueless.demo",
      passwordHash,
      role: "admin",
    },
    {
      name: "Hospital Staff Desk",
      email: "staff@queueless.demo",
      passwordHash,
      role: "staff",
      organizationId: hospital._id,
    },
    {
      name: "Aarti Customer",
      email: "customer@queueless.demo",
      passwordHash,
      role: "customer",
    },
    {
      name: "Rohan Verma",
      email: "rohan@queueless.demo",
      passwordHash,
      role: "customer",
    },
    {
      name: "Meera Nair",
      email: "meera@queueless.demo",
      passwordHash,
      role: "customer",
    },
  ]);

  const [, , customer1, customer2, customer3] = users;
  const today = getQueueDateKey();
  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60000);

  const sampleTokens = [
    // Hospital - General Consultation
    {
      tokenNumber: formatTokenNumber("H", 1),
      sequence: 1,
      queueDate: today,
      userId: customer2._id,
      organizationId: hospital._id,
      serviceId: genConsult._id,
      status: "completed",
      createdAt: minsAgo(48),
      calledAt: minsAgo(38),
      servedAt: minsAgo(38),
      completedAt: minsAgo(26),
    },
    {
      tokenNumber: formatTokenNumber("H", 2),
      sequence: 2,
      queueDate: today,
      userId: customer3._id,
      organizationId: hospital._id,
      serviceId: genConsult._id,
      status: "serving",
      createdAt: minsAgo(28),
      calledAt: minsAgo(6),
      servedAt: minsAgo(6),
    },
    {
      tokenNumber: formatTokenNumber("H", 3),
      sequence: 3,
      queueDate: today,
      userId: customer1._id,
      organizationId: hospital._id,
      serviceId: genConsult._id,
      status: "waiting",
      notes: "Follow-up prescription check",
      createdAt: minsAgo(14),
    },
    {
      tokenNumber: formatTokenNumber("H", 4),
      sequence: 4,
      queueDate: today,
      userId: customer2._id,
      organizationId: hospital._id,
      serviceId: genConsult._id,
      status: "waiting",
      createdAt: minsAgo(8),
    },
    // Hospital - Blood Test & Lab
    {
      tokenNumber: formatTokenNumber("HL", 1),
      sequence: 1,
      queueDate: today,
      userId: customer1._id,
      organizationId: hospital._id,
      serviceId: bloodLab._id,
      status: "completed",
      createdAt: minsAgo(90),
      calledAt: minsAgo(82),
      servedAt: minsAgo(82),
      completedAt: minsAgo(74),
    },
    // Bank - Cash Counter
    {
      tokenNumber: formatTokenNumber("B", 1),
      sequence: 1,
      queueDate: today,
      userId: customer3._id,
      organizationId: bank._id,
      serviceId: cashCounter._id,
      status: "skipped",
      createdAt: minsAgo(40),
      calledAt: minsAgo(30),
      completedAt: minsAgo(28),
    },
    {
      tokenNumber: formatTokenNumber("B", 2),
      sequence: 2,
      queueDate: today,
      userId: customer2._id,
      organizationId: bank._id,
      serviceId: cashCounter._id,
      status: "waiting",
      createdAt: minsAgo(10),
    },
    // Salon
    {
      tokenNumber: formatTokenNumber("S", 1),
      sequence: 1,
      queueDate: today,
      userId: customer1._id,
      organizationId: salon._id,
      serviceId: haircut._id,
      status: "cancelled",
      createdAt: minsAgo(120),
      completedAt: minsAgo(105),
    },
  ];

  await Token.insertMany(sampleTokens);

  await Counter.insertMany([
    { key: `${hospital._id}:${genConsult._id}:${today}`, seq: 4 },
    { key: `${hospital._id}:${bloodLab._id}:${today}`, seq: 1 },
    { key: `${bank._id}:${cashCounter._id}:${today}`, seq: 2 },
    { key: `${salon._id}:${haircut._id}:${today}`, seq: 1 },
  ]);

  console.log(
    `Seeded ${organizations.length} organizations, ${services.length} services, ${users.length} users, ${sampleTokens.length} tokens.`
  );
  console.log("Demo accounts (password: demo1234):");
  console.log("  admin@queueless.demo | staff@queueless.demo | customer@queueless.demo");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
