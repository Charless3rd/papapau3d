const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('papaPauDesktop', {
  isDesktop: true,
  platform: process.platform,
});
