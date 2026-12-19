import test from "node:test";
import assert from "node:assert/strict";
import { exportLibrary } from "../src/library-export";

test("saved groups keep editions separate, hide artwork and follow disc order", () => {
  const song = (catalogId: string, artistName: string, cover: string, discNumber: number) =>
    JSON.stringify({ catalogId, artistName, title: catalogId, albumName: "Same",
      artwork: { urlTemplate: cover }, discNumber, albumArtist: "Band", trackNumber: 1 });
  const result = exportLibrary([song("2","Guest","private-A",2),song("1","Band","private-A",1),
    song("3","Band","private-B",1)].join("\n"),"s.2");
  assert.deepEqual(result.albums, [["1","2"],["3"]]);
  assert.deepEqual(result.rows[3], { kind:"album", id:"saved-album:s.2:0", title:"Same", artist:"Band", count:2 });
  assert.ok(!JSON.stringify(result).includes("private"));
  assert.deepEqual(exportLibrary("", "s.1"), { rows: [], albums: [] });
});

test("uploaded tracks group by library album even with different signed covers", () => {
  const songs = ["i.1","i.2"].map(libraryId => JSON.stringify({ libraryId, libraryAlbumId:"l.1",
    title:"Song", albumName:"Upload", artistName:libraryId,
    artwork:{ urlTemplate:"https://x.blobstore.apple.com/" + libraryId } }));
  const data = exportLibrary(songs.join("\n"), "s.1");
  assert.deepEqual(data.albums, [["i.1","i.2"]]);
  assert.ok(!JSON.stringify(data).includes("blobstore"));
});
