// src/components/StoryListPage.js
import React, { useState, useEffect } from 'react';
import '../style/StoryListPage.css'; // CSS 파일 import 확인

const StoryListPage = ({ onNavigate }) => {
  const [stories, setStories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    fetch('http://localhost:5000/api/stories')
      .then(res => {
        if (!res.ok) {
          throw new Error(`HTTP 오류! 상태: ${res.status}`);
        }
        return res.json();
      })
      .then(data => {
        setStories(data);
      })
      .catch(err => {
        console.error("Error fetching stories:", err);
        setError("이야기 목록을 불러오는 데 실패했습니다.");
        setStories([]);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('ko-KR', options);
  };

  return (
    <div className="story-list-container">
      <header>
        <h1>다른 사람들의 이야기</h1>
        <div>
          <button onClick={() => onNavigate('createStory')} className="create-story-button">
            나도 이야기 만들기
          </button>
          <button onClick={() => onNavigate('map')} className="back-button">
            지도로 돌아가기
          </button>
        </div>
      </header>

      <main className="story-list-content">
        {isLoading && <p className="status-text">이야기 목록을 불러오는 중...</p>}
        {error && <p className="error-message">{error}</p>}

        {!isLoading && !error && stories.length === 0 && (
          <p className="status-text">아직 작성된 이야기가 없습니다.</p>
        )}

        {!isLoading && !error && stories.length > 0 && (
          <ul className="stories-ul">
            {stories.map(story => (
              // 클릭 시 상세 페이지로 이동 (story.id 전달)
              <li key={story.id} className="story-item" onClick={() => onNavigate('storyDetail', story.id)}>
                <div className="story-info">
                  <h2>{story.title}</h2>
                  <p>작성자: {story.author_id} | 작성일: {formatDate(story.created_at)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
};

// ★★★ 파일 맨 아래에 이 줄이 정확히 있는지 확인하세요! ★★★
export default StoryListPage;