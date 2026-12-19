import { exportLibrary } from "./library-export";

self.onmessage = ({ data }) => {
  try {
    self.postMessage(exportLibrary(data.songs, data.version));
  } catch {
    self.postMessage({ error: "Cannot group the saved library." });
  }
};
