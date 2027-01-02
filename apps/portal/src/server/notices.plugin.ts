/* Runs once when the portal's server starts (see vite.config.ts). */
import { startNotices } from "./notices.server";

export default () => startNotices();
