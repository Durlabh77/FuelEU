import dotenv from "dotenv";
import { createApp } from "./app";

dotenv.config();

const port = Number(process.env.PORT ?? 4000);
createApp().listen(port, () => {
  console.log(`Backend running on http://localhost:${port}`);
});
