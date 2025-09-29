import React, { useEffect } from 'react';
import { Map, MapMarker, useMap, ZoomControl } from 'react-kakao-maps-sdk';

// selectedPlace, setSelectedPlace를 props로 받음
const MapComponent = ({ places, selectedPlace, setSelectedPlace, onTagClick }) => {

  // 선택된 장소가 변경되면 해당 위치로 지도를 이동시키는 컴포넌트
  const PanToSelectedPlace = () => {
    const map = useMap();
    useEffect(() => {
      if (selectedPlace) {
        map.panTo(new window.kakao.maps.LatLng(selectedPlace.lat, selectedPlace.lng));
      }
    }, [selectedPlace, map]);
    return null;
  };

  return (
    <Map
      center={{ lat: 37.5665, lng: 126.9780 }}
      style={{ width: '100%', height: '100%' }}
      level={8}
    >
      {places.map((place) => (
        <MapMarker
          key={place.id}
          position={{ lat: place.lat, lng: place.lng }}
          title={place.name}
          onClick={() => setSelectedPlace(place)}
          // 선택된 마커는 다른 이미지로 표시 (옵션)
          image={
            selectedPlace && selectedPlace.id === place.id
              ? {
                  src: 'https://t1.daumcdn.net/localimg/localimages/07/mapapidoc/markerStar.png',
                  size: { width: 24, height: 35 },
                }
              : undefined
          }
        />
      ))}

      {selectedPlace && (
        <div className="info-window">
          <button className="close-btn" onClick={() => setSelectedPlace(null)}>X</button>
          <h3>{selectedPlace.name}</h3>
          <p>{selectedPlace.description}</p>
          <div className="info-window-tags">
            {selectedPlace.tags.map((tag) => (
              <button 
                key={tag} 
                className="tag-item" 
                onClick={() => onTagClick(tag)}>
                #{tag}
              </button>
            ))}
          </div>
        </div>
      )}
      <ZoomControl position="RIGHT" />
      <PanToSelectedPlace />
    </Map>
  );
};

export default MapComponent;

