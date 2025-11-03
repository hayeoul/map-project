// src/components/CreateStoryPage.js
import React, { useState, useEffect } from 'react';
import MapComponent from './MapComponent'; // 1. MapComponent import
import '../style/CreateStoryPage.css';

const CreateStoryPage = ({ onNavigate }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [authorId, setAuthorId] = useState('');
  const [authorPassword, setAuthorPassword] = useState('');
  
  // --- ▼▼▼ 장소 선택 관련 상태 추가 ▼▼▼ ---
  const [allPlaces, setAllPlaces] = useState([]); // 서버에서 불러온 전체 장소 목록
  const [selectedPlace, setSelectedPlace] = useState(null); // 지도에서 선택된 장소 (마커 표시용)
  const [storyPlaces, setStoryPlaces] = useState([]); // 이야기에 '선택된' 장소 목록 (순서 중요!)
  // --- ▲▲▲ 상태 추가 ▲▲▲ ---

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // --- ▼▼▼ 서버에서 장소 목록 불러오기 ▼▼▼ ---
  useEffect(() => {
    // 일단 기본 추천 ('0'점 기준) 장소들을 불러옵니다.
    // 필요하다면 필터링 기능 추가 가능
    fetch('http://localhost:5000/api/places/recommended?type=0')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setAllPlaces(data);
        } else {
          setAllPlaces([]);
        }
      })
      .catch(err => {
        console.error("Error fetching places for story creation:", err);
        setError("장소 목록을 불러오는 데 실패했습니다.");
        setAllPlaces([]);
      });
  }, []); // 컴포넌트 마운트 시 1회 실행
  // --- ▲▲▲ 장소 목록 불러오기 ▲▲▲ ---

  // --- ▼▼▼ 장소 선택/제거/순서 변경 함수들 ▼▼▼ ---

  // 지도 또는 목록에서 장소 클릭 시 -> '선택된 장소' 목록에 추가
  const handleAddPlace = (placeToAdd) => {
    // 이미 추가된 장소인지 확인
    if (storyPlaces.find(p => p.id === placeToAdd.id)) {
      alert('이미 이야기에 추가된 장소입니다.');
      return;
    }
    // 목록 맨 뒤에 추가
    setStoryPlaces([...storyPlaces, placeToAdd]);
    setSelectedPlace(null); // 지도 선택 효과 해제 (선택사항)
  };

  // '선택된 장소' 목록에서 X 버튼 클릭 시 -> 제거
  const handleRemovePlace = (placeIdToRemove) => {
    setStoryPlaces(storyPlaces.filter(p => p.id !== placeIdToRemove));
  };

  // '선택된 장소' 목록에서 위/아래 버튼 클릭 시 -> 순서 변경
  const handleMovePlace = (index, direction) => {
    const newIndex = index + direction;
    // 배열 범위 벗어나면 무시
    if (newIndex < 0 || newIndex >= storyPlaces.length) {
      return;
    }
    // 배열 복사 후 요소 위치 교환
    const newList = [...storyPlaces];
    [newList[index], newList[newIndex]] = [newList[newIndex], newList[index]];
    setStoryPlaces(newList);
  };

  // --- ▲▲▲ 장소 관련 함수들 ▲▲▲ ---


  // '이야기 만들기' 버튼 클릭 시
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (!title || !authorId || !authorPassword) {
      setError('제목, 작성자 ID, 비밀번호는 필수입니다.');
      return;
    }
    if (storyPlaces.length === 0) { // ★ 이제 장소 유효성 검사 활성화 ★
      setError('이야기에 포함될 장소를 최소 1곳 이상 추가해야 합니다.');
      return;
    }

    setIsLoading(true);
    
    // API로 보낼 데이터 준비 (장소 ID 목록만 추출)
    const placeIds = storyPlaces.map(p => p.id); 
    const storyData = { 
      title, 
      description, 
      author_id: authorId, 
      author_password: authorPassword, 
      places: placeIds // places 키에 ID 배열 전달
    };

    console.log('API 호출 준비:', storyData);

    // --- ▼▼▼ POST /api/stories API 호출 로직 ▼▼▼ ---
    try {
      const response = await fetch('http://localhost:5000/api/stories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(storyData),
      });

      if (!response.ok) {
        // 서버에서 보낸 에러 메시지 시도
        const errorData = await response.text(); 
        throw new Error(errorData || `API 호출 실패 (${response.status})`);
      }

      const result = await response.json();
      alert(`이야기 "${result.title}" (ID: ${result.id}) 생성이 완료되었습니다!`);
      
      // ★ 성공 시 이야기 목록 페이지로 이동 (가정) ★
      // onNavigate('storyList'); // 아직 storyList 페이지 없으므로 주석 처리
      onNavigate('map'); // 임시로 맵 페이지로 이동

    } catch (err) {
      setError(err.message || '이야기 생성 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
    // --- ▲▲▲ API 호출 로직 ▲▲▲ ---
  };

  return (
    <div className="create-story-container">
      <header>
        <h1>나만의 이야기 만들기</h1>
        <button onClick={() => onNavigate('map')} className="back-button">취소</button>
      </header>

      <div className="create-story-content">
        {/* --- 왼쪽: 장소 선택 영역 (지도 + 목록) --- */}
        <section className="place-selection-area">
          <h2>1. 장소 선택 및 순서 정하기</h2>
          
          {/* ▼▼▼ 지도 표시 ▼▼▼ */}
          <div className="map-wrapper">
            {allPlaces.length > 0 ? (
              <MapComponent
                places={allPlaces}
                selectedPlace={selectedPlace}
                setSelectedPlace={setSelectedPlace} // 마커 클릭 시 선택 효과
                // infoWindow 대신, 마커 클릭 시 바로 추가 함수 호출
                // (MapComponent 내부 로직 수정 필요할 수 있음 - 일단 외부에서 처리)
                // onCompareClick 대신 handleAddPlace 전달 (이름 변경)
                onCompareClick={(place) => handleAddPlace(place)} 
                // onTagClick은 여기서 필요 없으므로 전달 안 함
              />
            ) : (
              <div className="placeholder-text">{error || "지도 로딩 중..."}</div>
            )}
          </div>
          {/* ▲▲▲ 지도 표시 ▲▲▲ */}

          {/* ▼▼▼ 장소 목록 (MapPage와 유사) ▼▼▼ */}
          <div className="place-list-wrapper">
            <h3>주변 장소 목록 (클릭하여 추가)</h3>
            {allPlaces.length === 0 && !error && <p>장소를 불러오는 중...</p>}
            {error && <p className="error-message">{error}</p>}
            <ul className="place-list">
              {allPlaces.map(place => (
                <li 
                  key={place.id} 
                  className="place-list-item"
                  onClick={() => handleAddPlace(place)} // 클릭 시 추가 함수 호출
                >
                  <h4>{place.name}</h4>
                  <p>{place.description}</p>
                </li>
              ))}
            </ul>
          </div>
          {/* ▲▲▲ 장소 목록 ▲▲▲ */}


          {/* ▼▼▼ 선택된 장소 목록 (순서 변경 가능) ▼▼▼ */}
          <h3>선택된 장소 ({storyPlaces.length}개)</h3>
          {storyPlaces.length === 0 ? (
            <p className="placeholder-text">이야기에 포함할 장소를 추가하세요.</p>
          ) : (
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
          {/* ▲▲▲ 선택된 장소 목록 ▲▲▲ */}

        </section>

        {/* --- 오른쪽: 이야기 정보 입력 폼 (이전과 동일) --- */}
        <section className="story-form-area">
          <h2>2. 이야기 정보 입력</h2>
          <form onSubmit={handleSubmit}>
            {/* ... (input 필드들은 동일) ... */}
             <div className="form-group">
              <label htmlFor="title">이야기 제목 *</label>
              <input type="text" id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="description">설명 (선택)</label>
              <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows="4" />
            </div>
            <div className="form-group">
              <label htmlFor="authorId">작성자 ID *</label>
              <input type="text" id="authorId" value={authorId} onChange={(e) => setAuthorId(e.target.value)} required />
            </div>
            <div className="form-group">
              <label htmlFor="authorPassword">비밀번호 *</label>
              <input type="password" id="authorPassword" value={authorPassword} onChange={(e) => setAuthorPassword(e.target.value)} required />
            </div>

            {error && <p className="error-message">{error}</p>}

            <button type="submit" disabled={isLoading} className="submit-button">
              {isLoading ? '만드는 중...' : '이야기 만들기'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};

export default CreateStoryPage;