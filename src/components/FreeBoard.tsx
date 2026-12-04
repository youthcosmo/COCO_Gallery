"use client";

import { useState, useEffect } from "react";

interface BoardComment {
  id: string;
  author: string;
  content: string;
  createdAt: string;
}

interface BoardPost {
  id: string;
  tag: "공지" | "전시후기" | "자유" | "질문";
  title: string;
  content: string;
  author: string;
  createdAt: string;
  isPinned?: boolean;
  comments: BoardComment[];
}

interface BoardUser {
  nickname: string;
}

const POSTS_STORAGE_KEY = "coco_gallery_freeboard_posts_v1";
const USER_STORAGE_KEY = "coco_gallery_freeboard_user_v1";

const INITIAL_POSTS: BoardPost[] = [
  {
    id: "welcome-1",
    tag: "공지",
    title: "COCO Gallery 자유게시판에 오신 것을 환영합니다!",
    content:
      "COCO 갤러리의 <무한상상: AI 아트전>과 <AI로 그리는 우리 동네 이야기> 작품들을 즐겁게 감상하셨나요?\n전시 감상평, 🎪 놀이터(컬러링북·퍼즐·미니게임) 체험 소감, 그리고 따뜻한 응원 메시지를 자유롭게 남겨주세요!",
    author: "COCO",
    createdAt: "2026.04.02",
    isPinned: true,
    comments: [],
  },
];

