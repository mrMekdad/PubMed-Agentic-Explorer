import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  onAuthStateChanged,
  type User
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot,
  getDocFromServer
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// CRITICAL: The app will break without firestoreDatabaseId parameter
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Test connection on boot per Firebase skill guidelines
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();

export const ADMIN_EMAIL = 'mekdadr6@gmail.com';

export interface UserProfileData {
  id: string;
  email: string;
  displayName: string;
  photoURL?: string;
  institution?: string;
  specialty?: string;
  plan: 'starter' | 'pro' | 'enterprise';
  role: 'user' | 'admin';
  createdAt?: string;
  lastLoginAt?: string;
  searchCount?: number;
}

export interface ConnectionLog {
  id: string;
  userId: string;
  userEmail: string;
  displayName?: string;
  plan?: string;
  connectedAt: string;
  userAgent?: string;
}

// Google Sign-In with Popup
export async function loginWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

// Log connection to audit tracking collection
export async function recordUserConnection(user: User, plan: string = 'starter'): Promise<void> {
  const connectionId = `conn_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const connectionPath = `user_connections/${connectionId}`;
  
  try {
    const payload: ConnectionLog = {
      id: connectionId,
      userId: user.uid,
      userEmail: user.email || 'unknown@domain.com',
      displayName: user.displayName || 'Researcher',
      plan: plan,
      connectedAt: new Date().toISOString(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 250) : 'Browser',
    };
    await setDoc(doc(db, 'user_connections', connectionId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, connectionPath);
  }
}

// Fetch or create user profile
export async function syncUserProfile(
  user: User, 
  extraDetails?: { institution?: string; specialty?: string; plan?: 'starter' | 'pro' | 'enterprise' }
): Promise<UserProfileData> {
  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const nowIso = new Date().toISOString();
    const isAdmin = user.email === ADMIN_EMAIL;

    if (snap.exists()) {
      const existing = snap.data() as UserProfileData;
      const updates: Partial<UserProfileData> = {
        lastLoginAt: nowIso,
        displayName: user.displayName || existing.displayName || 'Researcher',
        photoURL: user.photoURL || existing.photoURL || '',
      };
      if (extraDetails?.institution) updates.institution = extraDetails.institution;
      if (extraDetails?.specialty) updates.specialty = extraDetails.specialty;
      if (extraDetails?.plan) updates.plan = extraDetails.plan;

      await updateDoc(userRef, updates);
      return { ...existing, ...updates };
    } else {
      const newProfile: UserProfileData = {
        id: user.uid,
        email: user.email || '',
        displayName: user.displayName || 'Researcher',
        photoURL: user.photoURL || '',
        institution: extraDetails?.institution || 'Academic / Clinical Institute',
        specialty: extraDetails?.specialty || 'Biomedical Sciences',
        plan: extraDetails?.plan || (isAdmin ? 'enterprise' : 'starter'),
        role: isAdmin ? 'admin' : 'user',
        createdAt: nowIso,
        lastLoginAt: nowIso,
        searchCount: 0,
      };

      await setDoc(userRef, newProfile);
      return newProfile;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
    throw err;
  }
}

// Increment user query search count
export async function incrementUserSearchCount(userId: string): Promise<void> {
  const userPath = `users/${userId}`;
  try {
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const current = (snap.data().searchCount as number) || 0;
      await updateDoc(userRef, { searchCount: current + 1 });
    }
  } catch (err) {
    console.warn('Could not increment search count:', err);
  }
}

// Update user commercial subscription tier
export async function updateUserPlan(userId: string, plan: 'starter' | 'pro' | 'enterprise'): Promise<void> {
  const userPath = `users/${userId}`;
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { plan });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }
}

// Real-time listener for connection logs (Admin Monitor)
export function subscribeToConnectionLogs(
  onData: (logs: ConnectionLog[]) => void,
  onError: (err: any) => void
) {
  const path = 'user_connections';
  const q = query(collection(db, path), orderBy('connectedAt', 'desc'), limit(50));
  
  return onSnapshot(
    q,
    (snapshot) => {
      const logs: ConnectionLog[] = [];
      snapshot.forEach(docSnap => {
        logs.push(docSnap.data() as ConnectionLog);
      });
      onData(logs);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
      onError(error);
    }
  );
}

// Real-time listener for all registered users (Admin Monitor)
export function subscribeToAllUsers(
  onData: (users: UserProfileData[]) => void,
  onError: (err: any) => void
) {
  const path = 'users';
  const q = query(collection(db, path), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const users: UserProfileData[] = [];
      snapshot.forEach(docSnap => {
        users.push(docSnap.data() as UserProfileData);
      });
      onData(users);
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
      onError(error);
    }
  );
}

export { onAuthStateChanged, signOut };
