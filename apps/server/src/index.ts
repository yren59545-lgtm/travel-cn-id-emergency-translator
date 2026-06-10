import { createApp } from "./app.js";

const app = createApp();
const port = Number(process.env.SERVER_PORT ?? 8787);

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
