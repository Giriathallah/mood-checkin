import { env } from "./config/env.js";
import { app } from "./app.js";
app.listen(env.PORT, () => {
    console.log(`Mood Check-In API listening on :${env.PORT}`);
});
