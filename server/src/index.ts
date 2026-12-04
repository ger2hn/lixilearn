import { app } from "./app";
import { env } from "./config/env";

app.listen(env.port, () => {
  console.log(`LixiLearn server listening on port ${env.port}`);
});
