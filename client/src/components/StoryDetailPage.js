// src/components/StoryDetailPage.js
import React, { useState, useEffect } from 'react';
import { Map, MapMarker, Polyline } from 'react-kakao-maps-sdk'; // Polyline 추가
import '../style/StoryDetailPage.css'; // CSS 파일 import

// storyId와 onNavigate prop은 App.js로부터 받음
const StoryDetailPage = ({ storyId, onNavigate }) => {
  const [story, setStory] = useState(null); // 이야기 상세 데이터
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mapCenter, setMapCenter] = useState({ lat: 37.2667, lng: 127.0167 }); // 지도 중심 (수원시청)
  const [isDeleting, setIsDeleting] = useState(false); // 삭제 로딩 상태 추가

  // storyId가 변경되면 서버에서 이야기 상세 데이터를 불러옵니다.
  useEffect(() => {
    if (!storyId) return; // storyId가 없으면 아무것도 안 함

    setIsLoading(true);
    setError(null);
    fetch(`http://localhost:5000/api/stories/${storyId}`)
      .then(res => {
        if (!res.ok) {
          throw new Error(`HTTP 오류! 상태: ${res.status}`);
        }
        return res.json();
      })
      .then(data => {
        setStory(data);
        // 첫 번째 장소를 지도 중심으로 설정 (장소가 있을 경우)
        if (data.places && data.places.length > 0) {
          setMapCenter({ lat: data.places[0].lat, lng: data.places[0].lng });
        }
      })
      .catch(err => {
        console.error("이야기 상세 정보 가져오기 오류:", err);
        setError("이야기 상세 정보를 불러오는 데 실패했습니다.");
        setStory(null);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [storyId]); // storyId가 바뀔 때마다 실행

  // 날짜 포맷팅 함수
  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('ko-KR', options);
  };

  // --- 삭제 처리 함수 ---
  const handleDelete = async () => {
    if (isDeleting) return; // 중복 클릭 방지

    // 1. 사용자 ID/비밀번호 입력 받기 (간단한 prompt 사용)
    const authorIdInput = prompt("삭제를 위해 작성자 ID를 입력하세요:");
    if (!authorIdInput) return; // 취소 시 중단
    const authorPasswordInput = prompt("비밀번호를 입력하세요:");
    if (!authorPasswordInput) return; // 취소 시 중단

    // 입력값 확인
    if (!authorIdInput.trim() || !authorPasswordInput.trim()) {
        alert("작성자 ID와 비밀번호를 모두 입력해야 합니다.");
        return;
    }

    // 2. 삭제 확인
    // story가 아직 로드되지 않았을 수 있으므로 null 체크 추가
    const storyTitle = story ? story.title : "현재 이야기";
    const confirmDelete = window.confirm(`"${storyTitle}" 이야기를 정말 삭제하시겠습니까?\n삭제 후에는 복구할 수 없습니다.`);
    if (!confirmDelete) return;

    setIsDeleting(true);
    setError(null);

    // 3. 서버에 DELETE 요청 보내기
    try {
      const response = await fetch(`http://localhost:5000/api/stories/${storyId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        // 서버 API가 body에서 ID/PW를 받도록 했으므로 body에 추가
        body: JSON.stringify({
          author_id: authorIdInput,
          author_password: authorPasswordInput
        }),
      });

      // 4. 응답 처리
      if (!response.ok) {
        // 서버에서 보낸 에러 메시지 표시 시도
        const errorText = await response.text();
        throw new Error(errorText || `삭제 실패 (${response.status})`);
      }

      alert('이야기가 성공적으로 삭제되었습니다.');
      onNavigate('storyList'); // 성공 시 목록 페이지로 이동

    } catch (err) {
      console.error("이야기 삭제 오류:", err);
      setError(err.message || '이야기 삭제 중 오류가 발생했습니다.');
      alert(`삭제 실패: ${err.message || '알 수 없는 오류'}`); // 사용자에게 에러 알림
    } finally {
      setIsDeleting(false);
    }
  };
  // --- 삭제 처리 함수 끝 ---

  // 로딩 중이거나 에러 발생 시 처리
  if (isLoading) return <div className="status-text">이야기 로딩 중...</div>;
  // 삭제 중 에러는 아래에 표시하므로, 일반 에러만 여기서 처리
  if (error && !isDeleting) return <div className="error-message">{error}</div>;
  if (!story) return <div className="status-text">이야기 정보를 찾을 수 없습니다.</div>;

  // Polyline에 사용할 경로 좌표 배열 생성
  const pathCoordinates = story.places ? story.places.map(p => ({ lat: p.lat, lng: p.lng })) : [];

  return (
    <div className="story-detail-container">
      {/* 수정 및 삭제 버튼이 있는 헤더 */}
      <header>
        <h1>{story.title}</h1>
        <div>
          {/* 수정 버튼 (editStory 페이지로 이동) */}
          <button onClick={() => onNavigate('editStory', storyId)} className="edit-button">
            수정
          </button>
          {/* 삭제 버튼 */}
          <button onClick={handleDelete} disabled={isDeleting} className="delete-button">
            {isDeleting ? '삭제 중...' : '삭제'}
          </button>
          <button onClick={() => onNavigate('storyList')} className="back-button">
            목록으로
          </button>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="story-detail-content">
        {/* 왼쪽: 이야기 정보 및 장소 목록 */}
        <section className="story-info-area">
          <div className="author-info">
            작성자: {story.author_id} | 작성일: {formatDate(story.created_at)}
          </div>
          {story.description && (
            <div className="story-description">
              <p>{story.description}</p>
            </div>
          )}

          <h2>포함된 장소 ({story.places ? story.places.length : 0}개)</h2>
          {story.places && story.places.length > 0 ? (
            <ol className="story-place-list">
              {story.places.map((place, index) => (
                <li key={place.id}>
                  {index + 1}. {place.name}
                </li>
              ))}
            </ol>
          ) : (
            <p>포함된 장소가 없습니다.</p>
          )}
          {/* 삭제 시 에러 메시지 표시 */}
          {error && isDeleting && <p className="error-message" style={{marginTop: '1rem'}}>{error}</p>}
        </section>

        {/* 오른쪽: 지도 영역 */}
        <section className="story-map-area">
          <Map
            center={mapCenter}
            style={{ width: '100%', height: '100%' }}
            level={8} // 확대 레벨
          >
            {/* 장소 마커 표시 */}
            {story.places && story.places.map((place, index) => (
              <MapMarker
                key={place.id}
                position={{ lat: place.lat, lng: place.lng }}
                title={`${index + 1}. ${place.name}`} // 마우스 오버 시 번호와 이름 표시
              />
            ))}

            {/* 경로 선 그리기 */}
            {pathCoordinates.length > 1 && (
              <Polyline
                path={pathCoordinates}
                strokeWeight={5} // 선 두께
                strokeColor={'#FF0000'} // 선 색상
                strokeOpacity={0.7} // 선 불투명도
                strokeStyle={'solid'} // 선 스타일
              />
            )}
          </Map>
        </section>
      </main>
    </div>
  );
};

export default StoryDetailPage;