import React from 'react'; 
import { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, GeoJSON, useMap } from 'react-leaflet';
import L from 'leaflet'; 
import { supabase } from './supabaseClient'; 
import * as turf from '@turf/turf'; 
import './App.css'; 

import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { FaUsers, FaBuilding, FaExclamationTriangle, FaMugHot, FaStore } from 'react-icons/fa';
import ReactDOMServer from 'react-dom/server';

// PEGA TU "Basic Key" (la llave larga) AQUÍ
const ORS_API_KEY = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjA4NGIzYjdiZTZmMjRmMDQ4MjczNTcwODAxMDQ3NGMyIiwiaCI6Im11cm11cjY0In0=';

// Objeto de Colores AMAI (sin cambios)
const AMAI_COLORS = {
  'A/B': "#ee0c6e",
  'C+':  "#c4178d",
  'C':   "#343091",
  'C-':  "#00a2c9",
  'D+':  "#01a195",
  'D':   "#58b948",
  'E':   "#bed731",
  'N/D': "#808080"
};

// --- Creación de Iconos ---
const createIcon = (iconComponent, color) => {
  return L.divIcon({
    html: ReactDOMServer.renderToString(
      React.cloneElement(iconComponent, { style: { color: color, fontSize: '24px' } })
    ),
    className: 'custom-react-icon', 
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30],
  });
};

const starbucksIcon = createIcon(<FaMugHot />, '#00704A'); 
// ¡CAMBIO! Icono de Competencia ahora es rojo
const competitorIcon = createIcon(<FaStore />, '#FF0000');  
// ---------------------------------

const position = [19.4326, -99.1332];
const defaultZoom = 11;

// --- Componentes (sin cambios en su lógica interna) ---
function ChangeView({ bounds, position }) {
  const map = useMap(); 
  useEffect(() => {
    if (bounds) { map.flyToBounds(bounds, { padding: [50, 50] }); }
    else { map.flyTo(position, defaultZoom); }
  }, [bounds, map, position]); 
  return null; 
}

