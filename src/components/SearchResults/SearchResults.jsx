import React from "react";
import styles from "./SearchResults.module.css";
import Tracklist from "../Tracklist/Tracklist";

function SearchResults({ tracks, onAdd }) {
  return (
    <div className={styles.SearchResults}>
      <h2>Results</h2>
      {tracks.length > 0 ? (
        <Tracklist tracks={tracks} onAdd={onAdd} isRemoval={false} />
      ) : (
        <p className={styles.p}>No tracks found. Try searching for a song, artist, or album!</p>
      )}
    </div>
  );
}

export default SearchResults;
