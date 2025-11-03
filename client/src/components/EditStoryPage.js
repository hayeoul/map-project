// src/components/EditStoryPage.js
import React, { useState, useEffect } from 'react';
import MapComponent from './MapComponent';
// 스타일은 CreateStoryPage와 동일한 것을 사용합니다.
import '../style/CreateStoryPage.css';

// storyId와 onNavigate prop을 App.js로부터 받음
const EditStoryPage = ({ storyId, onNavigate }) => {
  // 폼 상태
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [authorId, setAuthorId] = useState(''); // 기존 작성자 ID (수정 불가, 확인용)
  const [authorPassword, setAuthorPassword] = useState(''); // 비밀번호 입력용

  // 장소 선택 관련 상태
  const [allPlaces, setAllPlaces] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [storyPlaces, setStoryPlaces] = useState([]); // 수정할 장소 목록

  // 로딩 및 에러 상태
  const [isLoading, setIsLoading] = useState(true); // 처음 데이터 로딩 상태 포함
  const [isSubmitting, setIsSubmitting] = useState(false); // 수정 요청 로딩 상태
  const [error, setError] = useState(null);

  // --- 1. 기존 이야기 데이터 불러오기 ---
  useEffect(() => {
    if (!storyId) {
      setError("잘못된 접근입니다. 이야기 ID가 없습니다.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    // Promise.all로 장소 목록과 이야기 상세 정보 동시 요청
    Promise.all([
      fetch('http://localhost:5000/api/places/recommended?type=0') // 주변 장소
        .then(res => res.ok ? res.json() : Promise.reject('주변 장소 로딩 실패')),
      fetch(`http://localhost:5000/api/stories/${storyId}`) // 이야기 상세
        .then(res => {
            if (!res.ok) {
                 return res.text().then(text => Promise.reject(text || `이야기 정보 로딩 실패 (${res.status})`));
            }
            return res.json();
        })
    ])
    .then(([placesData, storyData]) => {
      // 주변 장소 설정
      setAllPlaces(Array.isArray(placesData) ? placesData : []);

      // 이야기 정보로 폼 채우기
      setTitle(storyData.title || '');
      setDescription(storyData.description || '');
      setAuthorId(storyData.author_id || ''); // 작성자 ID는 보여주기만 함
      setStoryPlaces(storyData.places || []); // 이야기에 포함된 장소 목록 설정

    })
    .catch(err => {
      console.error("Error fetching data for edit:", err);
      setError(err || "데이터를 불러오는 중 오류가 발생했습니다.");
      setAllPlaces([]);
    })
    .finally(() => {
      setIsLoading(false);
    });

  }, [storyId]); // storyId가 바뀔 때만 실행

  // --- (장소 선택/제거/순서 변경 함수들은 CreateStoryPage와 동일) ---
  const handleAddPlace = (placeToAdd) => {
    if (storyPlaces.find(p => p.id === placeToAdd.id)) return alert('이미 추가된 장소입니다.');
    setStoryPlaces([...storyPlaces, placeToAdd]);
    setSelectedPlace(null);
  };
  const handleRemovePlace = (placeIdToRemove) => {
    setStoryPlaces(storyPlaces.filter(p => p.id !== placeIdToRemove));
  };
  const handleMovePlace = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= storyPlaces.length) return;
    const newList = [...storyPlaces];
    [newList[index], newList[newIndex]] = [newList[newIndex], newList[index]];
    setStoryPlaces(newList);
  };
  // --- (여기까지 동일) ---

  // --- '이야기 수정 완료' 버튼 클릭 시 ---
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    // 유효성 검사 (Create와 동일 + 비밀번호 확인)
    if (!title || !authorId || !authorPassword) {
      setError('제목, 작성자 ID, 비밀번호는 필수입니다.');
      return;
    }
    if (storyPlaces.length === 0) {
      setError('이야기에 포함될 장소를 최소 1곳 이상 추가해야 합니다.');
      return;
    }

    setIsSubmitting(true);

    const placeIds = storyPlaces.map(p => p.id);
    const updatedStoryData = {
      title,
      description,
      author_id: authorId, // 서버에서 확인할 ID
      author_password: authorPassword, // 서버에서 확인할 비밀번호
      places: placeIds
    };

    console.log('API 호출 준비 (PUT):', updatedStoryData);

    // --- ▼▼▼ PUT /api/stories/:id API 호출 ▼▼▼ ---
    try {
      const response = await fetch(`http://localhost:5000/api/stories/${storyId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedStoryData),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(errorData || `수정 실패 (${response.status})`);
      }

      const result = await response.json();
      alert(`이야기 "${result.title}" 수정 완료!`);
      // ★ 성공 시 상세 페이지로 다시 이동 ★
      onNavigate('storyDetail', storyId);

    } catch (err) {
      setError(err.message || '이야기 수정 중 오류가 발생했습니다.');
      alert(`수정 실패: ${err.message || '알 수 없는 오류'}`);
    } finally {
      setIsSubmitting(false);
    }
    // --- ▲▲▲ API 호출 ▲▲▲ ---
  };


  // --- 로딩 또는 에러 시 표시 ---
  if (isLoading) return <div className="status-text">이야기 정보 로딩 중...</div>;
  // 초기 로딩 에러만 크게 표시, 수정 중 에러는 폼 아래에 표시
  if (error && !storyPlaces.length && !title) return <div className="error-message">{error}</div>;


  return (
    // ★ className을 CreateStoryPage와 동일하게 사용
    <div className="create-story-container">
      <header>
        <h1>이야기 수정하기</h1>
        {/* 취소 시 상세 페이지로 돌아감 */}
        <button onClick={() => onNavigate('storyDetail', storyId)} className="back-button">취소</button>
      </header>

      <div className="create-story-content">
        {/* --- 왼쪽: 장소 선택 영역 (Create와 동일한 구조) --- */}
        <section className="place-selection-area">
          <h2>1. 장소 선택 및 순서 정하기</h2>
          <div className="map-wrapper">
            {allPlaces.length > 0 ? (
              <MapComponent
                places={allPlaces}
                selectedPlace={selectedPlace}
                setSelectedPlace={setSelectedPlace}
                onCompareClick={(place) => handleAddPlace(place)} // 이름만 같고 기능은 추가
              />
            ) : ( <div className="placeholder-text">지도 로딩 중...</div> )}
          </div>
          <div className="place-list-wrapper">
            <h3>주변 장소 목록 (클릭하여 추가)</h3>
             {allPlaces.length === 0 && !error && <p>장소를 불러오는 중...</p>}
            {error && !allPlaces.length && <p className="error-message">{error}</p>}
            <ul className="place-list">
              {allPlaces.map(place => (
                <li key={place.id} className="place-list-item" onClick={() => handleAddPlace(place)}>
                  <h4>{place.name}</h4><p>{place.description}</p>
                </li>
              ))}
            </ul>
          </div>
          <h3>선택된 장소 ({storyPlaces.length}개)</h3>
          {storyPlaces.length === 0 ? ( <p className="placeholder-text">장소를 추가하세요.</p> ) : (
            <ol className="selected-places-list">
              {storyPlaces.map((place, index) => (
                <li key={place.id}>
                  <span className="place-name">{index + 1}. {place.name}</span>
                  <div className="place-actions">
                    <button onClick={() => handleMovePlace(index, -1)} disabled={index === 0}>▲</button>
                    <button onClick={() => handleMovePlace(index, 1)} disabled={index === storyPlaces.length - 1}>▼</button>
                    <button onClick={() => handleRemovePlace(place.id)} className="remove-btn">×</button>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* --- 오른쪽: 이야기 정보 수정 폼 --- */}
        <section className="story-form-area">
          <h2>2. 이야기 정보 수정</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="title">이야기 제목 *</label>
              <input type="text" id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="description">설명 (선택)</label>
              <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows="4" />
            </div>
            {/* 작성자 ID는 수정 불가, 보여주기만 함 */}
            <div className="form-group">
              <label htmlFor="authorIdDisplay">작성자 ID</label>
              <input type="text" id="authorIdDisplay" value={authorId} disabled readOnly style={{backgroundColor: '#444'}}/>
            </div>
            <div className="form-group">
              <label htmlFor="authorPassword">비밀번호 확인 *</label>
              <input type="password" id="authorPassword" value={authorPassword} onChange={(e) => setAuthorPassword(e.target.value)} required placeholder="수정/삭제를 위해 비밀번호를 입력하세요"/>
            </div>

            {/* 수정 중 에러 메시지 표시 */}
            {error && isSubmitting && <p className="error-message">{error}</p>}
            {/* 초기 로딩 에러도 표시 (폼 아래쪽에) */}
             {error && !isSubmitting && <p className="error-message">{error}</p>}

            <button type="submit" disabled={isSubmitting} className="submit-button">
              {isSubmitting ? '수정 중...' : '수정 완료'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};

export default EditStoryPage;