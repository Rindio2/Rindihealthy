import dotenv from "dotenv";

// Local profile commands use Node's --env-file. Production keeps loading
// backend/.env (or container variables) through dotenv for backward compatibility.
if (process.env.BACKEND_ENV_LOADED !== "1") {
  dotenv.config();
}