function AgebChart({ data }) {
  const nseOrder = ['A/B', 'C+', 'C', 'C-', 'D+', 'D', 'E', 'N/D'];
  const sortedData = useMemo(() => {
    if (!data) return [];
    const dataArray = Object.entries(data).map(([name, count]) => ({ name, AGEBs: count }));
    dataArray.sort((a, b) => nseOrder.indexOf(a.name) - nseOrder.indexOf(b.name));
    return dataArray;
  }, [data]);

  return (
    <div className="chart-container">
      <h3>Mercado por Nivel Socioeconómico</h3>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={sortedData} layout="vertical" margin={{ left: 10, right: 30 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#555" />
          <XAxis type="number" stroke="#aaa" />
          <YAxis type="category" dataKey="name" stroke="#aaa" width={40} tick={{ fontSize: 12 }} />
          <Tooltip 
            cursor={{fill: '#444'}}
            contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #444' }} 
          />
          <Bar dataKey="AGEBs">
            {sortedData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={AMAI_COLORS[entry.name] || '#808080'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function SegmentedSidebar({ insightsData, isLoading, selectedStore, onClear }) {
  const [activeTab, setActiveTab] = useState(0); 
  useEffect(() => { setActiveTab(0); }, [selectedStore]);

  if (!selectedStore) {
    return <div className="sidebar hidden"></div>;
  }
  const currentInsights = insightsData ? insightsData[activeTab] : null;

  return (
    <div className="sidebar">
      <button className="close-btn" onClick={onClear}>&times;</button>
      
      <div className="sidebar-header">
        <h2>{selectedStore.name}</h2>
        <p>{selectedStore.cadena}</p>
      </div>

      <div className="tabs-container">
        <div 
          className={`tab ${activeTab === 0 ? 'active' : ''}`} 
          onClick={() => setActiveTab(0)}
          style={{ borderBottomColor: activeTab === 0 ? '#00FF00' : 'transparent' }} 
        >
          0-5 min
        </div>
        <div 
          className={`tab ${activeTab === 1 ? 'active' : ''}`} 
          onClick={() => setActiveTab(1)}
          style={{ borderBottomColor: activeTab === 1 ? '#FFFF00' : 'transparent' }} 
        >
          5-10 min
        </div>
        <div 
          className={`tab ${activeTab === 2 ? 'active' : ''}`} 
          onClick={() => setActiveTab(2)}
          style={{ borderBottomColor: activeTab === 2 ? '#FF0000' : 'transparent' }} 
        >
          10-15 min
        </div>
      </div>

      <div className="sidebar-content">
        {isLoading && (
          <div className="loader-container">
            <p className="loader">Calculando métricas...</p>
          </div>
        )}
        
        {currentInsights && (
          <>
            <div className="kpi-grid">
              <div className="kpi-card kpi-population">
                <div className="kpi-card-title"><FaUsers />Población</div>
                <div className="kpi-card-value">{currentInsights.total_population?.toLocaleString('es-MX') || 0}</div>
              </div>
              <div className="kpi-card kpi-warning">
                <div className="kpi-card-title"><FaExclamationTriangle />Canibalización</div>
                <div className="kpi-card-value">{currentInsights.starbucks_count} <span>tiendas</span></div>
              </div>
              <div className="kpi-card kpi-competition">
                <div className="kpi-card-title"><FaBuilding />Competencia</div>
                <div className="kpi-card-value">{currentInsights.competitor_count} <span>tiendas</span></div>
              </div>
            </div>
            
            <AgebChart data={currentInsights.ageb_counts} />
          </>
        )}
      </div>
    </div>
  );
}


function App() {
  const [stores, setStores] = useState([]);
  const [isochroneData, setIsochroneData] = useState(null);
  const [masterAgebs, setMasterAgebs] = useState(null); 
  const [visibleAgebs, setVisibleAgebs] = useState(null); 
  const [selectedStore, setSelectedStore] = useState(null); 
  const [insights, setInsights] = useState(null); 
  const [isLoading, setIsLoading] = useState(false); 
  const [bounds, setBounds] = useState(null);

  useEffect(() => {
    async function fetchStores() {
      const { data, error } = await supabase.from('tiendas_seleccionadas').select('id, name, cadena, geom'); 
      if (error) console.error("Error al cargar las tiendas:", error);
      else if (data) {
        const formattedData = data.map(store => ({
          id: store.id, name: store.name, cadena: store.cadena,
          position: [store.geom.coordinates[1], store.geom.coordinates[0]],
          orsCoords: [store.geom.coordinates[0], store.geom.coordinates[1]]
        }));
        setStores(formattedData); 
      }
    }
    async function fetchAgebs() {
      const { data, error } = await supabase.from('agebs_nse_limpio').select('id, nivel_predominante, geom'); 
      if (error) console.error("Error al cargar los AGEBs:", error);
      else if (data) {
        const geojsonData = { type: "FeatureCollection", features: data.map(ageb => ({
            type: "Feature", geometry: ageb.geom, 
            properties: { id: ageb.id, nse: ageb.nivel_predominante }
        }))};
        setMasterAgebs(geojsonData); 
        setVisibleAgebs(geojsonData); 
      }
    }
    fetchStores();
    fetchAgebs();
  }, []); 

  const clearSelection = () => {
    setIsochroneData(null);
    setSelectedStore(null);
    setInsights(null);
    setVisibleAgebs(masterAgebs); 
    setBounds(null); 
  };

  const handleMarkerClick = async (store) => {
    if (selectedStore && selectedStore.id === store.id) {
      clearSelection();
      return;
    }
    clearSelection(); 
    setIsLoading(true);
    setSelectedStore(store); 

    const body = { "locations": [store.orsCoords], "range": [300, 600, 900], "range_type": "time" };
    let isochronePolygons;
    try {
      const response = await fetch(`https://api.openrouteservice.org/v2/isochrones/driving-car`, {
        method: 'POST',
        headers: { 'Authorization': ORS_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!response.ok) throw new Error('Error en la API de ORS');
      isochronePolygons = await response.json();
      
      setIsochroneData(isochronePolygons); 

    } catch (error) {
      console.error("Error al calcular la isócrona:", error.message);
      setIsLoading(false);
      return; 
    }

    const largestIsochrone = isochronePolygons.features[isochronePolygons.features.length - 1]; 
    if (masterAgebs && largestIsochrone) {
      const fAgebs = masterAgebs.features.filter(ageb => {
        const center = turf.centerOfMass(ageb.geometry);
        return turf.booleanPointInPolygon(center, largestIsochrone.geometry);
      });
      setVisibleAgebs({ type: "FeatureCollection", features: fAgebs });

      const [minLon, minLat, maxLon, maxLat] = turf.bbox(largestIsochrone);
      const newBounds = [ [minLat, minLon], [maxLat, maxLon] ];
      setBounds(newBounds); 
    }

    try {
      const { data, error } = await supabase.functions.invoke('get-insights', {
        body: { isochrones: isochronePolygons.features } 
      });
      if (error) throw error;
      setInsights(data.insights); 
      
    } catch (error) {
      console.error("Error al llamar a la Edge Function:", error.message);
    } finally {
      setIsLoading(false); 
    }
  };

  const getAgebStyle = (feature) => {
    const nse = feature.properties.nse;
    return { 
      fillColor: AMAI_COLORS[nse] || '#808080', 
      weight: 0.5, 
      opacity: 0.8, 
      color: 'white', 
      fillOpacity: 0.6 
    };
  };

  const getIsocroneStyle = (feature) => {
    const value = feature.properties.value;
    switch (value) {
      case 900: return { fillColor: "#FF0000", color: "#B30000", weight: 2, opacity: 0.7, fillOpacity: 0.2 };
      case 600: return { fillColor: "#FFFF00", color: "#B3B300", weight: 2, opacity: 0.7, fillOpacity: 0.25 };
      case 300: default: return { fillColor: "#00FF00", color: "#008000", weight: 2, opacity: 0.8, fillOpacity: 0.3 };
    }
  };

  return (
    <div className="app-container">
      
      <MapContainer 
        center={position} 
        zoom={defaultZoom} 
        className="map-wrapper"
      >
        <ChangeView bounds={bounds} position={position} />
        
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        {visibleAgebs && (
          <GeoJSON 
            data={visibleAgebs} 
            style={getAgebStyle} 
            key={selectedStore ? selectedStore.id : 'all'}
          />
        )}
        
        {isochroneData && (
          <GeoJSON 
            data={isochroneData.features.slice().reverse()} 
            style={getIsocroneStyle} 
          />
        )}
        
        {stores.map(store => (
          <Marker 
            key={store.id} 
            position={store.position}
            icon={store.cadena === 'Starbucks' ? starbucksIcon : competitorIcon}
            eventHandlers={{ click: () => { handleMarkerClick(store); } }}
          >
            <Popup>
              <b>{store.name}</b><br />
              {store.cadena}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      
      <SegmentedSidebar 
        insightsData={insights} 
        isLoading={isLoading}
        selectedStore={selectedStore}
        onClear={clearSelection}
      />
    </div>
  );
}

export default App;