import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setConcurrency(1); // parallel software-GL tabs drop 3D frames
Config.setChromiumOpenGlRenderer("swangle"); // three.js without a GPU
if (process.env.CHROME_PATH) Config.setBrowserExecutable(process.env.CHROME_PATH);
