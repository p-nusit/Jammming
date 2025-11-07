import React from "react";
import Track from "../Track/Track";
import styles from "./Tracklist.module.css";

function Tracklist({ tracks = [], onAdd, onRemove, isRemoval }) {

if (!tracks.length) {
    return <p className={styles.p}>No tracks to display.</p>;
  }

  return (
    <div>
      {tracks.map((track) => (
        <Track 
          key={track.id} 
          track={track} 
          onAdd={onAdd} 
          onRemove={onRemove}
          isRemoval={isRemoval}
          />
      ))}
    </div>
  );
}

export default Tracklist;
