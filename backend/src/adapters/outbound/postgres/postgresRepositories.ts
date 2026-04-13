import { Pool } from "pg";

export const createPool = () => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for postgres adapter");
  }
  return new Pool({ connectionString });
};

// NOTE: For this assignment, in-memory adapters are the default runtime choice.
// This file is included to show the outbound postgres adapter boundary for production wiring.
