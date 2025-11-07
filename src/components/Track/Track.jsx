import React, { useState, useEffect, useRef } from "react";
import styles from "./Track.module.css";

function Track({ track, onAdd, onRemove, isRemoval }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        try { audioRef.current.pause(); } catch (e) {}
        audioRef.current = null;
      }
    };
  }, []);

  const stopOtherPreviews = () => {
    try {
      if (window.__jammming_audio && window.__jammming_audio !== audioRef.current) {
        window.__jammming_audio.pause();
        window.__jammming_audio = null;
      }
    } catch (e) {}
  };

  const togglePreview = () => {
    if (!track.previewUrl) return;
    stopOtherPreviews();
    if (!audioRef.current) {
      const a = new Audio(track.previewUrl);
      audioRef.current = a;
      window.__jammming_audio = a;
      a.play().then(() => setIsPlaying(true)).catch(() => {});
      a.onended = () => {
        setIsPlaying(false);
        if (window.__jammming_audio === a) window.__jammming_audio = null;
        audioRef.current = null;
      };
    } else {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
        if (window.__jammming_audio === audioRef.current) window.__jammming_audio = null;
      } else {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
        window.__jammming_audio = audioRef.current;
      }
    }
  };

  const handleAdd = () => {
    console.log("Adding track:", track);
    onAdd && onAdd(track);
  };

  const handleRemove = () => {
    console.log("Removing track:", track);
    onRemove && onRemove(track);
  };

  return (
    <div className={styles.Track}>
      <div className={styles["Track-information"]}>
        <h3>{track.name}</h3>
        <p>
          {track.artist} | {track.album}
        </p>
      </div>

      {track.previewUrl && (
        <button onClick={togglePreview} className={styles["Track-preview"]}>
          {isPlaying ? "Pause" : "Play"}
        </button>
      )}

      <button
        className={styles["Track-action"]}
        onClick={isRemoval ? handleRemove : handleAdd}
      >
        {isRemoval ? "–" : "+"}
      </button>
    </div>
  );
}

export default Track;
