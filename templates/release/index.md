---
# Copy this folder to src/releases/YYYY-MM-DD-short-name/ and put cover.jpg next to this file.
title: Release Title
codename: release title              # optional big glitch title
catalog: UNCVL002
type: ep                             # single | ep | album | compilation
status: upcoming                     # released | upcoming | planned
date: 2026-12-01
format: Digital Album
artist_line: Artist Name
artists: [artist-slug]               # file names in src/artists/
flavor: "breaks ⤬ core"              # free text, shown next to the release type
music_genres: [Breakcore]            # genre names from src/sound/genres
cover: cover.jpg
tracklist:
  - title: Track One
    duration: "04:08"
links:                               # any of: mirlo bandwagon subvert bandcamp soundcloud artcore audius distrosub itchio
  mirlo: https://mirlo.space/uncivilization/release/...
  bandcamp: https://uncivilization.bandcamp.com/album/...
database_links:                      # shown as "listed on"
  - name: MusicBrainz
    url: https://musicbrainz.org/release/...
mirlo_id: "2886"                     # the number after trackGroup/ in Mirlo's embed code
text_en: |
  About the release.
credits: |
  Mastered by ...
credits_tr: |
  Mastering: ...
---
