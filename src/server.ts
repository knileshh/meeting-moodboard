import { createApp } from "./app.js";

const PORT = Number(process.env.PORT ?? 3000);

const app = createApp();

app.listen(PORT, () => {
  console.log(`Privacy-First Meeting Moodboard server listening on port ${PORT}`);
});
