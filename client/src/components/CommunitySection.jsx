import React, { useState, useEffect, useCallback } from 'react';
import {
  Heart, MessageCircle, Share2, Sparkles, Plus, Compass,
  CheckCircle2, ChevronRight, X, Send, Lightbulb, AlertCircle
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export function CommunitySection({
  authUser,
  openAuth,
  showToast,
  onSelectTour,
  completedBookings = []
}) {
  const { formatPrice, tx, translateCity } = useLocale();
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTag, setSelectedTag] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [readingPost, setReadingPost] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [likedPosts, setLikedPosts] = useState(new Set());

  const reloadPosts = useCallback(async () => {
    try {
      const res = await fetch('/api/community/posts');
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setPosts(json.data);
      }
    } catch (err) {
      console.error('[Community] Lỗi tải bài viết:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/community/posts');
        const json = await res.json();
        if (active && json.success && Array.isArray(json.data)) {
          setPosts(json.data);
        }
      } catch (err) {
        console.error('[Community] Lỗi tải bài viết:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authUser) {
      return;
    }
    const token = localStorage.getItem('twm_token') || '';
    if (!token) return;
    let active = true;
    fetch('/api/community/my-likes', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((r) => r.json())
      .then((json) => {
        if (active && json.success && Array.isArray(json.data)) {
          setLikedPosts(new Set(json.data));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authUser]);

  const handleLike = async (postId, e) => {
    if (e) e.stopPropagation();
    if (!authUser) {
      if (showToast) showToast(tx('Vui lòng đăng nhập để thích bài viết!', 'Please sign in to like stories!'));
      if (openAuth) openAuth();
      return;
    }

    const token = localStorage.getItem('twm_token') || '';
    const wasLiked = likedPosts.has(postId);

    setLikedPosts((prev) => {
      const next = new Set(prev);
      if (wasLiked) next.delete(postId);
      else next.add(postId);
      return next;
    });
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, likesCount: Math.max(0, p.likesCount + (wasLiked ? -1 : 1)) }
          : p
      )
    );

    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/like`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setPosts((prev) =>
          prev.map((p) => (p.id === postId ? { ...p, likesCount: json.likesCount } : p))
        );
        if (readingPost && (readingPost.id === postId || `post-${readingPost.postId}` === postId)) {
          setReadingPost((prev) => (prev ? { ...prev, likesCount: json.likesCount } : prev));
        }
        if (showToast) {
          showToast(json.liked ? tx('Đã thả tim bài viết!', 'Liked story!') : tx('Đã bỏ thích bài viết.', 'Unliked story.'));
        }
      } else {
        throw new Error(json.message);
      }
    } catch {
      // rollback on failure
      setLikedPosts((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.add(postId);
        else next.delete(postId);
        return next;
      });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, likesCount: Math.max(0, p.likesCount + (wasLiked ? 1 : -1)) }
            : p
        )
      );
      if (showToast) showToast(tx('Không thể cập nhật lượt thích. Vui lòng thử lại!', 'Unable to update like status. Please try again!'));
    }
  };

  const handleShare = (post, e) => {
    if (e) e.stopPropagation();
    const shareUrl = `${window.location.origin}/#community-${post.slug}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        showToast(tx('Đã sao chép liên kết bài viết vào khay nhớ tạm!', 'Story link copied to clipboard!'));
      });
    } else {
      showToast(tx('Đã tạo liên kết chia sẻ thành công!', 'Share link created!'));
    }
  };

  const openReading = async (postId) => {
    try {
      const res = await fetch(`/api/community/posts/${postId}`);
      const json = await res.json();
      if (json.success && json.data) {
        setReadingPost(json.data);
      } else {
        const found = posts.find((p) => p.id === postId);
        if (found) setReadingPost(found);
      }
    } catch {
      const found = posts.find((p) => p.id === postId);
      if (found) setReadingPost(found);
    }
  };

  const filterTags = ['ALL', 'Vịnh Hạ Long', 'Sa Pa', 'Phú Quốc', 'Trekking', 'Du Thuyền'];

  const filteredPosts = posts.filter((p) => {
    if (selectedTag !== 'ALL') {
      const matchTag = p.locationTags?.some((t) =>
        t.toLowerCase().includes(selectedTag.toLowerCase())
      ) || p.title?.toLowerCase().includes(selectedTag.toLowerCase());
      if (!matchTag) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        p.title?.toLowerCase().includes(q) ||
        p.summary?.toLowerCase().includes(q) ||
        p.authorName?.toLowerCase().includes(q);
      if (!matchQuery) return false;
    }
    return true;
  });

  const featuredPost = filteredPosts[0];
  const remainingPosts = filteredPosts.slice(1);

  return (
    <section className="community-section" id="community-section">
      <div className="community-container">
        {/* Editorial Section Header */}
        <div className="community-editorial-header">
          <div className="community-subtitle-row">
            <span className="editorial-pill">
              <Sparkles size={13} className="text-amber-500" />
              {tx('Góc Nhìn Thực Tế · Ký Ức Lữ Khách', 'Authentic Stories · Traveler Memories')}
            </span>
            <div className="community-live-indicator">
              <span className="live-dot pulse-emerald" />
              <span>{tx('Cập nhật liên tục từ các chuyến đi vừa hoàn thành', 'Live updates from recently completed trips')}</span>
            </div>
          </div>

          <div className="community-title-action-row">
            <div>
              <h2 className="community-editorial-title">
                {tx('Nhật Ký Hành Trình & Cộng Đồng Lữ Hành', 'Travel Stories & Explorer Community')}
              </h2>
              <p className="community-editorial-desc">
                {tx(
                  'Những thước phim chân thực, trải nghiệm người thật - việc thật cùng mẹo khám phá thực chiến được chia sẻ trực tiếp bởi du khách sau khi hoàn thành tour.',
                  'Authentic experiences, real photos, and practical travel tips shared directly by verified travelers after their journeys.'
                )}
              </p>
            </div>

            {/* Create Story Action Button */}
            <button
              className="btn-create-story-luxe"
              onClick={() => {
                if (!authUser) {
                  showToast(tx('Vui lòng đăng nhập để viết nhật ký hành trình của bạn!', 'Please sign in to publish your travel story!'));
                  if (openAuth) openAuth();
                  return;
                }
                setShowCreateModal(true);
              }}
            >
              <Plus size={18} />
              <span>{tx('Chia Sẻ Nhật Ký Mới', 'Share Travel Story')}</span>
            </button>
          </div>

          {/* Filter Bar & Tags */}
          <div className="community-nav-filter-strip">
            <div className="community-tags-scroll">
              {filterTags.map((t) => (
                <button
                  key={t}
                  className={`community-tag-pill-btn ${selectedTag === t ? 'active' : ''}`}
                  onClick={() => setSelectedTag(t)}
                >
                  {t === 'ALL' ? tx('Tất cả nhật ký', 'All Stories') : `# ${t === 'Du Thuyền' ? tx('Du Thuyền', 'Cruises') : translateCity(t)}`}
                </button>
              ))}
            </div>

            <div className="community-search-input-wrap">
              <Compass size={15} className="search-compass-icon" />
              <input
                type="text"
                placeholder={tx('Tìm ký sự, địa danh, mẹo du lịch...', 'Search stories, places, travel tips...')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="community-search-field"
              />
              {searchQuery && (
                <button className="btn-clear-search" onClick={() => setSearchQuery('')}>
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Stories Content */}
        {isLoading ? (
          <div className="community-loading-state">
            <div className="spinner-border" />
            <p>{tx('Đang tải nhật ký hành trình từ cộng đồng lữ hành...', 'Loading travel stories from community...')}</p>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="community-empty-box">
            <Compass size={44} className="text-primary-400" />
            <h4>{tx('Chưa có bài viết nào phù hợp với bộ lọc', 'No matching travel stories found')}</h4>
            <p>{tx('Hãy là người đầu tiên chia sẻ cảm nhận về chuyến đi tuyệt vời của bạn!', 'Be the first to share highlights from your latest trip!')}</p>
          </div>
        ) : (
          <div className="community-bento-layout">
            {/* FEATURED STORY SPOTLIGHT (Tiêu điểm hành trình) */}
            {featuredPost && (
              <div
                className="bento-featured-card animate-fade-in"
                onClick={() => openReading(featuredPost.id)}
              >
                <div className="featured-media-col">
                  <img
                    src={featuredPost.thumbnailUrl}
                    alt={featuredPost.title}
                    className="featured-hero-img"
                    loading="lazy"
                  />
                  <div className="featured-top-badges">
                    <span className="badge-spotlight-gold">
                      <Sparkles size={13} />
                      {tx('Tiêu Điểm Lữ Hành', 'Featured Story')}
                    </span>
                    <span className="badge-verified-seal">
                      <CheckCircle2 size={13} />
                      {featuredPost.tripBadge || tx('Chuyến đi thực tế', 'Verified Trip')}
                    </span>
                  </div>
                  <div className="featured-media-overlay" />
                </div>

                <div className="featured-info-col">
                  <div className="featured-author-row">
                    <img
                      src={featuredPost.authorAvatar}
                      alt={featuredPost.authorName}
                      className="featured-author-avatar"
                    />
                    <div>
                      <h4 className="featured-author-name">{featuredPost.authorName}</h4>
                      <span className="featured-post-date">{featuredPost.date}</span>
                    </div>
                  </div>

                  <h3 className="featured-story-title">{featuredPost.title}</h3>
                  <p className="featured-story-summary">{featuredPost.summary}</p>

                  {/* Traveler's Field Secret Quote */}
                  {featuredPost.travelTips && (
                    <div className="featured-tip-quote-box">
                      <Lightbulb size={16} className="text-amber-500 flex-shrink-0" />
                      <div className="tip-quote-content">
                        <span className="tip-quote-lbl">{tx('Bí kíp thực tế từ tác giả:', 'Author’s Insider Tip:')}</span>
                        <p>{featuredPost.travelTips.split('\n')[0].replace(/^[•-]\s*/, '')}</p>
                      </div>
                    </div>
                  )}

                  {/* Conversion Tour Suggestion Box */}
                  {featuredPost.tourInfo && (
                    <div
                      className="featured-tour-link-box"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onSelectTour)
                          onSelectTour({ id: featuredPost.tourId, title: featuredPost.tourInfo.title });
                      }}
                    >
                      <div className="tour-link-left">
                        <Compass size={16} className="text-cyan-600" />
                        <div>
                          <span className="tour-link-hint">{tx('Tour liên quan đến ký sự:', 'Featured Tour Package:')}</span>
                          <strong className="tour-link-title">{featuredPost.tourInfo.title}</strong>
                        </div>
                      </div>
                      <div className="tour-link-right">
                        <span className="tour-link-price">{formatPrice(featuredPost.tourInfo.price)}</span>
                        <ChevronRight size={16} />
                      </div>
                    </div>
                  )}

                  {/* Footer Interaction */}
                  <div className="featured-footer-actions">
                    <div className="actions-left">
                      <button
                        className={`btn-story-action ${likedPosts.has(featuredPost.id) ? 'liked' : ''}`}
                        onClick={(e) => handleLike(featuredPost.id, e)}
                      >
                        <Heart size={18} className={likedPosts.has(featuredPost.id) ? 'fill-rose-500 text-rose-500' : ''} />
                        <span>{featuredPost.likesCount} {tx('Thích', 'Likes')}</span>
                      </button>

                      <button
                        className="btn-story-action"
                        onClick={(e) => {
                          e.stopPropagation();
                          openReading(featuredPost.id);
                        }}
                      >
                        <MessageCircle size={18} />
                        <span>{featuredPost.commentsCount} {tx('Bình luận', 'Comments')}</span>
                      </button>

                      <button
                        className="btn-story-action"
                        onClick={(e) => handleShare(featuredPost, e)}
                        title={tx('Chia sẻ bài viết', 'Share Story')}
                      >
                        <Share2 size={18} />
                      </button>
                    </div>

                    <button className="btn-read-full-story">
                      <span>{tx('Đọc trọn vẹn ký sự', 'Read Full Story')}</span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* COMMUNITY AUTHENTICITY STATS STRIP */}
            <div className="community-stats-strip">
              <div className="stat-pill-item">
                <span className="stat-num">4,800+</span>
                <span className="stat-desc">{tx('Khoảnh khắc thực tế được chia sẻ', 'Authentic travel moments shared')}</span>
              </div>
              <div className="stat-strip-divider" />
              <div className="stat-pill-item">
                <span className="stat-num">100%</span>
                <span className="stat-desc">{tx('Xác thực qua đơn hàng hoàn tất', 'Verified via completed bookings')}</span>
              </div>
              <div className="stat-strip-divider" />
              <div className="stat-pill-item">
                <span className="stat-num">4.9 / 5★</span>
                <span className="stat-desc">{tx('Độ tin cậy & truyền cảm hứng', 'Trust & Inspiration Score')}</span>
              </div>
            </div>

            {/* REMAINING STORIES GRID */}
            <div className="stories-grid-refined">
              {remainingPosts.map((post) => (
                <article
                  key={post.id}
                  className="story-card-refined animate-fade-in"
                  onClick={() => openReading(post.id)}
                >
                  {/* Thumbnail with overlay & badge */}
                  <div className="story-thumb-box">
                    <img
                      src={post.thumbnailUrl}
                      alt={post.title}
                      className="story-thumb-img"
                      loading="lazy"
                    />
                    <div className="story-badge-verified">
                      <CheckCircle2 size={12} />
                      <span>{post.tripBadge || tx('Chuyến đi thực tế', 'Verified Trip')}</span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="story-card-body">
                    <div className="story-author-meta">
                      <img
                        src={post.authorAvatar}
                        alt={post.authorName}
                        className="story-author-avatar"
                      />
                      <div>
                        <h4 className="story-author-name">{post.authorName}</h4>
                        <span className="story-date">{post.date}</span>
                      </div>
                    </div>

                    <h3 className="story-title">{post.title}</h3>
                    <p className="story-excerpt">{post.summary}</p>

                    {/* Travel Tips Callout */}
                    {post.travelTips && (
                      <div className="story-tips-preview">
                        <Lightbulb size={13} className="text-amber-500 flex-shrink-0" />
                        <span>{post.travelTips.split('\n')[0].replace(/^[•-]\s*/, '')}</span>
                      </div>
                    )}

                    {/* Tags */}
                    {post.locationTags && post.locationTags.length > 0 && (
                      <div className="story-tags-row">
                        {post.locationTags.slice(0, 3).map((tag, idx) => (
                          <span key={idx} className="story-tag-pill">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Conversion Tour Suggestion Box */}
                    {post.tourInfo && (
                      <div
                        className="story-tour-conversion-box"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onSelectTour)
                            onSelectTour({ id: post.tourId, title: post.tourInfo.title });
                        }}
                      >
                        <div className="conversion-tour-info">
                          <Compass size={14} className="text-cyan-600" />
                          <span className="conversion-tour-title">{post.tourInfo.title}</span>
                        </div>
                        <div className="conversion-tour-price">
                          {formatPrice(post.tourInfo.price)}
                          <ChevronRight size={14} />
                        </div>
                      </div>
                    )}

                    {/* Actions Footer */}
                    <div className="story-card-footer">
                      <div className="story-interaction-left">
                        <button
                          className={`btn-story-action ${likedPosts.has(post.id) ? 'liked' : ''}`}
                          onClick={(e) => handleLike(post.id, e)}
                          title={tx('Thích bài viết', 'Like story')}
                        >
                          <Heart
                            size={16}
                            className={likedPosts.has(post.id) ? 'fill-rose-500 text-rose-500' : ''}
                          />
                          <span>{post.likesCount}</span>
                        </button>

                        <button
                          className="btn-story-action"
                          onClick={(e) => {
                            e.stopPropagation();
                            openReading(post.id);
                          }}
                          title={tx('Bình luận', 'Comments')}
                        >
                          <MessageCircle size={16} />
                          <span>{post.commentsCount}</span>
                        </button>

                        <button
                          className="btn-story-action"
                          onClick={(e) => handleShare(post, e)}
                          title={tx('Chia sẻ liên kết', 'Share Link')}
                        >
                          <Share2 size={16} />
                        </button>
                      </div>

                      <span className="story-read-link">
                        {tx('Đọc tiếp', 'Read More')} <ChevronRight size={14} />
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Modal: Đọc chi tiết bài viết (Reading Story Modal) */}
        {readingPost && (
          <StoryDetailModal
            post={readingPost}
            onClose={() => setReadingPost(null)}
            onLike={(id) => handleLike(id)}
            isLiked={likedPosts.has(readingPost.id || `post-${readingPost.postId}`)}
            onShare={(p) => handleShare(p)}
            onSelectTour={onSelectTour}
            showToast={showToast}
            authUser={authUser}
            openAuth={openAuth}
          />
        )}

        {/* Modal: Soạn nhật ký hành trình mới (Create Story Modal) */}
        {showCreateModal && (
          <CreateStoryModal
            onClose={() => setShowCreateModal(false)}
            onSuccess={() => {
              setShowCreateModal(false);
              reloadPosts();
              if (showToast) showToast(tx('Bài viết nhật ký hành trình của bạn đã được xuất bản công khai!', 'Your travel story has been published publicly!'));
            }}
            authUser={authUser}
            completedBookings={completedBookings}
          />
        )}
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponent: StoryDetailModal
// ─────────────────────────────────────────────────────────────────────────────
function StoryDetailModal({
  post,
  onClose,
  onLike,
  isLiked,
  onShare,
  onSelectTour,
  showToast,
  authUser,
  openAuth
}) {
  const { formatPrice, tx } = useLocale();
  const [comments, setComments] = useState(post.comments || []);
  const [commentText, setCommentText] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const handleSendComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    if (!authUser) {
      showToast(tx('Vui lòng đăng nhập để gửi bình luận!', 'Please sign in to post a comment!'));
      if (openAuth) openAuth();
      return;
    }

    const token = localStorage.getItem('twm_token') || '';
    setIsSubmittingComment(true);
    const postIdClean = String(post.id || post.postId).replace(/^post-/, '');

    try {
      const res = await fetch(`/api/community/posts/${postIdClean}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          content: commentText.trim(),
          authorName: authUser.fullName || authUser.email?.split('@')[0],
          authorAvatar: authUser.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
          userId: authUser.userId || authUser.id
        })
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setComments((prev) => [json.data, ...prev]);
        setCommentText('');
        if (showToast) showToast(tx('Đã gửi bình luận thành công!', 'Comment posted!'));
      } else {
        if (showToast) showToast(json.message || tx('Không thể gửi bình luận', 'Unable to post comment'));
      }
    } catch {
      if (showToast) showToast(tx('Lỗi gửi bình luận', 'Error posting comment'));
    } finally {
      setIsSubmittingComment(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-dialog story-detail-dialog animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="btn-close-modal" onClick={onClose} aria-label={tx('Đóng', 'Close')}>
          <X size={20} />
        </button>

        {/* Cover Photo */}
        <div className="story-detail-hero">
          <img src={post.thumbnailUrl} alt={post.title} className="story-detail-img" />
          <div className="story-detail-hero-overlay">
            <span className="story-hero-badge">
              <CheckCircle2 size={14} />
              {post.tripBadge || tx('Chuyến đi thực tế đã xác thực', 'Verified Trip Experience')}
            </span>
            <h2 className="story-detail-title">{post.title}</h2>
          </div>
        </div>

        {/* Content Body */}
        <div className="story-detail-body">
          {/* Author Header Bar */}
          <div className="story-detail-author-bar">
            <div className="author-left">
              <img
                src={post.authorAvatar}
                alt={post.authorName}
                className="detail-author-avatar"
              />
              <div>
                <h4 className="detail-author-name">{post.authorName}</h4>
                <span className="detail-post-date">{tx('Ngày đăng:', 'Published:')} {post.date}</span>
              </div>
            </div>

            <div className="detail-actions-right">
              <button
                className={`btn btn-outline btn-detail-action ${isLiked ? 'text-rose-500 border-rose-400' : ''}`}
                onClick={() => onLike(post.id || `post-${post.postId}`)}
              >
                <Heart size={16} className={isLiked ? 'fill-current text-rose-500' : ''} />
                <span>{tx('Thích', 'Like')} ({post.likesCount})</span>
              </button>
              <button className="btn btn-outline btn-detail-action" onClick={() => onShare(post)}>
                <Share2 size={16} />
                <span>{tx('Chia sẻ', 'Share')}</span>
              </button>
            </div>
          </div>

          {/* Full Article Text */}
          <div className="story-detail-article-text">
            {post.content.split('\n\n').map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>

          {/* Travel Tips Box */}
          {post.travelTips && (
            <div className="story-detail-tips-box">
              <div className="tips-box-header">
                <Lightbulb size={20} className="text-amber-500" />
                <h4>{tx('Mẹo Du Lịch Hữu Ích Từ Tác Giả', 'Helpful Travel Tips from Author')}</h4>
              </div>
              <ul className="tips-list">
                {post.travelTips.split('\n').map((tip, idx) => (
                  <li key={idx}>{tip.replace(/^[•-]\s*/, '')}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Conversion Tour Suggestion */}
          {post.tourInfo && (
            <div className="story-conversion-tour-card">
              <div className="conversion-tour-left">
                <span className="card-sub-label">{tx('TOUR LIÊN QUAN TRONG BÀI VIẾT', 'RELATED TOUR PACKAGE')}</span>
                <h3>{post.tourInfo.title}</h3>
                <p>{tx('Khởi hành từ:', 'Departure:')} {post.tourInfo.departureLocation} · {tx('Thời lượng:', 'Duration:')} {post.tourInfo.duration}</p>
              </div>
              <div className="conversion-tour-right">
                <div className="conversion-price">{formatPrice(post.tourInfo.price)}</div>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    onClose();
                    if (onSelectTour) onSelectTour({ id: post.tourId, title: post.tourInfo.title });
                  }}
                >
                  {tx('Đặt Chuyến Đi Tương Tự', 'Book Similar Tour')}
                </button>
              </div>
            </div>
          )}

          {/* Comments Section */}
          <div className="story-comments-section">
            <h3 className="comments-heading">
              {tx('Bình luận & Thảo luận', 'Comments & Discussion')} ({comments.length})
            </h3>

            {/* Comment Form */}
            <form onSubmit={handleSendComment} className="comment-input-form">
              <textarea
                className="form-control"
                rows={2}
                placeholder={tx('Chia sẻ cảm nghĩ hoặc đặt câu hỏi về chuyến đi này...', 'Share your thoughts or ask a question about this trip...')}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={isSubmittingComment}>
                <Send size={15} />
                <span>{isSubmittingComment ? tx('Đang gửi...', 'Sending...') : tx('Gửi Bình Luận', 'Post Comment')}</span>
              </button>
            </form>

            {/* Comments List */}
            <div className="comments-list">
              {comments.length === 0 ? (
                <p className="no-comments-hint">{tx('Chưa có bình luận nào. Hãy để lại lời nhắn đầu tiên!', 'No comments yet. Be the first to comment!')}</p>
              ) : (
                comments.map((comm) => (
                  <div key={comm.id} className="comment-item-bubble">
                    <img
                      src={comm.authorAvatar}
                      alt={comm.authorName}
                      className="comment-avatar"
                    />
                    <div className="comment-content-box">
                      <div className="comment-header-row">
                        <span className="comment-author-name">{comm.authorName}</span>
                        <span className="comment-date">{comm.date}</span>
                      </div>
                      <p className="comment-text">{comm.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Subcomponent: CreateStoryModal
// ─────────────────────────────────────────────────────────────────────────────
function CreateStoryModal({ onClose, onSuccess, authUser, completedBookings = [] }) {
  const { tx } = useLocale();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [travelTips, setTravelTips] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [locationTags, setLocationTags] = useState('Vịnh Hạ Long, Du Thuyền 5 Sao');
  const [selectedTourId, setSelectedTourId] = useState(
    completedBookings.length > 0 ? completedBookings[0].tourId : 'tour-1'
  );
  const [tripBadge, setTripBadge] = useState('Đã hoàn thành chuyến đi thực tế');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim() || !content.trim()) {
      setFormError(tx('Vui lòng điền tiêu đề và nội dung bài viết!', 'Please enter both story title and content!'));
      return;
    }

    const token = localStorage.getItem('twm_token') || '';
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/community/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          title: title.trim(),
          summary: summary.trim() || title.trim(),
          content: content.trim(),
          travelTips: travelTips.trim(),
          thumbnailUrl:
            thumbnailUrl.trim() ||
            'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80',
          locationTags: locationTags.trim(),
          tourId: selectedTourId,
          tripBadge: tripBadge.trim(),
          authorName: authUser?.fullName || tx('Du khách thân thiết', 'Verified Explorer'),
          authorAvatar:
            authUser?.avatar ||
            'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
          userId: authUser?.userId || authUser?.id
        })
      });

      const json = await res.json();
      if (res.ok && json.success) {
        onSuccess();
      } else {
        setFormError(json.message || tx('Lỗi đăng bài viết', 'Failed to publish story'));
      }
    } catch {
      setFormError(tx('Lỗi kết nối khi đăng bài', 'Connection error while publishing story'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-dialog create-story-dialog animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="create-story-header">
          <div>
            <h3>{tx('Chia Sẻ Nhật Ký Hành Trình Của Bạn', 'Share Your Travel Story')}</h3>
            <p>{tx('Lan tỏa những khoảnh khắc đẹp, mẹo du lịch và kinh nghiệm thực tế tới cộng đồng', 'Inspire fellow travelers with your highlights, tips, and authentic journey notes')}</p>
          </div>
          <button className="btn-close-modal" onClick={onClose} aria-label={tx('Đóng', 'Close')}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="create-story-form">
          {/* Completed Trip Picker */}
          {completedBookings.length > 0 && (
            <div className="form-field">
              <label>{tx('Gắn bài viết với chuyến đi bạn đã hoàn thành:', 'Link to your completed booking:')}</label>
              <select
                className="form-control"
                value={selectedTourId}
                onChange={(e) => {
                  setSelectedTourId(e.target.value);
                  const selBk = completedBookings.find((b) => b.tourId === e.target.value);
                  if (selBk) {
                    setTripBadge(`Đã hoàn thành tour ${selBk.tourTitle?.slice(0, 30)}...`);
                  }
                }}
              >
                {completedBookings.map((b) => (
                  <option key={b.id || b.bookingId} value={b.tourId}>
                    {b.tourTitle} ({tx('Hoàn thành ngày', 'Completed')} {b.returnDate})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-field">
            <label>{tx('Tiêu đề bài viết:', 'Story Title:')}</label>
            <input
              type="text"
              className="form-control"
              placeholder={tx('VD: Kinh Nghiệm Du Thuyền Hạ Long 5 Sao Trọn Vẹn 2N1Đ...', 'e.g., 5-Star Ha Long Bay Cruise 2D1N Complete Guide...')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label>{tx('Tóm tắt ngắn (1-2 câu):', 'Short Summary (1-2 sentences):')}</label>
            <input
              type="text"
              className="form-control"
              placeholder={tx('VD: Chuyến đi hoàn hảo cho gia đình với buffet hải sản tôm hùm và chèo thuyền hang Luồn...', 'e.g., Unforgettable family getaway with seafood buffet and kayaking...')}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label>{tx('Nội dung chia sẻ chi tiết:', 'Full Story Content:')}</label>
            <textarea
              className="form-control"
              rows={6}
              placeholder={tx('Chia sẻ trải nghiệm từng ngày, cảm xúc, khách sạn, hướng dẫn viên, đồ ăn...', 'Describe your day-by-day experience, hotel, guide, and food...')}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label>{tx('Mẹo du lịch hữu ích (Travel Tips):', 'Helpful Travel Tips:')}</label>
            <textarea
              className="form-control"
              rows={3}
              placeholder={tx('• Nên mang theo áo gió và kem chống nắng\n• Chọn phòng tầng cao để ngắm bình minh đẹp nhất...', '• Bring sunscreen and light jacket\n• Book upper-deck cabins for sunrise views...')}
              value={travelTips}
              onChange={(e) => setTravelTips(e.target.value)}
            />
          </div>

          <div className="form-row-2">
            <div className="form-field">
              <label>{tx('Link ảnh bìa bài viết (URL ảnh thực tế):', 'Cover Image URL:')}</label>
              <input
                type="url"
                className="form-control"
                placeholder="https://images.unsplash.com/..."
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>{tx('Thẻ tag địa điểm (phân cách bằng dấu phẩy):', 'Location Tags (comma-separated):')}</label>
              <input
                type="text"
                className="form-control"
                placeholder={tx('Vịnh Hạ Long, Du Thuyền 5 Sao, Check-in', 'Ha Long Bay, Luxury Cruise, Highlights')}
                value={locationTags}
                onChange={(e) => setLocationTags(e.target.value)}
              />
            </div>
          </div>

          {formError && (
            <div className="coupon-error-msg" style={{ marginBottom: '12px', padding: '10px 12px', background: '#fff1f2', borderRadius: '10px', border: '1px solid #fecdd3' }}>
              <AlertCircle size={15} />
              <span>{formError}</span>
            </div>
          )}

          <div className="create-story-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              {tx('Hủy Bỏ', 'Cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? tx('Đang Xuất Bản...', 'Publishing...') : tx('Xuất Bản Lên Cộng Đồng Ngay', 'Publish Story Now')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
