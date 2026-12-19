import type { Track } from "./library";
import { albumKey, albumOrder, groupAlbums, playsKey } from "./library-model";

// The worker sends back display rows and an internal list of store keys.
// Neither a cover template nor a raw group key goes to the companion.
export function exportLibrary(songs: string, version: string) {
  const tracks: Track[] = songs ? songs.split("\n").map((s) => JSON.parse(s)) : [];
  const groups = groupAlbums(tracks);
  const index = new Map(groups.map((g, i) => [g.key, i]));
  const members = groups.map((): Track[] => []);
  const id = (i: number) => `saved-album:${version}:${i}`;
  const rows: object[] = tracks.map((t) => {
    const i = index.get(albumKey(t))!;
    if (!playsKey(t)) throw new Error("Missing library song ID");
    members[i].push(t);
    return { kind: "song", id: `song:${playsKey(t)}`, title: t.title, artist: t.artistName,
      album: t.albumName, albumId: id(i) };
  });
  groups.forEach((g, i) => rows.push({ kind: "album", id: id(i), title: g.name, artist: g.artist, count: g.count }));
  return { rows, albums: members.map((ts) => albumOrder(ts).map(playsKey)) };
}
