// ---------- Imports & setup ----------
// Import 3rd-party libraries used by this small server.
// - express: web framework for routing and serving HTTP
// - mongoose: ODM for talking to MongoDB using JS objects
// - dotenv: loads environment variables from a .env file into process.env
// - path: Node utility for file path manipulations
// - fileURLToPath: helper to derive __filename when using ESM modules
import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Load environment variables from a .env file (if present).
dotenv.config();

// Create the Express application and enable JSON body parsing.
const app = express();
app.use(express.json()); // parse application/json into req.body

// ---------- __dirname polyfill for ESM ----------
// When using ECMAScript modules (type: "module"), Node doesn't provide
// the traditional __filename/__dirname variables. We create equivalents
// using the fileURLToPath utility so we can reference files relative to
// this script (for static file serving, reading templates, etc.).
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---------- MongoDB connection & model ----------
// Build the MongoDB connection string. Prefer process.env.MONGODB_URI if set
// otherwise fall back to a local default that uses basic auth and a DB name.
// const MONGODB_URI = process.env.MONGODB_URI || "mongodb://admin:password@localhost:27017/profiledb?authSource=admin";

const DEFAULT_URI = "mongodb://admin:password@mongodb:27017/profiledb?authSource=admin";
const MONGODB_URI = process.env.MONGODB_URI || DEFAULT_URI;

try {
  await mongoose.connect(MONGODB_URI);
  console.log("✅ MongoDB connected");
} catch (err) {
  console.error("❌ MongoDB connection error:", err);
  process.exit(1); // exit app if DB fails
}

// Connect Mongoose to MongoDB. This returns a promise and we await it so
// the rest of the script runs after a successful connection (top-level await).
// await mongoose.connect(MONGODB_URI);

// Define a simple Profile schema with defaults. We disable versionKey
// to avoid Mongo adding an internal __v field and pin the collection name
// to "profile" for a single-document collection.
const profileSchema = new mongoose.Schema({
  name: { type: String, default: "Your Name" },
  email: { type: String, default: "you@example.com" },
  hobby: { type: String, default: "Coffee & Coding" }
}, { collection: "profile", versionKey: false });

// Create the Mongoose model used to read/update the single profile doc.
const Profile = mongoose.model("Profile", profileSchema);

// Seed the database with one empty profile document if none exists.
// This keeps the API simple — consumers can always expect a document.
let profile = await Profile.findOne();
if (!profile) profile = await Profile.create({});

// ---------- API endpoints ----------
// GET /api/profile - return the single profile document as JSON
app.get("/api/profile", async (_req, res) => {
  const p = await Profile.findOne();
  res.json(p);
});

// PUT /api/profile - update fields (name, email, hobby) on the profile
// The endpoint is forgiving: it only updates fields provided in the body.
app.put("/api/profile", async (req, res) => {
  const { name, email, hobby } = req.body;
  const p = await Profile.findOne();
  if (!p) return res.status(404).json({ error: "Profile not found" });
  if (name !== undefined) p.name = name;
  if (email !== undefined) p.email = email;
  if (hobby !== undefined) p.hobby = hobby;
  await p.save();
  res.json(p);
});

// ---------- Static UI serving ----------
// Serve files from the `public` folder (JS/CSS/assets). This allows the
// same server to host a single-page UI that talks to the /api endpoints.
app.use(express.static(path.join(__dirname, "public")));

// Fallback: for any other route, serve index.html so client-side routing
// in a single-page app works (typical SPA pattern).
app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ---------- Start server ----------
// Read port from environment or default to 3000. Start listening and log
// the local URL for convenience.
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
