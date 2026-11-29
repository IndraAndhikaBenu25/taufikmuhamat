import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("swangle"); // three.js without a GPU
if (process.env.CHROME_PATH) Config.setBrowserExecutable(process.env.CHROME_PATH);
