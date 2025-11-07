import React from "react";
import styles from "./SearchBar.module.css";

function SearchBar({ term, onTermChange, onSearch }) {
  const handleTermChange = (e) => onTermChange(e.target.value);
  const searchSpotify = () => {
    if ((term || "").trim()) onSearch(term);
  };

  const handleKeyPress = (e) => e.key === "Enter" && searchSpotify();

  return (
    <div className={styles.SearchBar}>
      <input
        placeholder="Enter A Song, Album, or Artist"
        value={term}
        onChange={handleTermChange}
        onKeyDown={handleKeyPress}
      />
      <button className={styles.SearchButton} onClick={searchSpotify}>
        SEARCH
      </button>
    </div>
  );
}

export default SearchBar;
