import React, { useState, useEffect } from "react";
import styles from "./App.module.css";
import SearchBar from "./components/SearchBar/SearchBar";
import SearchResults from "./components/SearchResults/SearchResults";
import Playlist from "./components/Playlist/Playlist";
import Spotify from "./util/Spotify";

function App() {
  const [searchResults, setSearchResults] = useState([
    //{ id: 1, name: "Song One", artist: "Artist A", album: "Album X", uri: "spotify:track:1" },
    //{ id: 2, name: "Song Two", artist: "Artist B", album: "Album Y", uri: "spotify:track:2" },
  ]);
  const [playlistName, setPlaylistName] = useState("New Playlist");
  const [playlistTracks, setPlaylistTracks] = useState([
    //{ id: 3, name: "Song Three", artist: "Artist C", album: "Album Z", uri: "spotify:track:3" },
  ]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // เรียก getAccessToken ครั้งเดียวตอนโหลด App, hydrate persisted data และ restore search
  useEffect(() => {
    (async () => {
      console.log("App loaded — checking access token / handling redirect callback");
      try {
        await Spotify.handleRedirectCallback();
      } catch (e) {
        console.error("Error handling redirect callback:", e);
      }
      const token = Spotify.getAccessToken();
      if (token) {
        // Log when we detect a valid access token / connection to Spotify
        console.log("Connected to Spotify — access token present");
      }

      // hydrate persisted playlist
      const savedTracks = sessionStorage.getItem('jammming_playlist_tracks');
      const savedName = sessionStorage.getItem('jammming_playlist_name');
      let persistedTracks = [];
      if (savedTracks) {
        try { persistedTracks = JSON.parse(savedTracks); setPlaylistTracks(persistedTracks); } catch (e) { console.warn(e); }
      }
      if (savedName) setPlaylistName(savedName);

      // restore last search if any
      const last = sessionStorage.getItem('jammming_last_search');
      if (last) {
        setSearchTerm(last);
        // perform search after short delay to ensure app ready
        setTimeout(() => {
          Spotify.search(last)
              .then((tracks) => {
                // Dev helper: list tracks that have preview URLs so testers can click Play
                try {
                  const previewable = tracks.filter(t => t.previewUrl);
                  console.log(`Found ${previewable.length} previewable tracks (restored search):`, previewable.map(t => ({ id: t.id, name: t.name, previewUrl: t.previewUrl })));
                } catch (e) {}
                const filtered = tracks.filter(t => !persistedTracks.find(p => p.id === t.id));
                setSearchResults(filtered);
              })
            .catch((err) => console.error('Spotify search error:', err));
        }, 250);
        sessionStorage.removeItem('jammming_last_search');
      }
    })();
  }, []);

  const addTrack = (track) => {
    if (playlistTracks.find((saved) => saved.id === track.id)) return;
    setPlaylistTracks([...playlistTracks, track]);
  };

  const removeTrack = (track) => {
    setPlaylistTracks(playlistTracks.filter((saved) => saved.id !== track.id));
  };

  const handleNameChange = (name) => setPlaylistName(name);

  const savePlaylist = () => {
    const trackUris = playlistTracks.map((track) => track.uri);
    setIsSaving(true);
    Spotify.savePlaylist(playlistName, trackUris)
      .then(() => {
        setPlaylistName("New Playlist");
        setPlaylistTracks([]);
      })
      .catch((err) => console.error('Save playlist failed', err))
      .finally(() => setIsSaving(false));
  };

  const search = (term) => {
    const effective = term || searchTerm;
    const token = Spotify.getAccessToken();
    if (!token) {
      console.log("No access token present — starting authorization");
      // persist current term so we can restore after redirect
      if (effective) sessionStorage.setItem('jammming_last_search', effective);
      Spotify.authorize();
      return;
    }

    Spotify.search(effective)
      .then((tracks) => {
        // Dev helper: show which tracks have preview URLs so you can test the Play button
        try {
          const previewable = tracks.filter(t => t.previewUrl);
          console.log(`Found ${previewable.length} previewable tracks:`, previewable.map(t => ({ id: t.id, name: t.name, previewUrl: t.previewUrl })));
        } catch (e) {}
        // filter out tracks already in playlist
        const filtered = tracks.filter(t => !playlistTracks.find(p => p.id === t.id));
        setSearchResults(filtered);
      })
      .catch((err) => console.error("Spotify search error:", err));
  };

  // persist playlist changes
  useEffect(() => {
    try { sessionStorage.setItem('jammming_playlist_tracks', JSON.stringify(playlistTracks)); } catch (e) {}
  }, [playlistTracks]);

  useEffect(() => {
    try { sessionStorage.setItem('jammming_playlist_name', playlistName); } catch (e) {}
  }, [playlistName]);

  return (
    <div>
      <h1>
        Ja<span className={styles.highlight}>mmm</span>ing 🎧
      </h1>
      <div className={styles.App}>
        <div className={styles.SearchBar}>
          <SearchBar term={searchTerm} onTermChange={setSearchTerm} onSearch={search}/>
          {/* Connect button hidden as requested */}
          <></>
        </div>
        <div className={styles["App-playlist"]}>
          <SearchResults tracks={searchResults} onAdd={addTrack} />
          <Playlist
            name={playlistName}
            tracks={playlistTracks}
            onNameChange={handleNameChange}
            onRemove={removeTrack}
            onSave={savePlaylist}
            isSaving={isSaving}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
