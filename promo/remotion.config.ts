import {Config} from '@remotion/cli/config';

// 本机已有 chromium，直接复用，避免 Remotion 再下载一份 headless shell
Config.setBrowserExecutable('/usr/bin/chromium');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
Config.setConcurrency(4);
