import { registerPlugin } from '@capacitor/core';
import { initializeApp } from 'firebase/app';
import {
  FacebookAuthProvider,
  getAuth,
  getRedirectResult,
  GithubAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type AuthProvider,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export const githubProvider = new GithubAuthProvider();
githubProvider.addScope('user:email');
export const facebookProvider = new FacebookAuthProvider();
facebookProvider.addScope('email');

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

interface NativeGoogleAuthPlugin {
  signIn(options: { serverClientId: string }): Promise<{
    idToken: string;
    email?: string;
    displayName?: string;
  }>;
  signOut(): Promise<void>;
}

const NativeGoogleAuth = registerPlugin<NativeGoogleAuthPlugin>('NativeGoogleAuth');

export function isNativeAndroidGoogleAuthAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (
    window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        getPlatform?: () => string;
        isPluginAvailable?: (name: string) => boolean;
      };
    }
  ).Capacitor;
  if (!cap?.isNativePlatform?.()) return false;
  if (typeof cap.getPlatform === 'function' && cap.getPlatform() !== 'android') return false;
  return Boolean(cap.isPluginAvailable?.('NativeGoogleAuth'));
}

export async function signInWithNativeAndroidGoogle(): Promise<{ user: User; idToken: string }> {
  const serverClientId = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId?.trim() || '';
  if (!serverClientId) {
    throw Object.assign(new Error('OAuth Web Client ID ausente no firebase-applet-config.json.'), {
      code: 'MISSING_CLIENT_ID',
    });
  }
  const nativeResult = await NativeGoogleAuth.signIn({ serverClientId });
  if (!nativeResult?.idToken) {
    throw Object.assign(new Error('Token do Google não retornado pelo Android.'), {
      code: 'MISSING_ID_TOKEN',
    });
  }
  const credential = GoogleAuthProvider.credential(nativeResult.idToken);
  const cred = await signInWithCredential(auth, credential);
  const idToken = await cred.user.getIdToken();
  return { user: cred.user, idToken };
}

export type SocialOAuthProvider = 'google' | 'github' | 'facebook' | 'discord';

function getFirebaseAuthProvider(provider: Exclude<SocialOAuthProvider, 'discord'>): AuthProvider {
  switch (provider) {
    case 'github':
      return githubProvider;
    case 'facebook':
      return facebookProvider;
    case 'google':
    default:
      return googleProvider;
  }
}

function extractCredentialFromOAuthError(
  provider: Exclude<SocialOAuthProvider, 'discord'>,
  err: unknown,
) {
  if (provider === 'github') return GithubAuthProvider.credentialFromError(err as never);
  if (provider === 'facebook') return FacebookAuthProvider.credentialFromError(err as never);
  return GoogleAuthProvider.credentialFromError(err as never);
}

export async function signInWithOAuthPopup(
  provider: Exclude<SocialOAuthProvider, 'discord'>,
  options?: { linkCurrentUserOnConflict?: boolean },
): Promise<{ user: User; idToken: string }> {
  try {
    const cred = await signInWithPopup(auth, getFirebaseAuthProvider(provider));
    const idToken = await cred.user.getIdToken();
    return { user: cred.user, idToken };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (
      options?.linkCurrentUserOnConflict &&
      code === 'auth/account-exists-with-different-credential' &&
      auth.currentUser
    ) {
      const pendingCred = extractCredentialFromOAuthError(provider, err);
      const conflictEmail = (
        (err as { customData?: { email?: string } })?.customData?.email || ''
      )
        .trim()
        .toLowerCase();
      const currentEmail = (auth.currentUser.email || '').trim().toLowerCase();
      if (pendingCred && (!conflictEmail || !currentEmail || conflictEmail === currentEmail)) {
        const linkedCred = await linkWithCredential(auth.currentUser, pendingCred);
        const idToken = await linkedCred.user.getIdToken(true);
        return { user: linkedCred.user, idToken };
      }
    }
    throw err;
  }
}

export async function signInWithOAuthRedirect(
  provider: Exclude<SocialOAuthProvider, 'discord'>,
): Promise<void> {
  await signInWithRedirect(auth, getFirebaseAuthProvider(provider));
}

export async function signInWithGooglePopup(): Promise<{ user: User; idToken: string }> {
  return signInWithOAuthPopup('google');
}

export async function signInWithGoogleRedirect(): Promise<void> {
  return signInWithOAuthRedirect('google');
}

export async function getGoogleRedirectResult(): Promise<{ user: User; idToken: string } | null> {
  const cred = await getRedirectResult(auth);
  if (!cred?.user) return null;
  const idToken = await cred.user.getIdToken();
  return { user: cred.user, idToken };
}

export function isCurrentFirebaseUser(uid: string): boolean {
  return Boolean(uid && auth.currentUser?.uid === uid);
}

export function isCurrentVerifiedFirebaseUser(uid: string): boolean {
  return Boolean(uid && auth.currentUser?.uid === uid && auth.currentUser?.emailVerified === true);
}

export async function signOutFirebase(): Promise<void> {
  try {
    if (isNativeAndroidGoogleAuthAvailable()) {
      await NativeGoogleAuth.signOut().catch(() => {});
    }
    await signOut(auth);
  } catch {
    // Ignore sign-out errors if no active Firebase session
  }
}

export async function getFirestoreUserNick(uid: string): Promise<string | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return typeof data?.nick === 'string' ? data.nick : null;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('missing or insufficient permissions')) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return null;
  }
}

export async function upsertUserAccountDoc(
  uid: string,
  nick: string,
  email: string,
): Promise<void> {
  const cleanNick = nick.trim().slice(0, 18);
  const cleanNickKey = cleanNick.toLowerCase();
  const cleanEmail = email.trim().slice(0, 254);
  if (!uid || cleanNick.length < 2 || cleanEmail.length < 3) return;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        uid,
        nick: cleanNick,
        nickKey: cleanNickKey,
        email: cleanEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          nick: cleanNick,
          nickKey: cleanNickKey,
          email: cleanEmail,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
