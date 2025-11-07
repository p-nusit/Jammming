/*
Inside src/util/, create a file named Spotify.js.
This module will handle:
  - Storing the access token
  - Extracting it from the URL if present
  - Checking expiration
  - Redirecting the user to Spotify login if needed
*/

// src/util/Spotify.js
const clientId = process.env.REACT_APP_SPOTIFY_CLIENT_ID;
const redirectUri = process.env.REACT_APP_REDIRECT_URI; // e.g. http://127.0.0.1:3000/
const scopes = [
  "playlist-modify-public",
  "playlist-modify-private",
  "user-read-private",
].join(" ");

let accessToken = "";
let refreshToken = "";
let tokenExpirationTime = 0;

const PKCE_STORAGE_KEY = "spotify_pkce_verifier";
const REFRESH_TOKEN_KEY = "spotify_refresh_token";

function base64UrlEncode(buffer) {
  // Convert ArrayBuffer to base64url string
  const bytes = new Uint8Array(buffer);
  let str = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sha256(plain) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  return await crypto.subtle.digest("SHA-256", data);
}

function generateRandomString(length = 128) {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  // convert to base64url
  let str = "";
  for (let i = 0; i < array.length; i++) {
    str += String.fromCharCode(array[i]);
  }
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function parseQueryParams(queryString) {
  const params = {};
  const search = queryString.startsWith("?") ? queryString.substring(1) : queryString;
  search.split("&").forEach((pair) => {
    if (!pair) return;
    const [k, v] = pair.split("=");
    params[decodeURIComponent(k)] = decodeURIComponent(v || "");
  });
  return params;
}

const Spotify = {
  getAccessToken() {
    if (accessToken && Date.now() < tokenExpirationTime) return accessToken;
    return null;
  },

  // Start Authorization Code + PKCE flow
  async authorize(scopesParam = scopes) {
    if (!clientId || !redirectUri) {
      console.error("Missing REACT_APP_SPOTIFY_CLIENT_ID or REACT_APP_REDIRECT_URI");
      return;
    }

    // generate code verifier and challenge
    const codeVerifier = generateRandomString(64);
    const hashed = await sha256(codeVerifier);
    const codeChallenge = base64UrlEncode(hashed);

    // store verifier for later exchange
    try {
      sessionStorage.setItem(PKCE_STORAGE_KEY, codeVerifier);
    } catch (e) {
      console.warn("Could not store PKCE verifier in sessionStorage", e);
    }

    const state = Math.random().toString(36).substring(2, 15);

    const authUrl = `https://accounts.spotify.com/authorize?client_id=${encodeURIComponent(clientId)}` +
      `&response_type=code&scope=${encodeURIComponent(scopesParam)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&code_challenge_method=S256&code_challenge=${encodeURIComponent(codeChallenge)}` +
      `&state=${encodeURIComponent(state)}`;

    console.log("🔁 Redirecting to Spotify (PKCE):", authUrl);
    window.location = authUrl;
  },

  // Call on app load to process ?code=... callback and exchange for tokens
  async handleRedirectCallback() {
    const query = window.location.search;
    if (!query) return null;
    const params = parseQueryParams(query);
    if (params.error) {
      console.error("Spotify auth error:", params.error, params.error_description || "");
      return null;
    }
    const code = params.code;
    if (!code) return null;

    // retrieve verifier
    const codeVerifier = sessionStorage.getItem(PKCE_STORAGE_KEY);
    if (!codeVerifier) {
      console.error("PKCE code verifier not found in sessionStorage");
      return null;
    }

    // exchange code for tokens
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: clientId,
      code_verifier: codeVerifier,
    });

    const resp = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    if (!resp.ok) {
      const t = await resp.text().catch(() => "[unable to read body]");
      console.error("Token exchange failed", resp.status, t);
      return null;
    }

    const json = await resp.json();
    accessToken = json.access_token;
    refreshToken = json.refresh_token || "";
    if (refreshToken) {
      try { localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken); } catch (e) { /* ignore */ }
    }
    const expiresIn = Number(json.expires_in || 3600);
    tokenExpirationTime = Date.now() + expiresIn * 1000;

    // clear code from URL
    window.history.replaceState({}, document.title, window.location.pathname);

    // clear verifier
    try { sessionStorage.removeItem(PKCE_STORAGE_KEY); } catch (e) {}

    return accessToken;
  },

  async refreshAccessToken() {
    const stored = localStorage.getItem(REFRESH_TOKEN_KEY);
    const tokenToUse = refreshToken || stored;
    if (!tokenToUse) return null;

    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: tokenToUse,
      client_id: clientId,
    });

    const resp = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    if (!resp.ok) {
      const t = await resp.text().catch(() => "[unable to read body]");
      console.error("Refresh token failed", resp.status, t);
      return null;
    }

    const json = await resp.json();
    accessToken = json.access_token;
    const expiresIn = Number(json.expires_in || 3600);
    tokenExpirationTime = Date.now() + expiresIn * 1000;
    // Spotify may issue a new refresh token
    if (json.refresh_token) {
      refreshToken = json.refresh_token;
      try { localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken); } catch (e) {}
    }
    return accessToken;
  },

  async search(term) {
    // ensure we have a token
    let token = this.getAccessToken();
    if (!token) {
      // try to refresh
      token = await this.refreshAccessToken();
    }
    if (!token) throw new Error("No access token");

    const response = await fetch(
      `https://api.spotify.com/v1/search?type=track&q=${encodeURIComponent(term)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    if (!response.ok) {
      const text = await response.text().catch(() => "[unable to read body]");
      console.error("Spotify search failed", response.status, text);
      throw new Error(`Spotify search failed: ${response.status} ${text}`);
    }

    const json = await response.json();
    if (!json.tracks) return [];

    return json.tracks.items.map((track) => ({
      id: track.id,
      name: track.name,
      artist: track.artists.map(a => a.name).join(", "),
      album: track.album.name,
      uri: track.uri,
      previewUrl: track.preview_url,
    }));
  },

  async savePlaylist(name, trackUris) {
    if (!name || !trackUris.length) return;

    let token = this.getAccessToken();
    if (!token) token = await this.refreshAccessToken();
    if (!token) throw new Error("No access token");

    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    const userResp = await fetch("https://api.spotify.com/v1/me", { headers });
    if (!userResp.ok) {
      const t = await userResp.text().catch(() => "[unable to read body]");
      console.error("Failed to get user ID", userResp.status, t);
      throw new Error(`Failed to get user ID: ${userResp.status} ${t}`);
    }
    const userJson = await userResp.json();
    const userId = userJson.id;

    const createResp = await fetch(`https://api.spotify.com/v1/users/${userId}/playlists`, {
      method: "POST",
      headers,
      body: JSON.stringify({ name }),
    });
    if (!createResp.ok) {
      const t = await createResp.text().catch(() => "[unable to read body]");
      console.error("Failed to create playlist", createResp.status, t);
      throw new Error(`Failed to create playlist: ${createResp.status} ${t}`);
    }
    const createJson = await createResp.json();
    const playlistId = createJson.id;

    const addResp = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}/tracks`, {
      method: "POST",
      headers,
      body: JSON.stringify({ uris: trackUris }),
    });
    if (!addResp.ok) {
      const t = await addResp.text().catch(() => "[unable to read body]");
      console.error("Failed to add tracks to playlist", addResp.status, t);
      throw new Error(`Failed to add tracks to playlist: ${addResp.status} ${t}`);
    }

    return addResp.json();
  },
};

export default Spotify;