function formatDateNow(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${y}.${m}.${d} ${hh}:${mm}`;
}

export default function FreeBoard() {
  const [posts, setPosts] = useState<BoardPost[]>(INITIAL_POSTS);
  const [currentUser, setCurrentUser] = useState<BoardUser | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  // 로그인 UI 상태
  const [showLoginForm, setShowLoginForm] = useState<boolean>(false);
  const [loginNickname, setLoginNickname] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [loginError, setLoginError] = useState<string | null>(null);

  // 글쓰기 UI 상태
  const [isWriting, setIsWriting] = useState<boolean>(false);
  const [postTag, setPostTag] = useState<BoardPost["tag"]>("자유");
  const [postTitle, setPostTitle] = useState<string>("");
  const [postContent, setPostContent] = useState<string>("");

  // 댓글 UI 상태
  const [commentText, setCommentText] = useState<string>("");

  useEffect(() => {
    try {
      const savedPosts = localStorage.getItem(POSTS_STORAGE_KEY);
      if (savedPosts) {
        const parsed = JSON.parse(savedPosts);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPosts(parsed);
        }
      }
      const savedUser = localStorage.getItem(USER_STORAGE_KEY);
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      }
    } catch {
      // Fallback to initial state
    }
  }, []);

  const persistPosts = (nextPosts: BoardPost[]) => {
    setPosts(nextPosts);
    try {
      localStorage.setItem(POSTS_STORAGE_KEY, JSON.stringify(nextPosts));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = loginNickname.trim();
    if (trimmedName.length < 2) {
      setLoginError("닉네임은 2글자 이상 입력해 주세요.");
      return;
    }
    if (loginPassword.trim().length < 4) {
      setLoginError("비밀번호는 4자 이상 입력해 주세요.");
      return;
    }

    const user: BoardUser = { nickname: trimmedName };
    setCurrentUser(user);
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // Ignore
    }
    setLoginNickname("");
    setLoginPassword("");
    setLoginError(null);
    setShowLoginForm(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsWriting(false);
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleOpenWrite = () => {
    if (!currentUser) {
      setShowLoginForm(true);
      return;
    }
    setIsWriting((prev) => !prev);
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    const title = postTitle.trim();
    const content = postContent.trim();
    if (!title || !content) return;

    const newPost: BoardPost = {
      id: `post-${Date.now()}`,
      tag: postTag,
      title,
      content,
      author: currentUser.nickname,
      createdAt: formatDateNow(),
      comments: [],
    };

    const pinned = posts.filter((p) => p.isPinned);
    const normal = posts.filter((p) => !p.isPinned);
    persistPosts([...pinned, newPost, ...normal]);

    setPostTitle("");
    setPostContent("");
    setPostTag("자유");
    setIsWriting(false);
    setSelectedPostId(newPost.id);
  };

  const handleDeletePost = (id: string) => {
    const nextPosts = posts.filter((p) => p.id !== id);
    persistPosts(nextPosts.length > 0 ? nextPosts : INITIAL_POSTS);
    if (selectedPostId === id) {
      setSelectedPostId(null);
    }
  };

  const handleAddComment = (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!currentUser) {
      setShowLoginForm(true);
      return;
    }
    const text = commentText.trim();
    if (!text) return;

    const nextPosts = posts.map((post) => {
      if (post.id !== postId) return post;
      return {
        ...post,
        comments: [
          ...post.comments,
          {
            id: `cmt-${Date.now()}`,
            author: currentUser.nickname,
            content: text,
            createdAt: formatDateNow(),
          },
        ],
      };
    });

    persistPosts(nextPosts);
    setCommentText("");
  };

  const tagStyle = (tag: BoardPost["tag"]) => {
    switch (tag) {
      case "공지":
        return "bg-[#613F75] text-[#E5C3D1]";
      case "전시후기":
        return "bg-amber-100 text-amber-900 border border-amber-300";
      case "질문":
        return "bg-sky-100 text-sky-900 border border-sky-300";
      default:
        return "bg-[#E5C3D1] text-[#613F75]";
    }
  };

  return (
    <section className="max-w-4xl mx-auto py-8 px-4 sm:px-8 bg-[#F7E7EE] rounded-3xl border border-[#613F75]/20 shadow-lg animate-in fade-in zoom-in-95 duration-300 text-left space-y-6">
      {/* 상단 타이틀 및 로그인/글쓰기 버튼 */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#613F75]/15 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E5C3D1] text-[#613F75] flex items-center justify-center text-2xl shadow-inner shrink-0">
            📝
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#613F75]">
              자유게시판
            </h2>
            <p className="text-xs sm:text-sm text-[#4E2B5C]">
              전시 감상평과 자유로운 이야기를 나누는 공간입니다.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentUser ? (
            <>
              <span className="px-3 py-1.5 rounded-full bg-white/80 text-xs font-bold text-[#613F75] border border-[#613F75]/20">
                👤 {currentUser.nickname}님
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0] cursor-pointer"
              >
                로그아웃
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowLoginForm((prev) => !prev)}
              className="px-4 py-2 rounded-full text-xs font-bold bg-[#E5C3D1] text-[#613F75] hover:bg-[#d8abc0] cursor-pointer flex items-center gap-1.5"
            >
              <span>🔑</span>
              <span>로그인</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenWrite}
            className="px-4 py-2 rounded-full text-xs sm:text-sm font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md cursor-pointer flex items-center gap-1.5"
          >
            <span>✍️</span>
            <span>{isWriting ? "작성 취소" : "글쓰기"}</span>
          </button>
        </div>
      </div>

      {/* 로그인 안내 / 폼 */}
      {showLoginForm && !currentUser && (
        <form
          onSubmit={handleLogin}
          className="bg-white/85 rounded-2xl p-5 border border-[#613F75]/25 shadow-md space-y-4 animate-in fade-in duration-200"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#613F75]">
                🔑 로그인하고 글 남기기
              </h3>
              <p className="text-xs text-[#5D3A6C] mt-0.5">
                로그인한 사용자만 게시글 및 댓글을 작성할 수 있습니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLoginForm(false)}
              className="text-sm text-[#613F75] hover:text-[#3D234A] cursor-pointer px-1"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#613F75] mb-1">
                닉네임
              </label>
              <input
                type="text"
                required
                value={loginNickname}
                onChange={(e) => setLoginNickname(e.target.value)}
                placeholder="예: 관람객 (2글자 이상)"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7E7EE]/60 border border-[#613F75]/25 text-sm text-[#3D234A] focus:outline-none focus:ring-2 focus:ring-[#613F75]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#613F75] mb-1">
                비밀번호
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="4자 이상 입력"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7E7EE]/60 border border-[#613F75]/25 text-sm text-[#3D234A] focus:outline-none focus:ring-2 focus:ring-[#613F75]"
              />
            </div>
          </div>

          {loginError && (
            <p className="text-xs font-bold text-rose-600">{loginError}</p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowLoginForm(false)}
              className="px-4 py-2 rounded-full text-xs font-bold bg-[#E5C3D1] text-[#613F75] cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-sm cursor-pointer"
            >
              로그인하기
            </button>
          </div>
        </form>
      )}

      {/* 새 글 쓰기 폼 (로그인 상태일 때만) */}
      {isWriting && currentUser && (
        <form
          onSubmit={handleCreatePost}
          className="bg-white/90 rounded-2xl p-5 border border-[#613F75]/25 shadow-md space-y-4 animate-in fade-in duration-200"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-extrabold text-[#613F75]">
              ✍️ 새 게시글 작성
            </h3>
            <span className="text-xs font-bold text-[#5D3A6C]">
              작성자: {currentUser.nickname}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={postTag}
              onChange={(e) => setPostTag(e.target.value as BoardPost["tag"])}
              className="px-3.5 py-2 rounded-xl bg-[#F7E7EE]/70 border border-[#613F75]/25 text-xs sm:text-sm font-bold text-[#613F75] focus:outline-none focus:ring-2 focus:ring-[#613F75]"
            >
              <option value="자유">자유</option>
              <option value="전시후기">전시후기</option>
              <option value="질문">질문</option>
            </select>

            <input
              type="text"
              required
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="제목을 입력하세요"
              className="flex-1 px-4 py-2 rounded-xl bg-[#F7E7EE]/60 border border-[#613F75]/25 text-sm text-[#3D234A] focus:outline-none focus:ring-2 focus:ring-[#613F75]"
            />
          </div>

          <textarea
            required
            rows={4}
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            placeholder="나누고 싶은 이야기를 편하게 적어주세요."
            className="w-full px-4 py-2.5 rounded-xl bg-[#F7E7EE]/60 border border-[#613F75]/25 text-sm text-[#3D234A] focus:outline-none focus:ring-2 focus:ring-[#613F75] resize-y"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsWriting(false)}
              className="px-4 py-2 rounded-full text-xs font-bold bg-[#E5C3D1] text-[#613F75] cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 shadow-md cursor-pointer"
            >
              등록하기
            </button>
          </div>
        </form>
      )}

      {/* 게시글 목록 */}
      <div className="space-y-3">
        {posts.map((post) => {
          const isExpanded = selectedPostId === post.id;
          const canDelete =
            !post.isPinned &&
            currentUser &&
            currentUser.nickname === post.author;

          return (
            <article
              key={post.id}
              className="bg-white/80 rounded-2xl border border-[#613F75]/15 shadow-xs overflow-hidden transition-all"
            >
              <button
                type="button"
                onClick={() =>
                  setSelectedPostId(isExpanded ? null : post.id)
                }
                className="w-full px-4 sm:px-5 py-4 text-left flex flex-wrap items-center justify-between gap-2 hover:bg-white transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${tagStyle(
                      post.tag
                    )}`}
                  >
                    {post.tag}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-[#3D234A] truncate">
                    {post.title}
                  </h3>
                  {post.comments.length > 0 && (
                    <span className="text-xs font-bold text-[#613F75] shrink-0">
                      [{post.comments.length}]
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-[#5D3A6C] shrink-0">
                  <span className="font-semibold">{post.author}</span>
                  <span className="opacity-75">{post.createdAt}</span>
                  <span className="text-[10px]">
                    {isExpanded ? "▲" : "▼"}
                  </span>
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[#613F75]/10 bg-white/50 space-y-4">
                  <p className="text-sm text-[#3D234A] whitespace-pre-wrap leading-relaxed">
                    {post.content}
                  </p>

                  {canDelete && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        게시글 삭제
                      </button>
                    </div>
                  )}

                  {/* 댓글 영역 */}
                  <div className="pt-3 border-t border-[#613F75]/10 space-y-3">
                    <p className="text-xs font-bold text-[#613F75]">
                      💬 댓글 ({post.comments.length})
                    </p>

                    {post.comments.length > 0 && (
                      <div className="space-y-2">
                        {post.comments.map((cmt) => (
                          <div
                            key={cmt.id}
                            className="bg-[#F7E7EE]/70 rounded-xl px-3.5 py-2.5 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between text-[#613F75]">
                              <span className="font-bold">{cmt.author}</span>
                              <span className="opacity-70">{cmt.createdAt}</span>
                            </div>
                            <p className="text-[#3D234A]">{cmt.content}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {currentUser ? (
                      <form
                        onSubmit={(e) => handleAddComment(e, post.id)}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="댓글을 입력하세요..."
                          className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-[#613F75]/20 text-xs text-[#3D234A] focus:outline-none focus:ring-2 focus:ring-[#613F75]"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-[#613F75] text-[#E5C3D1] hover:opacity-90 cursor-pointer shrink-0"
                        >
                          등록
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowLoginForm(true)}
                        className="text-xs font-semibold text-[#613F75] hover:underline cursor-pointer"
                      >
                        🔑 로그인 후 댓글을 남길 수 있습니다.
                      </button>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
