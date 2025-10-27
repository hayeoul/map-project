// src/components/ComparisonModal.js
import React, { useState, useEffect } from 'react';

// --- 헬퍼 함수 정의 (★여기 한 번만 정의★) ---
const formatBoolean = (value) => {
  return value ?
    <span className="text-green">O (있음)</span> :
    <span className="text-red">X (없음)</span>;
};
const formatScore = (score) => {
  if (score >= 4) return <span className="text-green">매우 높음 ({score})</span>;
  if (score === 3) return <span>보통 ({score})</span>;
  if (score <= 2) return <span className="text-red">낮음 ({score})</span>;
  return <span>{score}</span>;
};
const formatNoise = (score) => {
  if (score >= 4) return <span className="text-red">시끄러움 ({score})</span>;
  if (score === 3) return <span>보통 ({score})</span>;
  if (score <= 2) return <span className="text-green">조용함 ({score})</span>;
  return <span>{score}</span>;
};
const calculateMatchScore = (place, propensity) => {
  const score = parseInt(propensity, 10) || 0;
  if (score < 0) { // 내향형
    return (place.solitude_score * 2) + (place.is_solo_seat ? 3 : 0) - place.noise_level_score;
  } else if (score > 0) { // 외향형
    return (place.open_space_ratio * 2) + place.activity_level;
  } else { // 중립
    return 0;
  }
};
// --- (헬퍼 함수 정의 끝) ---


const ComparisonModal = ({ places, onClose, personalityType }) => {

  const [recommendedPlace, setRecommendedPlace] = useState(null);

  useEffect(() => {
    if (!places || places.length === 0 || (parseInt(personalityType, 10) === 0)) {
      setRecommendedPlace(null);
      return;
    }
    const placesWithScores = places.map(place => ({
      ...place,
      matchScore: calculateMatchScore(place, personalityType)
    }));
    const bestMatch = placesWithScores.reduce((best, current) => {
      return (current.matchScore > best.matchScore) ? current : best;
    });
    setRecommendedPlace(bestMatch);
  }, [places, personalityType]);

  const handleOpenLink = () => {
    if (!recommendedPlace) return;
    if (recommendedPlace.website_url) {
      window.open(recommendedPlace.website_url, '_blank', 'noopener,noreferrer');
    } else {
      const naverMapSearchUrl = `https://map.naver.com/p/search/${encodeURIComponent(recommendedPlace.name)}`;
      window.open(naverMapSearchUrl, '_blank', 'noopener,noreferrer');
    }
  };


  if (!places || places.length === 0) {
    return null;
  }

  return (
    <div className="comparison-modal-overlay" onClick={onClose}>
      <div className="comparison-modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="comparison-modal-close" onClick={onClose}>×</button>
        <h2>장소 비교 도우미</h2>

        <table className="comparison-table">
          <thead>
            <tr>
              <th>항목</th>
              {places.map(place => (
                <th key={place.id}>{place.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr><td>독립 좌석</td>{places.map(place => (<td key={place.id}>{formatBoolean(place.is_solo_seat)}</td>))}</tr>
            <tr><td>개방 공간 비율</td>{places.map(place => (<td key={place.id}>{formatScore(place.open_space_ratio)}</td>))}</tr>
            <tr><td>주변 활동성</td>{places.map(place => (<td key={place.id}>{formatScore(place.activity_level)}</td>))}</tr>
            <tr><td>소음 점수</td>{places.map(place => (<td key={place.id}>{formatNoise(place.noise_level_score)}</td>))}</tr>
            <tr><td>고요함 점수</td>{places.map(place => (<td key={place.id}>{formatScore(place.solitude_score)}</td>))}</tr>
          </tbody>
        </table>

        {recommendedPlace && (
          <div className="recommendation-box">
            <h3>성향 분석 결과</h3>
            <p>
              회원님의 성향에는 <strong>{recommendedPlace.name}</strong>이(가) 가장 잘 맞을 것 같아요!
            </p>
            <button onClick={handleOpenLink}>
              웹사이트/지도 열기
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default ComparisonModal;

// --- ▼▼▼ [수정] 하단의 중복된 함수 정의 제거 ▼▼▼ ---
// (이전에 여기에 있던 함수 정의들을 삭제했습니다)
// --- ▲▲▲ [수정] 중복 제거 ▲▲▲ ---