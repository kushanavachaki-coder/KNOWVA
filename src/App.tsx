/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { fetchWithTimeout } from './utils/apiTimeout';
import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import Header from './components/Header';
import HomeSection from './components/HomeSection';
import StudyMaterialSection from './components/StudyMaterialSection';
import ChatSection from './components/ChatSection';
import PlaceholderSection from './components/PlaceholderSection';
import NotesLibrary from './components/NotesLibrary';
import NaviCompanion from './components/NaviCompanion';
import ProfileSection from './components/ProfileSection';
import SmartRevisionSection from './components/SmartRevisionSection';
import { TabType, StudyMaterial, Message, StudyNote, User, UserSettings } from './types';
import { Sparkles, Activity, CheckCircle2, AlertTriangle, ChevronDown, ChevronUp, Database, Cpu, Brain, Check, Info, Trash2 } from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { db, auth, handleFirestoreError, OperationType } from './lib/firebase';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  getDocs, 
  updateDoc,
  getDoc,
  setDoc
} from 'firebase/firestore';

export default function App() {
  // Default active tab is HOME
  const [activeTab, setActiveTab] = useState<TabType>('home');
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [savedStudyNotes, setSavedStudyNotes] = useState<StudyNote[]>([]);
  const [showClearModal, setShowClearModal] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [localAuthError, setLocalAuthError] = useState<string | null>(null);
  const [localAuthLoading, setLocalAuthLoading] = useState(false);

  // Real user and settings templates for Firebase readiness
  const [user, setUser] = useState<User>({
    id: '',
    name: 'Student',
    email: '',
    studyLevel: 'Student',
    subjects: [],
    bio: '',
    createdAt: new Date()
  });

  const [settings, setSettings] = useState<UserSettings>({
    userId: '',
    answerStyle: 'academic',
    examOriented: true,
    responseType: 'detailed',
    allowExtraInfo: true,
    sourceVisibility: 'always',
    theme: 'light',
    studyReminders: true,
    revisionReminders: true,
    vivaReminders: false
  });

  const [isAiAnswering, setIsAiAnswering] = useState<boolean>(false);

  const [ragDiagnostics, setRagDiagnostics] = useState<{
    pdfReceived?: boolean;
    textExtracted?: boolean;
    charCount?: number;
    chunksCreated?: boolean;
    chunkCount?: number;
    embeddingsGenerated?: boolean;
    embeddingCount?: number;
    firestoreStorage?: boolean;
    storageCount?: number;
    retrieval?: boolean;
    chunksRetrievedCount?: number;
    geminiGeneration?: boolean;
    lastQuestion?: string;
    previews?: string[];
    groundedStatus?: "study_material" | "fallback_knowledge" | "idle";
    errorStage?: string;
    errorMessage?: string;
  }>({
    groundedStatus: "idle"
  });

  const [showDiagPanel, setShowDiagPanel] = useState<boolean>(true);
  const [showChunkPreviews, setShowChunkPreviews] = useState<boolean>(false);

  // Listen for real Firebase auth state changes
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      try {
        if (currentUser) {
          let cachedUser: any = {};
          try {
            const data = localStorage.getItem('knowva_user_v3');
            if (data) cachedUser = JSON.parse(data);
          } catch (e) {}

          setUser({
            id: currentUser.uid,
            name: currentUser.displayName || cachedUser.name || 'Student',
            email: currentUser.email || cachedUser.email || 'kushanavachaki@gmail.com',
            studyLevel: cachedUser.studyLevel || 'Student',
            subjects: cachedUser.subjects || [],
            bio: cachedUser.bio || '',
            createdAt: cachedUser.createdAt ? new Date(cachedUser.createdAt) : new Date()
          });
          setSettings(prev => ({ ...prev, userId: currentUser.uid }));
          setAuthError(null);
          setAuthLoading(false);
        } else {
          setUser(prev => ({ ...prev, id: '' }));
          setSettings(prev => ({ ...prev, userId: '' }));
          setAuthError(null);
          setAuthLoading(false);
        }
      } catch (err: any) {
        if (import.meta.env.DEV) {
          console.log("Firebase Auth state info:", err);
        }
        setAuthError("An unexpected authentication error occurred. Please check your connection and reload.");
        setAuthLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  const handleGoogleSignIn = async () => {
    try {
      setLocalAuthError(null);
      setLocalAuthLoading(true);
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      setUser(prev => ({
        ...prev,
        id: cred.user.uid,
        email: cred.user.email || prev.email,
        name: cred.user.displayName || prev.name
      }));
      setSettings(prev => ({ ...prev, userId: cred.user.uid }));
      setAuthError(null);
    } catch (err: any) {
      console.error("Google Sign-In failed:", err);
      setLocalAuthError(err.message || "Google Authentication failed. Please try again.");
    } finally {
      setLocalAuthLoading(false);
    }
  };

  // Live real-time Firestore synchronization listeners
  useEffect(() => {
    if (authLoading || !user.id) return;

    // 1. Documents Sync
    const qDocs = query(collection(db, "documents"), where("userId", "==", user.id));
    const unsubscribeDocs = onSnapshot(qDocs, (snapshot) => {
      const docs: StudyMaterial[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        docs.push({
          id: docSnap.id,
          userId: data.userId,
          type: data.type,
          name: data.title,
          content: data.content,
          fileSize: data.fileSize || `${Math.round((data.content || '').length / 1024)} KB`,
          pageCount: data.pageCount,
          uploadedAt: new Date(data.createdAt || Date.now())
        });
      });
      docs.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
      setMaterials(docs);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, "documents");
    });

    // 2. Study Notes Sync
    if (import.meta.env.DEV) {
      console.log("[DIAGNOSTIC] Initiating notes collection subscription...");
    }
    const qNotes = query(collection(db, "notes"), where("userId", "==", user.id));
    const unsubscribeNotes = onSnapshot(qNotes, (snapshot) => {
      if (import.meta.env.DEV) {
        console.log("[DIAGNOSTIC] Notes collection queried ✓ (Snapshot trigger received with " + snapshot.size + " docs)");
      }
      const notes: StudyNote[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const rawDate = data.createdAt?.toDate ? data.createdAt.toDate() : data.createdAt;
        notes.push({
          id: docSnap.id,
          userId: data.userId,
          title: String(data.title || 'Untitled study note'),
          summary: String(data.summary || ''),
          keyConcepts: Array.isArray(data.keyConcepts) ? data.keyConcepts : [],
          centralIdea: String(data.centralIdea || ''),
          learningFlow: Array.isArray(data.learningFlow) ? data.learningFlow : [],
          conceptMap: data.conceptMap && Array.isArray(data.conceptMap.nodes) ? data.conceptMap : { nodes: [] },
          definitions: Array.isArray(data.definitions) ? data.definitions : [],
          mechanisms: Array.isArray(data.mechanisms) ? data.mechanisms : [],
          examPoints: Array.isArray(data.examPoints) ? data.examPoints : [],
          memoryCues: Array.isArray(data.memoryCues) ? data.memoryCues : [],
          vivaQuestions: Array.isArray(data.vivaQuestions) ? data.vivaQuestions : [],
          sourceTitle: String(data.sourceTitle || 'General Knowledge'),
          createdAt: rawDate ? new Date(rawDate) : new Date(Date.now()),
          isFavorite: Boolean(data.isFavorite),
          noteFormat: ['flashcards', 'exam', 'diagram', 'quick'].includes(data.noteFormat) ? data.noteFormat : undefined,
          detailLevel: ['short', 'balanced', 'detailed'].includes(data.detailLevel) ? data.detailLevel : undefined,
          flashcards: Array.isArray(data.flashcards) ? data.flashcards : [],
          sections: Array.isArray(data.sections) ? data.sections : []
        });
      });
      const uniqueNotes = Array.from(new Map(notes.map(note => [note.id, note])).values());
      uniqueNotes.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      
      if (import.meta.env.DEV) {
        if (uniqueNotes.length > 0) {
          console.log("[DIAGNOSTIC] Saved Study Card found ✓ (Total loaded cards in app state: " + notes.length + ")");
        } else {
          console.log("[DIAGNOSTIC] Saved Study Card found ✗ (No cards currently match filters in Firestore collection 'notes')");
        }
      }

      setSavedStudyNotes(uniqueNotes);
    }, (err) => {
      if (import.meta.env.DEV) {
        console.error("[DIAGNOSTIC] Notes collection queried ✗ (Snapshot subscription failed: " + err.message + ")");
      }
      handleFirestoreError(err, OperationType.LIST, "notes");
    });

    // 3. Conversation Messages Sync
    const qMessages = query(collection(db, "messages"), where("userId", "==", user.id));
    const unsubscribeMessages = onSnapshot(qMessages, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        msgs.push({
          id: docSnap.id,
          sender: data.sender,
          text: data.text,
          timestamp: new Date(data.timestamp || Date.now()),
          sources: data.sources,
          isExtraInfo: data.isExtraInfo
        });
      });
      msgs.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
      setMessages(msgs);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, "messages");
    });

    // Load account profile and preferences from the signed-in user's Firestore document.
    const loadAccountData = async () => {
      try {
        const accountRef = doc(db, "users", user.id);
        const accountSnap = await getDoc(accountRef);

        if (accountSnap.exists()) {
          const accountData = accountSnap.data();
          if (accountData.profile) {
            setUser(prev => ({
              ...prev,
              ...accountData.profile,
              id: user.id,
              email: auth.currentUser?.email || accountData.profile.email || prev.email,
              createdAt: accountData.profile.createdAt?.toDate
                ? accountData.profile.createdAt.toDate()
                : new Date(accountData.profile.createdAt || prev.createdAt)
            }));
          }
          if (accountData.settings) {
            setSettings(prev => ({ ...prev, ...accountData.settings, userId: user.id }));
          }
        } else {
          // One-time migration: move existing browser-saved values into the user's account.
          const cachedUser = localStorage.getItem('knowva_user_v3');
          const cachedSettings = localStorage.getItem('knowva_settings_v3');
          const profile = cachedUser ? JSON.parse(cachedUser) : user;
          const preferences = cachedSettings ? JSON.parse(cachedSettings) : settings;
          const migratedProfile = {
            name: profile.name || auth.currentUser?.displayName || user.name,
            email: auth.currentUser?.email || profile.email || user.email,
            studyLevel: profile.studyLevel || user.studyLevel,
            subjects: Array.isArray(profile.subjects) ? profile.subjects : user.subjects,
            bio: profile.bio || user.bio,
            createdAt: profile.createdAt ? new Date(profile.createdAt) : user.createdAt
          };
          const migratedSettings = { ...preferences, userId: user.id };
          await setDoc(accountRef, {
            userId: user.id,
            profile: migratedProfile,
            settings: migratedSettings,
            updatedAt: new Date()
          });
          setUser(prev => ({ ...prev, ...migratedProfile, id: user.id }));
          setSettings(prev => ({ ...prev, ...migratedSettings, userId: user.id }));
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${user.id}`);
      }
    };
    void loadAccountData();

    return () => {
      unsubscribeDocs();
      unsubscribeNotes();
      unsubscribeMessages();
    };
  }, [user.id, authLoading]);

  // Firestore & API active mutators
  const handleAddMaterial = (newMaterial: StudyMaterial) => {
    // We already let StudyMaterialSection post the document directly, 
    // but we can add this fallback updater for maximum consistency.
    if (import.meta.env.DEV) {
      console.log("Indexed document synchronized to UI");
    }
  };

  const handleRemoveMaterial = async (id: string) => {
    if (!confirm("Are you sure you want to unindex this study material? This will remove all its semantic search structures.")) {
      return;
    }
    try {
      // Delete document metadata
      await deleteDoc(doc(db, "documents", id));

      // Delete associated vector chunks
      const qChunks = query(collection(db, "chunks"), where("documentId", "==", id), where("userId", "==", user.id));
      const chunksSnap = await getDocs(qChunks);
      const deletePromises: Promise<any>[] = [];
      chunksSnap.forEach((cSnap) => {
        deletePromises.push(deleteDoc(doc(db, "chunks", cSnap.id)));
      });
      await Promise.all(deletePromises);
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `documents/${id}`);
    }
  };

  const handleSaveStudyNote = async (newNote: StudyNote): Promise<void> => {
    const path = "notes";
    if (import.meta.env.DEV) {
      console.log("[DIAGNOSTIC] Firestore save attempted ✓ (Path: 'notes')");
    }
    try {
      const noteId = newNote.id || `note_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      await setDoc(doc(db, path, noteId), {
        userId: user.id,
        title: newNote.title,
        summary: newNote.summary,
        keyConcepts: newNote.keyConcepts,
        centralIdea: newNote.centralIdea || '',
        learningFlow: newNote.learningFlow || [],
        conceptMap: newNote.conceptMap || { nodes: [] },
        definitions: newNote.definitions,
        mechanisms: newNote.mechanisms,
        examPoints: newNote.examPoints,
        memoryCues: newNote.memoryCues,
        vivaQuestions: newNote.vivaQuestions,
        sourceTitle: newNote.sourceTitle,
        createdAt: newNote.createdAt instanceof Date ? newNote.createdAt.toISOString() : new Date().toISOString(),
        isFavorite: false,
        noteFormat: newNote.noteFormat || 'quick',
        detailLevel: newNote.detailLevel || 'balanced',
        flashcards: newNote.flashcards || [],
        sections: newNote.sections || []
      });
      if (import.meta.env.DEV) {
        console.log("[DIAGNOSTIC] Firestore save succeeded ✓ (Document ID: " + noteId + ")");
      }

      // Log activity
      void addDoc(collection(db, "activity"), {
        userId: user.id,
        type: "note_created",
        description: `Created study note "${newNote.title}"`,
        timestamp: new Date().toISOString()
      }).catch(activityError => console.warn('Note saved; activity log failed:', activityError));
    } catch (e: any) {
      if (import.meta.env.DEV) {
        console.error("[DIAGNOSTIC] Firestore save attempted ✗ (Failed to add doc to collection: " + e.message + ")");
      }
      handleFirestoreError(e, OperationType.CREATE, path);
      throw e;
    }
  };

  const handleRemoveStudyNote = async (id: string) => {
    try {
      await deleteDoc(doc(db, "notes", id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `notes/${id}`);
    }
  };

  const handleToggleFavoriteNote = async (id: string) => {
    try {
      const noteSnap = savedStudyNotes.find(n => n.id === id);
      if (noteSnap) {
        await updateDoc(doc(db, "notes", id), {
          isFavorite: !noteSnap.isFavorite
        });
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `notes/${id}`);
    }
  };

  // Profile and preferences are stored per authenticated account in Firestore.
  const handleUpdateUser = (updatedUserFields: Partial<User>) => {
    const updated = { ...user, ...updatedUserFields, id: user.id };
    setUser(updated);
    localStorage.setItem('knowva_user_v3', JSON.stringify(updated));
    if (!user.id) return;
    const { id: _id, ...profile } = updated;
    void setDoc(doc(db, "users", user.id), {
      userId: user.id,
      profile,
      updatedAt: new Date()
    }, { merge: true }).catch(error => {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.id}`);
    });
  };

  const handleUpdateSettings = (updatedSettingsFields: Partial<UserSettings>) => {
    const updated = { ...settings, ...updatedSettingsFields, userId: user.id };
    setSettings(updated);
    localStorage.setItem('knowva_settings_v3', JSON.stringify(updated));
    if (!user.id) return;
    void setDoc(doc(db, "users", user.id), {
      userId: user.id,
      settings: updated,
      updatedAt: new Date()
    }, { merge: true }).catch(error => {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.id}`);
    });
  };

  const handleSignOut = async () => {
    if (confirm("Are you sure you want to sign out of your Knowva study session?")) {
      try {
        await signOut(auth);
        setActiveTab('home');
      } catch (e: any) {
        console.error("Sign-out failed:", e);
      }
    }
  };

  // Real-time Chat RAG Pipeline Action
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isAiAnswering) return;

    setIsAiAnswering(true);

    try {
      // 1. Instantly post User question to Firestore
      const userMsgDoc = {
        userId: user.id,
        sender: 'user',
        text: text.trim(),
        timestamp: new Date().toISOString()
      };
      await addDoc(collection(db, "messages"), userMsgDoc);

      // 2. Fetch history of last 4 chat logs for conversation contextual flow
      const conversationHistory = messages.slice(-4).map((m) => ({
        sender: m.sender,
        text: m.text
      }));

      // 3. Post to custom Express backend API with 60s timeout
      const res = await fetchWithTimeout("/api/chat/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: text.trim(),
          history: conversationHistory,
          userId: user.id
        })
      }, 60000);

      if (!res.ok) {
        const errData = await res.json();
        if (errData.errorStage) {
          setRagDiagnostics(prev => ({
            ...prev,
            errorStage: errData.errorStage,
            errorMessage: errData.error
          }));
        }
        throw new Error(errData.error || `RAG answering request failed at stage: ${errData.errorStage || "UNKNOWN"}`);
      }

      const data = await res.json();

      if (data.diagnostics) {
        setRagDiagnostics(prev => ({
          ...prev,
          ...data.diagnostics,
          errorStage: undefined,
          errorMessage: undefined
        }));
      }

      // 4. Post Assistant response to Firestore
      const assistantMsgDoc = {
        userId: user.id,
        sender: 'assistant',
        text: data.answer,
        sources: data.sources || [],
        isExtraInfo: !!data.isExtraInfo,
        timestamp: new Date().toISOString()
      };
      await addDoc(collection(db, "messages"), assistantMsgDoc);

    } catch (err: any) {
      console.error("RAG pipeline chat error: ", err);
      // Post error notification directly to stream
      await addDoc(collection(db, "messages"), {
        userId: user.id,
        sender: 'system',
        text: `Pipeline Error: ${err.message || "Failed to query study content. Check system connection."}`,
        timestamp: new Date().toISOString()
      });
    } finally {
      setIsAiAnswering(false);
    }
  };

  const handleClearChat = () => {
    setShowClearModal(true);
  };

  const confirmClearChat = async () => {
    setShowClearModal(false);
    try {
      const q = query(collection(db, "messages"), where("userId", "==", user.id));
      const snap = await getDocs(q);
      const deletePromises: Promise<any>[] = [];
      snap.forEach((docSnap) => {
        deletePromises.push(deleteDoc(doc(db, "messages", docSnap.id)));
      });
      await Promise.all(deletePromises);
    } catch (e) {
      console.error("Failed to clear chat stream:", e);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f3f8ff] flex flex-col items-center justify-center px-6 font-sans text-center">
        <div className="h-20 w-20 rounded-[26px] overflow-hidden bg-white shadow-lg shadow-sky-500/20 animate-pulse">
          <img src="/knowva-mark.svg" alt="Knowva logo" className="h-full w-full object-cover" />
        </div>
        <h1 className="mt-5 text-2xl font-black tracking-tight text-slate-800">Knowva</h1>
        <p className="mt-1 text-sm font-semibold text-sky-700">Learn. Practice. Excel.</p>
        <p className="mt-3 text-xs font-medium text-slate-500">Your personal study workspace</p>
      </div>
    );
  }

  if (!user.id) {
    return (
      <div className="knowva-app knowva-auth min-h-screen bg-[#f3f8ff] flex items-center justify-center p-4 font-sans text-center">
        <div className="bg-white border border-slate-100 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-6">
          
          {/* Header & Logo */}
          <div className="space-y-2 text-center">
            <div className="h-16 w-16 rounded-[20px] overflow-hidden bg-white mx-auto shadow-md shadow-sky-500/10">
              <img src="/knowva-mark.svg" alt="Knowva logo" className="h-full w-full object-cover" />
            </div>
            <h2 className="text-xl font-black text-slate-800">Welcome to Knowva</h2>
            <p className="text-xs text-slate-400 font-medium leading-relaxed">
              Learn with focus. Practice with purpose. Excel with confidence.
            </p>
          </div>

          {/* Error Feedback */}
          {(localAuthError || authError) && (
            <div className="bg-rose-50 border border-rose-100/80 rounded-2xl p-3 text-left">
              <p className="text-[10px] text-rose-600 font-bold leading-relaxed whitespace-pre-line">
                {localAuthError || authError}
              </p>
            </div>
          )}

          {/* Email / Password Form */}
          <form 
            onSubmit={async (e) => {
              e.preventDefault();
              setLocalAuthError(null);
              setLocalAuthLoading(true);
              try {
                if (isRegisterMode) {
                  await createUserWithEmailAndPassword(auth, authEmail, authPassword);
                } else {
                  await signInWithEmailAndPassword(auth, authEmail, authPassword);
                }
              } catch (err: any) {
                console.error("Authentication failed:", err);
                setLocalAuthError(err.message || "Authentication failed. Please verify your credentials.");
              } finally {
                setLocalAuthLoading(false);
              }
            }}
            className="space-y-4"
          >
            <div className="space-y-3.5 text-xs">
              <div className="space-y-1 text-left">
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">Email Address</label>
                <input 
                  type="email" 
                  value={authEmail} 
                  required
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="name@university.edu"
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-sky-500 focus:bg-white transition-all font-semibold"
                />
              </div>

              <div className="space-y-1 text-left">
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider pl-1">Password</label>
                <input 
                  type="password" 
                  value={authPassword} 
                  required
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-sky-500 focus:bg-white transition-all font-semibold"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={localAuthLoading}
              className="w-full py-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-xl font-bold text-xs transition-all shadow-md shadow-sky-500/10 cursor-pointer disabled:opacity-50"
            >
              {localAuthLoading ? "Processing..." : (isRegisterMode ? "Create Account" : "Sign In")}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-100" />
            <span className="text-[10px] font-bold text-slate-400">OR</span>
            <div className="flex-1 h-px bg-slate-100" />
          </div>

          {/* Social Google SignIn */}
          <button 
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.578-7.859-8s3.53-8 7.859-8c2.46 0 4.102 1.025 5.043 1.926l3.227-3.11c-2.071-1.926-4.957-3.11-8.27-3.11-6.627 0-12 5.373-12 12s5.373 12 12 12c6.923 0 11.52-4.843 11.52-11.726 0-.788-.085-1.39-.189-1.989H12.24z"/>
            </svg>
            Continue with Google
          </button>

          {/* Switch Register/Login Mode */}
          <div className="pt-2 text-center">
            <button 
              type="button"
              onClick={() => {
                setIsRegisterMode(!isRegisterMode);
                setLocalAuthError(null);
              }}
              className="text-xs text-sky-600 font-bold hover:underline transition-all"
            >
              {isRegisterMode ? "Already have an account? Sign In" : "Don't have an account? Create Account"}
            </button>
          </div>

        </div>
      </div>
    );
  }

  return (
    <div className="knowva-app min-h-screen bg-[#f3f8ff] text-slate-700 flex flex-col antialiased font-sans">
      
      {/* Custom Clear Dialogue Confirmation Modal */}
      {showClearModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="bg-white border border-slate-100 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-left font-sans"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
                <Trash2 className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Clear Study Dialogue?</h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              The current conversation will be removed from the active study workspace, while saved notes and study materials remain safe.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowClearModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmClearChat}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-sm"
              >
                Clear Dialogue
              </button>
            </div>
          </motion.div>
        </div>
      )}
      
      {/* Dynamic responsive navigation header */}
      <Header 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        materialsCount={materials.length}
        userId={user.id}
        materials={materials}
        savedStudyNotes={savedStudyNotes}
        messages={messages}
      />

      {/* Main Study Workspace Area */}
      <main className="knowva-workspace flex-1 flex flex-col w-full max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 min-h-0">
        
        {/* HOME DASHBOARD */}
        {activeTab === 'home' && (
          <motion.div
            key="home-section-transition"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              opacity: { duration: 0.18, ease: "linear" },
              y: { duration: 0.18, ease: [0.4, 0, 1, 1] }
            }}
            style={{ willChange: "opacity, transform" }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <HomeSection 
              userName={user.name}
              materials={materials}
              savedStudyNotes={savedStudyNotes}
              messages={messages}
              onNavigate={setActiveTab}
              onOpenQuickUpload={() => setActiveTab('ask')}
              onOpenQuickNote={() => setActiveTab('ask')}
            />
          </motion.div>
        )}

        {/* ASK INTERACTIVE WORKSPACE */}
        {activeTab === 'ask' && (
          <div id="ask-workspace" className="knowva-ask-page flex flex-col gap-4 sm:gap-5 flex-1 min-h-0 max-w-4xl mx-auto w-full">
            
            {/* Header concept banner */}
            <div className="ask-hero-panel relative isolate overflow-hidden flex items-center justify-between gap-4 p-5 sm:p-6 bg-gradient-to-br from-[#1677D2] via-[#258DE5] to-[#55B6F2] border border-sky-300/60 rounded-[26px] shadow-[0_14px_32px_rgba(28,117,190,0.18)] text-left text-white">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/15 text-white border border-white/20 rounded-xl shadow-inner">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="space-y-0.5">
                  <h1 className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-[0.16em]">STUDY WORKSPACE</h1>
                  <p className="text-[10px] text-sky-50 font-medium">Your study material. Your questions. Your progress.</p>
                </div>
              </div>

              {messages.length > 0 && (
                <button
                  onClick={handleClearChat}
                  className="px-3 py-1.5 bg-white/15 hover:bg-rose-500/90 hover:text-white text-[10px] font-bold rounded-xl text-white transition-all cursor-pointer border border-white/25 backdrop-blur-sm"
                >
                  Clear Dialogue
                </button>
              )}
            </div>

            {/* Compact upload controls */}
            <StudyMaterialSection 
              userId={user.id}
              materials={materials}
              onAddMaterial={(material, ingestionDiag) => {
                handleAddMaterial(material);
                if (ingestionDiag) {
                  setRagDiagnostics(prev => ({
                    ...prev,
                    ...ingestionDiag,
                    retrieval: undefined,
                    chunksRetrievedCount: undefined,
                    previews: undefined,
                    groundedStatus: "idle",
                    lastQuestion: undefined
                  }));
                }
              }}
              onRemoveMaterial={handleRemoveMaterial}
            />

            {/* Chat Area */}
            <div className="ask-chat-panel flex-1 bg-white/90 border border-sky-100 rounded-[26px] flex flex-col min-h-[420px] overflow-hidden shadow-[0_12px_30px_rgba(27,112,181,0.08)]">
              <ChatSection 
                userId={user.id}
                materials={materials}
                messages={messages}
                onSendMessage={handleSendMessage}
                onSaveStudyNote={handleSaveStudyNote}
                isAiAnswering={isAiAnswering}
              />
            </div>

          </div>
        )}

        {/* SMART REVISION */}
        {activeTab === 'revision' && (
          <SmartRevisionSection 
            userId={user.id}
            materials={materials} 
            onBack={() => setActiveTab('home')}
          />
        )}

        {/* VIVA */}
        {activeTab === 'viva' && (
          <PlaceholderSection 
            type="viva" 
            userId={user?.id || 'guest_user'}
            uploadedMaterials={materials}
            savedStudyNotes={savedStudyNotes}
            onRemoveStudyNote={handleRemoveStudyNote}
            onNavigateToAsk={() => setActiveTab('ask')}
            messagesCount={messages.filter(m => m.sender === 'user').length}
          />
        )}

        {/* PROGRESS */}
        {activeTab === 'progress' && (
          <motion.div
            key="progress-section-transition"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              opacity: { duration: 0.18, ease: "linear" },
              y: { duration: 0.18, ease: [0.4, 0, 1, 1] }
            }}
            style={{ willChange: "opacity, transform" }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <PlaceholderSection 
              type="progress" 
              uploadedMaterials={materials}
              savedStudyNotes={savedStudyNotes}
              onRemoveStudyNote={handleRemoveStudyNote}
              onNavigateToAsk={() => setActiveTab('ask')}
              messagesCount={messages.filter(m => m.sender === 'user').length}
              messages={messages}
            />
          </motion.div>
        )}

        {/* NOTES LIBRARY */}
        {activeTab === 'notes' && (
          <NotesLibrary
            notes={savedStudyNotes}
            materials={materials}
            onDelete={handleRemoveStudyNote}
            onToggleFavorite={handleToggleFavoriteNote}
            onGoToAsk={() => setActiveTab('ask')}
          />
        )}

        {/* PROFILE CONFIG */}
        {activeTab === 'profile' && (
          <ProfileSection 
            user={user}
            settings={settings}
            onUpdateUser={handleUpdateUser}
            onUpdateSettings={handleUpdateSettings}
            onSignOut={handleSignOut}
            onNavigate={setActiveTab}
            uploadedCount={materials.length}
            notesCount={savedStudyNotes.length}
          />
        )}

      </main>

      <NaviCompanion user={user} activeTab={activeTab} materials={materials} notes={savedStudyNotes} recentMessages={messages.slice(-6).map(message => ({ sender: message.sender, text: message.text }))} onNavigate={setActiveTab} />
    </div>
  );
}
