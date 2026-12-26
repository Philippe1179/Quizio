import {
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  sendPasswordResetEmail,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  deleteUser,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';
import { deleteUserData } from './db';

const googleProvider = new GoogleAuthProvider();

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signUpWithEmail(email: string, password: string, displayName: string) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName });
  return cred;
}

export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export async function resetPassword(email: string) {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (e) {
    // Don't reveal whether an email has an account.
    if ((e as { code?: string }).code !== 'auth/user-not-found') throw e;
  }
}

export function hasPassword(user: User): boolean {
  return user.providerData.some((p) => p.providerId === EmailAuthProvider.PROVIDER_ID);
}

/** Confirms it's really them, then removes their data and their login. Can't be undone. */
export async function deleteAccount(user: User, password: string) {
  if (hasPassword(user)) {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, password));
  } else {
    await reauthenticateWithPopup(user, googleProvider);
  }
  await deleteUserData(user.uid);
  await deleteUser(user);
}

export async function signOut() {
  return firebaseSignOut(auth);
}
