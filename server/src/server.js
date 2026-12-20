import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`QueueLess API listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start QueueLess server:", err.message);
    process.exit(1);
  }
}

start();
