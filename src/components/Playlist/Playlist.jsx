import React from "react";
import styles from "./Playlist.module.css";
import Tracklist from "../Tracklist/Tracklist";
import Spotify from "../../util/Spotify";

function Playlist({ name, tracks, onNameChange, onRemove, isSaving }) {
  const handleChange = (e) => onNameChange(e.target.value);

  const handleSave = () => {
    // Collect the URIs of all tracks in the playlist
    const trackUris = tracks.map((track) => track.uri);

    // Save playlist to Spotify
    Spotify.savePlaylist(name, trackUris).then(() => {
      // Optionally, reset playlist in your app
      onNameChange("New Playlist"); // Reset name
      // You might also clear tracks if you pass a setter from App.jsx
      // For example: setPlaylistTracks([]) in App.jsx
    });
  };

  return (
    <div className={styles.Playlist}>
      <input value={name} onChange={handleChange} placeholder="Enter playlist name" onFocus={(e) => e.target.select()} />
      <Tracklist tracks={tracks} onRemove={onRemove} isRemoval={true} />
      <button className={styles["Playlist-save"]} onClick={handleSave} disabled={isSaving}>
        {isSaving ? "Saving..." : "Save To Spotify"}
      </button>
    </div>
  );
}

export default Playlist;
