import { act, renderHook } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { TOKEN_STORAGE_KEY } from '@/auth/tokenStorage';
import { makeSessionToken } from '../helpers/token';

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

beforeEach(() => localStorage.clear());

describe('AuthProvider', () => {
  it('starts signed out when nothing is stored', () => {
    const { result } = renderAuth();
    expect(result.current).toMatchObject({
      isAuthenticated: false,
      token: null,
      role: null,
      userId: null,
      signOutReason: null,
    });
  });

  it('signIn keeps the token, reads the role from it and stores it', () => {
    const token = makeSessionToken('ADMIN', { userId: 'admin-7' });
    const { result } = renderAuth();

    let accepted = false;
    act(() => {
      accepted = result.current.signIn(token);
    });

    expect(accepted).toBe(true);
    expect(result.current).toMatchObject({
      isAuthenticated: true,
      token,
      role: 'ADMIN',
      userId: 'admin-7',
    });
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe(token);
  });

  it('restores a valid stored session on load', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, makeSessionToken('USER'));
    const { result } = renderAuth();
    expect(result.current).toMatchObject({ isAuthenticated: true, role: 'USER' });
  });

  it('drops an expired stored token instead of restoring it', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, makeSessionToken('USER', { expiresInSeconds: -60 }));
    const { result } = renderAuth();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('drops a stored token it cannot read', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'garbage');
    const { result } = renderAuth();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('refuses to sign in with a token it cannot read', () => {
    const { result } = renderAuth();
    let accepted = true;
    act(() => {
      accepted = result.current.signIn('garbage');
    });
    expect(accepted).toBe(false);
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('signOut clears the session and the stored token', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, makeSessionToken('USER'));
    const { result } = renderAuth();

    act(() => result.current.signOut());

    expect(result.current).toMatchObject({ isAuthenticated: false, token: null, role: null });
    expect(result.current.signOutReason).toBeNull();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it('remembers that a session expired, until the next sign-in', () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, makeSessionToken('USER'));
    const { result } = renderAuth();

    act(() => result.current.signOut('expired'));
    expect(result.current.signOutReason).toBe('expired');

    act(() => {
      result.current.signIn(makeSessionToken('USER'));
    });
    expect(result.current.signOutReason).toBeNull();
  });

  it('useAuth outside a provider is a programming error', () => {
    expect(() => renderHook(() => useAuth())).toThrow(/AuthProvider/);
  });
});
