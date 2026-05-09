/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { addDoc, collection, doc, getDoc, getDocs, orderBy, query, serverTimestamp, setDoc, where, Timestamp } from 'firebase/firestore';
import { AnimatePresence, motion } from 'motion/react';
import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, MessageSquare, Plus, Send, User as UserIcon } from 'lucide-react';
import { db, handleFirestoreError } from './lib/firebase';
import { Comment, OperationType, Post, User } from './types';

// --- UTILS ---
const formatDate = (timestamp: Timestamp | any) => {
  if (!timestamp) return '...';
  const date = timestamp instanceof Timestamp ? timestamp.toDate() : new Date();
  return date.toLocaleString();
};

// --- COMPONENTS ---

const BrutalButton = ({ children, onClick, className = '', type = 'button', variant = 'primary', disabled = false }: any) => {
  const baseClass = "px-4 py-2 font-bold uppercase tracking-tighter border-4 border-black transition-all active:translate-x-1 active:translate-y-1 active:shadow-none";
  const variants: any = {
    primary: "bg-white text-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-gray-100",
    accent: "bg-black text-white shadow-[4px_4px_0px_0px_rgba(255,255,255,1)] hover:bg-gray-800",
  };
  
  return (
    <button 
      type={type} 
      onClick={onClick} 
      disabled={disabled}
      className={`${baseClass} ${variants[variant]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {children}
    </button>
  );
};

const BrutalInput = ({ ...props }: any) => (
  <input 
    {...props} 
    className="w-full p-3 border-4 border-black bg-white text-black font-bold focus:outline-none focus:ring-0 placeholder:text-gray-400 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] mb-4" 
  />
);

const BrutalTextarea = ({ ...props }: any) => (
  <textarea 
    {...props} 
    className="w-full p-3 border-4 border-black bg-white text-black font-bold focus:outline-none focus:ring-0 placeholder:text-gray-400 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] mb-4 min-h-[150px]" 
  />
);

const BrutalCard = ({ children, className = '' }: any) => {
  const normalizedClassName = typeof className === 'string' ? className : '';
  const hasBackgroundClass = normalizedClassName.split(/\s+/).some((token: string) => token.startsWith('bg-'));
  const defaultBackgroundClass = hasBackgroundClass ? '' : 'bg-white';

  return (
    <div className={`p-6 border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] ${defaultBackgroundClass} ${normalizedClassName}`}>
      {children}
    </div>
  );
};

// --- APP ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'board' | 'post' | 'create' | 'auth'>('auth');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('qa_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
      setView('board');
    }
  }, []);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const fetchedPosts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
      setPosts(fetchedPosts);
    } catch (err) {
      setError("Failed to fetch posts. Check security rules.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'board') {
      fetchPosts();
    }
  }, [view]);

  const handleLogout = () => {
    localStorage.removeItem('qa_user');
    setUser(null);
    setView('auth');
  };

  // --- VIEWS ---

  if (view === 'auth') {
    return <AuthView onLogin={(u) => { setUser(u); setView('board'); }} />;
  }

  return (
    <div className="min-h-screen bg-white text-black p-4 md:p-8 font-sans selection:bg-black selection:text-white">
      {/* HEADER */}
      <header className="max-w-4xl mx-auto mb-12 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <motion.h1 
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="text-6xl md:text-8xl font-black uppercase italic tracking-tighter leading-none border-b-8 border-black cursor-pointer"
          onClick={() => setView('board')}
        >
          Q&A.
        </motion.h1>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 font-bold uppercase text-sm border-2 border-black p-2 shadow-[2px_2px_0px_px_rgba(0,0,0,1)]">
            <UserIcon size={16} />
            {user?.username}
          </div>
          <BrutalButton onClick={handleLogout}>Logout</BrutalButton>
        </div>
      </header>

      <main className="max-w-4xl mx-auto">
        <AnimatePresence mode="wait">
          {view === 'board' && (
            <motion.div 
              key="board"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-black uppercase">Recent Posts</h2>
                <BrutalButton onClick={() => setView('create')} variant="accent" className="flex items-center gap-2">
                  <Plus size={20} /> New Post
                </BrutalButton>
              </div>

              {loading ? (
                <div className="text-2xl font-black animate-pulse">Loading...</div>
              ) : posts.length === 0 ? (
                <BrutalCard className="text-center py-12">
                  <p className="text-xl font-bold uppercase">No posts yet. Be the first!</p>
                </BrutalCard>
              ) : (
                <div className="grid gap-6">
                  {posts.map((p, i) => (
                    <motion.div 
                      key={p.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      onClick={() => { setSelectedPostId(p.id!); setView('post'); }}
                    >
                      <BrutalCard className="cursor-pointer hover:translate-x-1 hover:-translate-y-1 hover:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] transition-all">
                        <div className="flex justify-between items-start mb-4">
                          <h3 className="text-2xl font-black uppercase leading-tight">{p.title}</h3>
                          <span className="text-xs font-bold bg-black text-white px-2 py-1">{formatDate(p.createdAt)}</span>
                        </div>
                        <p className="text-gray-700 line-clamp-3 mb-4">{p.content}</p>
                        <div className="flex justify-between items-center border-t-2 border-black pt-4">
                          <span className="text-sm font-bold uppercase italic">By {p.creatorName}</span>
                          <div className="flex items-center gap-1 text-sm font-black">
                            <MessageSquare size={16} />
                            View Discussion
                          </div>
                        </div>
                      </BrutalCard>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {view === 'create' && (
            <motion.div 
              key="create"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
            >
              <BrutalButton onClick={() => setView('board')} className="mb-6 flex items-center gap-2">
                <ArrowLeft size={16} /> Back
              </BrutalButton>
              <CreatePostView user={user!} onCreated={() => setView('board')} />
            </motion.div>
          )}

          {view === 'post' && selectedPostId && (
            <motion.div 
              key="post"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <BrutalButton onClick={() => setView('board')} className="mb-6 flex items-center gap-2">
                <ArrowLeft size={16} /> Back to Board
              </BrutalButton>
              <PostDetailView postId={selectedPostId} user={user!} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {error && (
        <div className="fixed bottom-4 right-4 max-w-sm">
          <BrutalCard className="bg-red-500 text-white flex items-center gap-3">
            <AlertCircle />
            <p className="font-bold">{error}</p>
            <button onClick={() => setError(null)} className="ml-auto underline font-black">X</button>
          </BrutalCard>
        </div>
      )}
    </div>
  );
}

// --- SUB-VIEWS ---

function AuthView({ onLogin }: { onLogin: (u: User) => void }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;
    setLoading(true);
    setError('');

    try {
      const userDocRef = doc(db, 'users', username);
      const userDoc = await getDoc(userDocRef);

      if (isRegister) {
        if (userDoc.exists()) {
          setError('User already exists');
        } else {
          const newUser: User = { username, password, createdAt: serverTimestamp() as any };
          await setDoc(userDocRef, newUser);
          const savedUser = { username, createdAt: new Date().toISOString() as any };
          localStorage.setItem('qa_user', JSON.stringify(savedUser));
          onLogin(savedUser as any);
        }
      } else {
        if (!userDoc.exists() || userDoc.data()?.password !== password) {
          setError('Invalid credentials');
        } else {
          const savedUser = { username, createdAt: userDoc.data()?.createdAt };
          localStorage.setItem('qa_user', JSON.stringify(savedUser));
          onLogin(savedUser as any);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid items-center justify-center bg-white p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md"
      >
        <BrutalCard>
          <h1 className="text-5xl font-black uppercase italic tracking-tighter border-b-8 border-black mb-8">Q&A.</h1>
          <h2 className="text-2xl font-black uppercase mb-6">{isRegister ? 'New Account' : 'Login'}</h2>
          
          <form onSubmit={handleSubmit}>
            <label className="text-xs font-black uppercase mb-1 block">Username</label>
            <BrutalInput 
              placeholder="e.g. brutalist_dev" 
              value={username}
              onChange={(e: any) => setUsername(e.target.value)}
            />
            
            <label className="text-xs font-black uppercase mb-1 block">Password</label>
            <BrutalInput 
              type="password"
              placeholder="••••••••" 
              value={password}
              onChange={(e: any) => setPassword(e.target.value)}
            />

            {error && <p className="text-red-600 font-bold mb-4 uppercase text-sm">Error: {error}</p>}

            <BrutalButton type="submit" variant="accent" className="w-full mb-4" disabled={loading}>
              {loading ? 'Processing...' : isRegister ? 'Join Now' : 'Enter'}
            </BrutalButton>

            <button 
              type="button" 
              onClick={() => setIsRegister(!isRegister)}
              className="w-full text-center font-bold uppercase text-xs hover:underline"
            >
              {isRegister ? 'Already a member? Login' : 'Need an account? Register'}
            </button>
          </form>
        </BrutalCard>
      </motion.div>
    </div>
  );
}

function CreatePostView({ user, onCreated }: { user: User, onCreated: () => void }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) return;
    setLoading(true);

    try {
      const newPost = {
        title,
        content,
        creatorId: user.username,
        creatorName: user.username,
        createdAt: serverTimestamp(),
      };
      await addDoc(collection(db, 'posts'), newPost);
      onCreated();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, 'posts');
    } finally {
      setLoading(false);
    }
  };

  return (
    <BrutalCard>
      <h2 className="text-3xl font-black uppercase mb-6">Create New Post</h2>
      <form onSubmit={handleSubmit}>
        <label className="text-xs font-black uppercase mb-1 block">Post Title</label>
        <BrutalInput 
          placeholder="What's your question?" 
          value={title}
          onChange={(e: any) => setTitle(e.target.value)}
        />
        
        <label className="text-xs font-black uppercase mb-1 block">Content</label>
        <BrutalTextarea 
          placeholder="Describe your topic in detail..." 
          value={content}
          onChange={(e: any) => setContent(e.target.value)}
        />

        <BrutalButton type="submit" variant="accent" className="flex items-center gap-2" disabled={loading}>
          {loading ? 'Posting...' : <><Send size={18} /> Publish Post</>}
        </BrutalButton>
      </form>
    </BrutalCard>
  );
}

function PostDetailView({ postId, user }: { postId: string, user: User }) {
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [commenting, setCommenting] = useState(false);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const postDoc = await getDoc(doc(db, 'posts', postId));
        if (postDoc.exists()) {
          setPost({ id: postDoc.id, ...postDoc.data() } as Post);
        }

        const q = query(collection(db, 'comments'), where('postId', '==', postId), orderBy('createdAt', 'asc'));
        const querySnapshot = await getDocs(q);
        setComments(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment)));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [postId]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setCommenting(true);

    try {
      const commentData = {
        postId,
        content: newComment,
        creatorId: user.username,
        creatorName: user.username,
        createdAt: serverTimestamp(),
      };
      const docRef = await addDoc(collection(db, 'comments'), commentData);
      setComments([...comments, { ...commentData, id: docRef.id, createdAt: Timestamp.now() } as any]);
      setNewComment('');
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, 'comments');
    } finally {
      setCommenting(false);
    }
  };

  if (loading) return <div className="text-2xl font-black uppercase italic animate-pulse">Scanning Data...</div>;
  if (!post) return <BrutalCard>Post not found.</BrutalCard>;

  return (
    <div className="grid gap-8">
      <BrutalCard className="bg-black text-white shadow-[8px_8px_0px_0px_rgba(0,0,0,0.2)]">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 mb-6 border-b-4 border-white pb-4">
          <h2 className="text-4xl font-black uppercase leading-none">{post.title}</h2>
          <span className="text-xs font-bold uppercase">{formatDate(post.createdAt)}</span>
        </div>
        <div className="text-xl mb-6 whitespace-pre-wrap">{post.content}</div>
        <div className="font-bold italic uppercase tracking-widest text-sm opacity-80">Posted by {post.creatorName}</div>
      </BrutalCard>

      <section>
        <h3 className="text-2xl font-black uppercase mb-6 flex items-center gap-2">
          Replies ({comments.length})
        </h3>

        <div className="grid gap-4 mb-8">
          {comments.map((c) => (
            <motion.div 
              key={c.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <BrutalCard className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-black uppercase italic">{c.creatorName}</span>
                  <span className="text-[10px] font-bold uppercase opacity-50">{formatDate(c.createdAt)}</span>
                </div>
                <p className="text-lg font-medium">{c.content}</p>
              </BrutalCard>
            </motion.div>
          ))}
        </div>

        <BrutalCard className="bg-gray-50 border-dashed">
          <h4 className="text-lg font-black uppercase mb-4">Add your reply</h4>
          <form onSubmit={handleAddComment}>
            <BrutalTextarea 
              placeholder="What do you think?" 
              value={newComment}
              onChange={(e: any) => setNewComment(e.target.value)}
              className="min-h-[100px]"
            />
            <BrutalButton type="submit" variant="accent" disabled={commenting}>
              {commenting ? 'Sending...' : 'Post Reply'}
            </BrutalButton>
          </form>
        </BrutalCard>
      </section>
    </div>
  );
}
