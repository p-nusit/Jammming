import Spotify from './Spotify';

describe('Spotify PKCE redirect handling', () => {
  const ORIGINAL_LOCATION = window.location;
  let originalSessionGet;
  let originalLocalSet;
  let originalFetch;

  beforeEach(() => {
    // mock location
    delete window.location;
    window.location = { ...ORIGINAL_LOCATION, search: '?code=TEST_CODE' };

    // mock sessionStorage
    originalSessionGet = sessionStorage.getItem;
    sessionStorage.setItem('spotify_pkce_verifier', 'TEST_VERIFIER');

    // mock fetch for token exchange
    originalFetch = global.fetch;
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ access_token: 'ACCESS123', refresh_token: 'REFRESH123', expires_in: 3600 }),
      })
    );

    // spy on history.replaceState
    jest.spyOn(window.history, 'replaceState').mockImplementation(() => {});

  // spy on localStorage.setItem via Storage prototype (works in JSDOM)
  originalLocalSet = Storage.prototype.setItem;
  jest.spyOn(Storage.prototype, 'setItem');
  });

  afterEach(() => {
    // restore location
    window.location = ORIGINAL_LOCATION;
    // restore sessionStorage
    sessionStorage.removeItem('spotify_pkce_verifier');
    if (originalSessionGet) sessionStorage.getItem = originalSessionGet;
  // restore mocks
  if (originalFetch !== undefined) global.fetch = originalFetch; else delete global.fetch;
  window.history.replaceState.mockRestore && window.history.replaceState.mockRestore();
  if (originalLocalSet !== undefined) Storage.prototype.setItem.mockRestore && Storage.prototype.setItem.mockRestore();
  });

  test('handleRedirectCallback exchanges code for token and stores refresh token', async () => {
    const token = await Spotify.handleRedirectCallback();
    expect(token).toBe('ACCESS123');
    expect(localStorage.setItem).toHaveBeenCalledWith('spotify_refresh_token', 'REFRESH123');
    expect(window.history.replaceState).toHaveBeenCalled();
  });
});
