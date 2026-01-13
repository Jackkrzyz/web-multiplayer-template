import { listen } from "@colyseus/tools";

// Import arena config
import app from "../app.config.js";

// Create and listen on 2567 (or PORT environment variable.)
listen(app);
